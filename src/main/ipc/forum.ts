import { BrowserWindow, ipcMain } from 'electron';
import {
  FORUM_BODY_MAX,
  FORUM_GAMING_PRESETS_BOARD,
  FORUM_PRESETS_BOARD,
  FORUM_SEARCH_MAX,
  FORUM_TITLE_MAX,
  type IForumPerson,
  type IForumTopicQuery,
  type TForumAuthState,
  type TForumFilter,
  type TForumPostKind,
  type TForumResult,
} from '../../common/forum/forumTypes';
import {
  ACCOUNT_CONFIG,
  type IAccountConfig,
} from '../../common/accountConfig';
import { loadLocale, resolveLocale, translate } from '../../common/i18n';
import type { IAccountSession } from '../account/session';
import { unsharePresetLink } from '../sharedPresets';
import { FORUM_CONFIG, type IForumConfig } from '../forum/forumConfig';
import ForumError from '../forum/forumError';
import {
  FORUM_GAMING_FEED,
  FORUM_PRESET_FEED,
  readGamingFeed,
  readPresetFeed,
  type TPresetFeedFetch,
} from '../../common/presetShare/presetCommunity';
import { createForumFeed, createJsonFeed } from '../forum/forumFeed';
import { createForumPresetPosts } from '../forum/forumPresetPosts';
import { createPresetNameGuard } from '../forum/presetNames';
import { createForumIssues } from '../forum/forumIssues';
import { createIssuesLive } from '../forum/issuesLive';
import { createForumService } from '../forum/forumService';
import { createForumSession } from '../forum/forumSession';
import type { ISignInPages } from '../forum/githubOAuth';
import { oauthPage } from '../account/oauthPage';
import openExternalIfSafe from '../safeExternal';

/**
 * The forum, as the renderer sees it.
 *
 * The renderer never reaches GitHub and never holds a token: it asks, and it
 * is told. Every answer is `{ ok, value }` or a failure word, so the reason
 * something did not happen crosses the bridge intact instead of arriving as
 * an Error the other side cannot tell apart from any other.
 *
 * Every argument is shape-checked before it is used. The caller is this app,
 * but a string reaching GitHub unbounded is the kind of trust that stops
 * being true after one refactor.
 */

export interface IForumIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  logger?: { warn(message: string): void };
  config?: IForumConfig;
  fetchImpl?: typeof fetch;
  /**
   * The FluidEQ account, for one thing only: a member who deletes their
   * preset's post takes its fluideq.com/p link back with it. Without it the
   * link is left.
   */
  account?: {
    session: Pick<IAccountSession, 'state' | 'accessToken'>;
    config?: IAccountConfig;
  };
}

const CHANNELS = [
  'forum-state',
  'forum-sign-in',
  'forum-sign-in-cancel',
  'forum-sign-out',
  'forum-boards',
  'forum-topics',
  'forum-topic',
  'forum-create-topic',
  'forum-reply',
  'forum-edit',
  'forum-edit-title',
  'forum-delete',
  'forum-vote',
  'forum-mark-answer',
  'forum-preview',
  FORUM_PRESET_FEED,
  FORUM_GAMING_FEED,
  'forum-preset-closed',
  'forum-preset-code',
  'forum-preset-delete',
] as const;

/** A post's number as GitHub numbers them. */
const isPostNumber = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value > 0 &&
  value <= 1_000_000_000;
/** A preset code as the app writes it (`presetShareCode.ts`). */
const SHARE_CODE = /^FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000}$/;
/** A Gaming profile's code (`gamingShareCode.ts`). */
const GAMING_CODE = /^FQG\d{1,3}\.[A-Za-z0-9_-]{8,12000}$/;

