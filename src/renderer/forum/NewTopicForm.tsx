import { useEffect, useId, useState } from 'react';
import { REPOSITORY_URL } from 'common/branding';
import { FORUM_BODY_MAX, FORUM_TITLE_MAX } from 'common/forum/forumTypes';
import { useTranslation } from '../utils/I18nContext';
import { boardGuidance, boardName } from './boardNames';
import ForumGlyph, { boardGlyph } from './ForumGlyph';
import {
  clearDraft,
  NEW_TOPIC_DRAFT,
  readDraft,
  writeDraft,
} from './forumDrafts';
import PresetShareCard from '../eq/ownPresets/share/PresetShareCard';
import { presetShareText } from '../eq/ownPresets/share/presetShareText';
import useSharedPreset from '../eq/ownPresets/share/useSharedPreset';
import { keepPostedPreset } from '../eq/people/communityListing';
import { keepPostedGamingProfile } from '../games/people/gamingListing';
import gamingShareText from '../games/people/gamingShareText';
import GamingTopicAttachment from './GamingTopicAttachment';
import {
  GAMING_BOARD,
  readTopicGaming,
  type ITopicGaming,
} from './gamingTopic';
import useGamingTopicCode from './useGamingTopicCode';
import {
  backToList,
  createTopic,
  signIn,
  type IForumState,
} from './forumStore';
import MarkdownEditor from './MarkdownEditor';
import {
  OPEN_FORUM_COMPOSE_EVENT,
  PRESETS_BOARD,
  boardForTopic,
  readTopicPreset,
  type ITopicPreset,
} from './presetTopic';

interface INewTopicFormProps {
  forum: IForumState;
}

interface ITopicDraft {
  board?: string;
  title: string;
  body: string;
  /** A preset Share attached (`presetTopic.ts`). */
  preset?: ITopicPreset;
  /** A Gaming profile its Share menu attached (`gamingTopic.ts`). */
  gaming?: ITopicGaming;
}

/** The topic being started, as it was left (`forumDrafts.ts`). */
const savedTopic = (): ITopicDraft => {
  try {
    const value: unknown = JSON.parse(readDraft(NEW_TOPIC_DRAFT) || '{}');
    const draft = (
      typeof value === 'object' && value !== null ? value : {}
    ) as Record<string, unknown>;
    const preset = readTopicPreset(draft.preset);
    // One attachment at a time: a preset, or else a Gaming profile.
    const gaming = preset ? undefined : readTopicGaming(draft.gaming);
    return {
      ...(typeof draft.board === 'string' && draft.board
        ? { board: draft.board }
        : {}),
      title: typeof draft.title === 'string' ? draft.title : '',
      body: typeof draft.body === 'string' ? draft.body : '',
      ...(preset ? { preset } : {}),
      ...(gaming ? { gaming } : {}),
    };
  } catch {
    return { title: '', body: '' };
  }
};

/**
 * GitHub's own new-discussion page, filled in as far as a link can carry: a
 * long post would make an address too long for some browsers, so past this
 * the words go by the clipboard alone.
 */
const LONGEST_BODY_IN_LINK = 4000;

/**
 * Starting a topic: which board, a title, and the post. It opens where the
 * list was, not in a dialog over it, and lands on the new thread when GitHub
 * has it.
 *
 * The board starts as the one being browsed when topics can be started
 * there, because that is almost always where the person meant to post.
 */