/** GitHub's node ids: a type prefix and base64url. */
const NODE_ID = /^[A-Za-z0-9_=-]{4,120}$/;
/** GraphQL cursors are base64; the feed's are offsets. */
const CURSOR = /^[A-Za-z0-9+/=_-]{1,256}$/;
const SLUG = /^[a-z0-9-]{1,60}$/;
const FILTERS: readonly TForumFilter[] = ['all', 'answered', 'unanswered'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const nodeId = (value: unknown): string => {
  if (typeof value !== 'string' || !NODE_ID.test(value)) {
    throw new ForumError('rejected', 'Malformed id.');
  }
  return value;
};

/** Trimmed, non-empty and inside GitHub's limit — or refused before asking. */
const text = (value: unknown, max: number): string => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || trimmed.length > max) {
    throw new ForumError('rejected', 'Text empty or too long.');
  }
  return trimmed;
};

const readQuery = (value: unknown): IForumTopicQuery => {
  const query = isRecord(value) ? value : {};
  const board = typeof query.board === 'string' ? query.board : '';
  const search = typeof query.search === 'string' ? query.search : '';
  const cursor = typeof query.cursor === 'string' ? query.cursor : undefined;
  if (
    (board !== '' && !SLUG.test(board)) ||
    search.length > FORUM_SEARCH_MAX ||
    (cursor !== undefined && !CURSOR.test(cursor))
  ) {
    throw new ForumError('rejected', 'Malformed topic query.');
  }
  return {
    board,
    filter: FILTERS.find((filter) => filter === query.filter) ?? 'all',
    search,
    ...(cursor ? { cursor } : {}),
  };
};

export const registerForumIpc = ({
  getMainWindow,
  userDataDir,
  logger,
  config = FORUM_CONFIG,
  fetchImpl = fetch,
  account,
}: IForumIpcDeps) => {
  const send = (channel: string, payload: unknown) => {
    getMainWindow()?.webContents.send(channel, payload);
  };

  // The service needs the session for its token and the session needs the
  // service to ask GitHub who signed in; the lookup goes through this
  // binding so neither has to be built inside the other.
  const lookup: { viewer: (token: string) => Promise<IForumPerson> } = {
    viewer: () => Promise.reject(new ForumError('unconfigured', 'Not ready.')),
  };
  const session = createForumSession({
    config,
    userDataDir,
    fetchImpl,
    logger,
    fetchViewer: (token) => lookup.viewer(token),
    onState: (state: TForumAuthState) => send('forum-state-changed', state),
  });
  const service = createForumService({
    config,
    session,
    feed: createForumFeed(config.feedUrl, fetchImpl),
    issues: createForumIssues(config.issuesUrl, fetchImpl),
    live: createIssuesLive({
      owner: config.owner,
      name: config.name,
      fetchImpl,
    }),
    fetchImpl,
  });
  lookup.viewer = (token) => service.fetchViewer(token);
  // Community presets: the Presets board's posts with a code, read from the
  // file the workflow publishes (cached by ETag; absent until it first runs,
  // which reads as no presets yet), and a member's own post taken out,
  // shown again or given the preset's new sound.
  const presetFeed = createJsonFeed(
    config.presetsUrl,
    (payload) => {
      const presets = readPresetFeed(payload);
      if (!presets) {
        throw new ForumError('rejected', 'presets.json is not the feed.');
      }
      return presets;
    },
    fetchImpl,
    [],
  );
  const withdrawShortLink = account
    ? async (id: string): Promise<boolean> => {
        if (!account.session.state().identity) {
          return false;
        }
        return unsharePresetLink({
          config: account.config ?? ACCOUNT_CONFIG,
          accessToken: await account.session.accessToken(),
          id,
          fetchImpl,
        });
      }
    : undefined;
  const presetPosts = createForumPresetPosts({
    config,
    session,
    fetchImpl,
    withdrawShortLink,
    logger,
  });

  const gamingFeed = createJsonFeed(
    config.gamingPresetsUrl,
    (payload) => {
      const presets = readGamingFeed(payload);
      if (!presets) {
        throw new ForumError(
          'rejected',
          'gaming-presets.json is not the feed.',
        );
      }
      return presets;
    },
    fetchImpl,
    [],
  );

  // One name per preset in Community (`presetNames.ts`), and one per Gaming
  // profile on its own board: the two lists are apart, so a game's profile
  // may share a name with a music preset.
  const presetNames = createPresetNameGuard(async () =>
    (await presetFeed.load()).map((preset) => preset.title),
  );
  const gamingNames = createPresetNameGuard(async () =>
    (await gamingFeed.load()).map((preset) => preset.title),
  );
  const namesFor = (board: string) => {
    if (board === FORUM_PRESETS_BOARD) {
      return presetNames;
    }
    return board === FORUM_GAMING_PRESETS_BOARD ? gamingNames : undefined;
  };

  const guard = async <T>(work: () => Promise<T>): Promise<TForumResult<T>> => {
    try {
      return { ok: true, value: await work() };
    } catch (error) {
      if (error instanceof ForumError) {
        return { ok: false, ...error.toFailure() };
      }
      logger?.warn(`Forum request failed unexpectedly: ${error}`);
      return { ok: false, failure: 'network' };
    }
  };

  const pagesFor = async (locale: unknown): Promise<ISignInPages> => {
    const code = resolveLocale(typeof locale === 'string' ? locale : undefined);
    // This process holds only English until a language is asked for. A
    // dictionary that will not load leaves the pages in English, which is
    // what a missing key already does.
    await loadLocale(code).catch((error: unknown) => {
      logger?.warn(`Could not load the ${code} dictionary: ${error}`);
    });
    return {
      success: oauthPage(
        code,
        'done',
        translate(code, 'forum.signInPage.successTitle'),
        translate(code, 'forum.signInPage.successBody'),
      ),
      failure: oauthPage(
        code,
        'failed',
        translate(code, 'forum.signInPage.failureTitle'),
        translate(code, 'forum.signInPage.failureBody'),
      ),
      cancelled: oauthPage(
        code,
        'cancelled',
        translate(code, 'forum.signInPage.cancelledTitle'),
        translate(code, 'forum.signInPage.cancelledBody'),
      ),
    };
  };

  ipcMain.handle('forum-state', () => session.state());

  ipcMain.handle('forum-sign-in', (_event, locale: unknown) =>
    guard(async () => {
      const state = await session.signIn(
        await pagesFor(locale),
        openExternalIfSafe,
      );
      // The person is in their browser; bring them back to where the forum
      // is. Windows may only flash the taskbar button instead, which is its
      // rule about stealing focus and still says where to look.
      const target = getMainWindow();
      if (target) {
        if (target.isMinimized()) {
          target.restore();
        }
        target.focus();
      }
      return state;
    }),
  );

  ipcMain.handle('forum-sign-in-cancel', () => {
    session.cancelSignIn();
  });

  ipcMain.handle('forum-sign-out', () => session.signOut());

  ipcMain.handle('forum-boards', () => guard(() => service.boards()));

  ipcMain.handle('forum-topics', (_event, query: unknown) =>
    guard(async () => service.topics(readQuery(query))),
  );

  ipcMain.handle('forum-topic', (_event, number: unknown, cursor: unknown) =>
    guard(async () => {
      if (
        typeof number !== 'number' ||
        !Number.isInteger(number) ||
        number <= 0
      ) {
        throw new ForumError('rejected', 'Malformed topic number.');
      }
      if (
        cursor !== undefined &&
        (typeof cursor !== 'string' || !CURSOR.test(cursor))
      ) {
        throw new ForumError('rejected', 'Malformed cursor.');
      }
      return service.topic(number, cursor);
    }),
  );

  ipcMain.handle('forum-create-topic', (_event, draft: unknown) =>
    guard(async () => {
      const input = isRecord(draft) ? draft : {};
      const board = typeof input.board === 'string' ? input.board : '';
      if (!SLUG.test(board)) {
        throw new ForumError('rejected', 'Malformed board.');
      }
      const title = text(input.title, FORUM_TITLE_MAX);
      const body = text(input.body, FORUM_BODY_MAX);
      const names = namesFor(board);
      if (!names) {
        return service.createTopic(board, title, body);
      }
      await names.assertFree(title);
      const created = await service.createTopic(board, title, body);
      names.remember(title);
      return created;
    }),
  );

  ipcMain.handle('forum-reply', (_event, draft: unknown) =>
    guard(async () => {
      const input = isRecord(draft) ? draft : {};
      return service.reply(
        nodeId(input.topicId),
        text(input.body, FORUM_BODY_MAX),
        input.replyToId === undefined ? undefined : nodeId(input.replyToId),
      );
    }),
  );

  ipcMain.handle('forum-edit', (_event, draft: unknown) =>
    guard(async () => {
      const input = isRecord(draft) ? draft : {};
      const kind: TForumPostKind =
        input.kind === 'discussion' ? 'discussion' : 'comment';
      return service.editPost(
        nodeId(input.id),
        kind,
        text(input.body, FORUM_BODY_MAX),
      );
    }),
  );

  ipcMain.handle(
    'forum-edit-title',
    (_event, topicId: unknown, title: unknown) =>
      guard(async () =>
        service.editTitle(nodeId(topicId), text(title, FORUM_TITLE_MAX)),
      ),
  );

  ipcMain.handle('forum-delete', (_event, id: unknown) =>
    guard(async () => service.deletePost(nodeId(id))),
  );

  ipcMain.handle('forum-vote', (_event, id: unknown, on: unknown) =>
    guard(async () => service.vote(nodeId(id), on === true)),
  );

  ipcMain.handle('forum-mark-answer', (_event, id: unknown, on: unknown) =>
    guard(async () => service.markAnswer(nodeId(id), on === true)),
  );

  ipcMain.handle('forum-preview', (_event, body: unknown) =>
    guard(async () => service.preview(text(body, FORUM_BODY_MAX))),
  );

  ipcMain.handle(FORUM_PRESET_FEED, async (): Promise<TPresetFeedFetch> => {
    try {
      return { ok: true, presets: await presetFeed.load() };
    } catch (error) {
      logger?.warn(`Community presets could not be read: ${error}`);
      return { ok: false, problem: 'offline' };
    }
  });

  ipcMain.handle(FORUM_GAMING_FEED, async (): Promise<TPresetFeedFetch> => {
    try {
      return { ok: true, presets: await gamingFeed.load() };
    } catch (error) {
      logger?.warn(`Community Gaming profiles could not be read: ${error}`);
      return { ok: false, problem: 'offline' };
    }
  });

  ipcMain.handle(
    'forum-preset-closed',
    (_event, number: unknown, closed: unknown) =>
      guard(async () => {
        if (!isPostNumber(number) || typeof closed !== 'boolean') {
          throw new ForumError('rejected', 'Malformed preset post.');
        }
        return presetPosts.setClosed(number, closed);
      }),
  );

  ipcMain.handle(
    'forum-preset-code',
    (_event, number: unknown, code: unknown) =>
      guard(async () => {
        if (
          !isPostNumber(number) ||
          typeof code !== 'string' ||
          !(SHARE_CODE.test(code) || GAMING_CODE.test(code))
        ) {
          throw new ForumError('rejected', 'Malformed preset post.');
        }
        return presetPosts.replaceCode(number, code);
      }),
  );

  ipcMain.handle('forum-preset-delete', (_event, number: unknown) =>
    guard(async () => {
      if (!isPostNumber(number)) {
        throw new ForumError('rejected', 'Malformed preset post.');
      }
      return presetPosts.deletePost(number);
    }),
  );

  return {
    dispose: () => {
      session.cancelSignIn();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