export default function NewTopicForm({ forum }: INewTopicFormProps) {
  const { t, locale } = useTranslation();
  const titleId = useId();
  // What the person picked, or else the board being browsed. Derived rather
  // than seeded: the list of boards a topic can go in may still be on its way
  // when the form opens, and a seed taken then would stay empty.
  const [saved] = useState(savedTopic);
  const [picked, setPicked] = useState<string | undefined>(saved.board);
  const [title, setTitle] = useState(saved.title);
  const [body, setBody] = useState(saved.body);
  const [preset, setPreset] = useState(saved.preset);
  const [gaming, setGaming] = useState(saved.gaming);
  // A topic carrying a preset goes to Presets and nowhere else (Ivan,
  // 2026-11-20: "lock on presets so it only can be posted in presets"):
  // the board is not the person's to pick while the preset is attached,
  // and taking the preset off gives the choice back.
  // A Gaming profile goes to Gaming presets the same way.
  const fixedBoard = preset ? PRESETS_BOARD : gaming && GAMING_BOARD;
  const board = fixedBoard
    ? (boardForTopic(fixedBoard, forum.canStartIn) ?? fixedBoard)
    : (boardForTopic(picked, forum.canStartIn) ??
      (forum.canStartIn.includes(forum.board) ? forum.board : ''));
  const [posting, setPosting] = useState(false);
  const [copied, setCopied] = useState(false);
  const shared = useSharedPreset(preset?.code ?? '');
  const gamingCode = useGamingTopicCode(gaming);
  const signedIn = forum.auth.status === 'signed-in';

  // Share pressed while this form is already open: the topic it wrote
  // replaces the one on screen (`startPresetTopic`).
  useEffect(() => {
    const reopen = () => {
      const next = savedTopic();
      setPicked(next.board);
      setTitle(next.title);
      setBody(next.body);
      setPreset(next.preset);
      setGaming(next.gaming);
      setCopied(false);
    };
    window.addEventListener(OPEN_FORUM_COMPOSE_EVENT, reopen);
    return () => window.removeEventListener(OPEN_FORUM_COMPOSE_EVENT, reopen);
  }, []);

  // Kept while it is being written, so leaving the page loses nothing.
  useEffect(() => {
    writeDraft(
      NEW_TOPIC_DRAFT,
      title.trim() || body.trim() || preset || gaming
        ? JSON.stringify({ board: picked, title, body, preset, gaming })
        : '',
    );
  }, [picked, title, body, preset, gaming]);
  const guidance = board ? boardGuidance(board, t) : undefined;
  // The words, then the preset as text GitHub shows and FluidEQ reads back:
  // its name, its short link when one was made, and its code
  // (`presetShareText`).
  const presetBlock =
    preset && shared?.ok
      ? presetShareText(
          {
            ...shared.preset,
            name: preset.name,
            code: preset.code,
            ...(preset.link ? { link: preset.link } : {}),
          },
          'markdown',
          t,
        )
      : '';
  const gamingBlock =
    gaming && gamingCode?.state === 'ready'
      ? gamingShareText(gamingCode.profile, gamingCode.code, t)
      : '';
  const fullBody = [body.trim(), presetBlock, gamingBlock]
    .filter(Boolean)
    .join('\n\n');
  const ready =
    board !== '' &&
    title.trim() !== '' &&
    title.length <= FORUM_TITLE_MAX &&
    fullBody !== '' &&
    fullBody.length <= FORUM_BODY_MAX &&
    // A preset still being read, or one that cannot be, is not posted
    // half-attached.
    (!preset || shared?.ok === true) &&
    (!gaming || gamingCode?.state === 'ready');
  const hasPolls = forum.boards.some((candidate) => candidate.slug === 'polls');

  const submit = async () => {
    if (!ready || posting) {
      return;
    }
    setPosting(true);
    // The form stays with what was typed if GitHub refuses; on success the
    // store moves the panel to the new thread and this form goes away.
    const posted = await createTopic(board, title.trim(), fullBody);
    setPosting(false);
    if (posted !== undefined) {
      clearDraft(NEW_TOPIC_DRAFT);
      // One of the listener's presets, posted: it is in Community now, and
      // its notes offer to take it out (`communityListing.ts`).
      if (preset?.presetId && shared?.ok) {
        keepPostedPreset({
          presetId: preset.presetId,
          code: preset.code,
          post: posted,
          title: title.trim(),
          author: forum.auth.status === 'signed-in' ? forum.auth.viewer : null,
          preset: shared.preset,
        }).catch(() => undefined);
      }
      // One of the listener's Gaming profiles, posted: in Community now.
      if (gaming && gamingCode?.state === 'ready') {
        keepPostedGamingProfile({
          profileId: gaming.profileId,
          code: gamingCode.code,
          choices: gaming,
          post: posted,
          title: title.trim(),
          author: forum.auth.status === 'signed-in' ? forum.auth.viewer : null,
        }).catch(() => undefined);
      }
    }
  };

  const postOnGithub = async () => {
    const text = fullBody;
    const address = new URL(`${REPOSITORY_URL}/discussions/new`);
    if (board) {
      address.searchParams.set('category', board);
    }
    if (title.trim()) {
      address.searchParams.set('title', title.trim());
    }
    if (text.length <= LONGEST_BODY_IN_LINK) {
      address.searchParams.set('body', text);
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
    window.open(address.toString(), '_blank', 'noopener');
  };

  return (
    <div className="forum__compose">
      <header className="forum__thread-bar">
        <button type="button" className="forum__back" onClick={backToList}>
          <ForumGlyph name="back" />
          {t('forum.backTo', {
            board: forum.board
              ? boardName(forum.board, forum.boards, t)
              : t('forum.allTopics'),
          })}
        </button>
      </header>
      <div className="forum__scroll forum__compose-body">
        <h2 className="forum__thread-title">{t('forum.compose.title')}</h2>

        <fieldset className="forum__field">
          <legend className="forum__label">{t('forum.compose.board')}</legend>
          {fixedBoard ? (
            // Fixed to Presets (or Gaming presets) while a preset is attached: the board lit as
            // chosen, and no control beside it to pick another. A dimmed
            // disabled button read as "not chosen" instead.
            <div className="forum__board-picker">
              <span className="forum__board-choice is-selected is-fixed">
                <ForumGlyph name={boardGlyph(board)} />
                {boardName(board, forum.boards, t)}
              </span>
            </div>
          ) : (
            <div className="forum__board-picker" role="radiogroup">
              {forum.canStartIn.map((slug) => (
                <button
                  key={slug}
                  type="button"
                  role="radio"
                  aria-checked={board === slug}
                  className={`forum__board-choice${board === slug ? ' is-selected' : ''}`}
                  onClick={() => setPicked(slug)}
                  disabled={posting}
                >
                  <ForumGlyph name={boardGlyph(slug)} />
                  {boardName(slug, forum.boards, t)}
                </button>
              ))}
            </div>
          )}
          {hasPolls && !fixedBoard && (
            <a
              className="forum__aside"
              href={`${REPOSITORY_URL}/discussions/new?category=polls`}
              target="_blank"
              rel="noreferrer noopener"
            >
              {t('forum.compose.pollsOnGithub')}
              <ForumGlyph name="external" />
            </a>
          )}
        </fieldset>

        <label className="forum__field" htmlFor={titleId}>
          <span className="forum__label">{t('forum.compose.titleLabel')}</span>
          <input
            id={titleId}
            value={title}
            maxLength={FORUM_TITLE_MAX}
            placeholder={t('forum.compose.titlePlaceholder')}
            disabled={posting}
            onChange={(event) => {
              setTitle(event.target.value);
              setCopied(false);
            }}
          />
        </label>

        <div className="forum__field">
          <span className="forum__label">{t('forum.compose.body')}</span>
          {guidance && <p className="forum__guidance">{guidance}</p>}
          <MarkdownEditor
            value={body}
            onChange={(next) => {
              setBody(next);
              setCopied(false);
            }}
            label={t('forum.compose.body')}
            placeholder={t('forum.compose.bodyPlaceholder')}
            disabled={posting}
            onSubmit={() => {
              submit().catch(() => undefined);
            }}
          />
        </div>

        {preset && (
          <div className="forum__field">
            <span className="forum__label">
              {t('presetShare.forum.attached')}
            </span>
            {shared?.ok ? (
              <PresetShareCard
                name={preset.name}
                settings={shared.preset.settings}
                curve={shared.preset.curve}
                aside={
                  <button
                    type="button"
                    className="forum__icon-button preset-share-card__remove"
                    aria-label={t('presetShare.forum.remove')}
                    title={t('presetShare.forum.remove')}
                    disabled={posting}
                    onClick={() => setPreset(undefined)}
                  >
                    <ForumGlyph name="close" />
                  </button>
                }
              />
            ) : (
              shared &&
              shared.problem !== 'reading' && (
                <p className="preset-share-card__problem">
                  {t('presetShare.import.damaged')}
                </p>
              )
            )}
          </div>
        )}

        {gaming && (
          <GamingTopicAttachment
            key={gaming.profileId}
            gaming={gaming}
            code={gamingCode}
            disabled={posting}
            onChange={setGaming}
            onRemove={() => setGaming(undefined)}
          />
        )}

        <div className="forum__compose-foot">
          <span className="forum__aside">{t('forum.compose.public')}</span>
          <span className="forum-composer__actions">
            {copied && (
              <span className="forum-composer__note" role="status">
                {t('forum.composer.copiedForGithub')}
              </span>
            )}
            <button
              type="button"
              className="button small subtle forum-composer__github"
              disabled={posting || (title.trim() === '' && body.trim() === '')}
              onClick={() => {
                postOnGithub().catch(() => undefined);
              }}
            >
              <ForumGlyph name="external" />
              {t('forum.composer.postOnGithub')}
            </button>
            <button
              type="button"
              className="button small subtle"
              onClick={() => {
                // Cancel is a choice to drop it; leaving the page is not.
                clearDraft(NEW_TOPIC_DRAFT);
                backToList();
              }}
              disabled={posting}
            >
              {t('forum.cancel')}
            </button>
            {signedIn ? (
              <button
                type="button"
                className={`button small${posting ? ' is-running' : ''}`}
                disabled={!ready || posting}
                onClick={() => {
                  submit().catch(() => undefined);
                }}
              >
                {posting
                  ? t('forum.composer.posting')
                  : t('forum.compose.submit')}
              </button>
            ) : (
              // Share opens this form for anybody; posting needs GitHub,
              // and what was written waits here through the sign-in.
              <button
                type="button"
                className="button small"
                disabled={forum.auth.status === 'signing-in'}
                onClick={() => {
                  signIn(locale).catch(() => undefined);
                }}
              >
                {t('forum.signInToPost')}
              </button>
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
