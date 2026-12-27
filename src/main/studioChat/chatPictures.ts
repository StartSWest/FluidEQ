/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';
import { ipcMain, type IpcMainInvokeEvent, type WebContents } from 'electron';
import {
  isStudioChatAnswer,
  type IStudioChatPackAsk,
  type IStudioChatVideoAsk,
  type TStudioChatPackAnswer,
  type TStudioChatVideoAnswer,
} from '../../common/studioChat';
import {
  MAX_SCENE_ARTWORK_BYTES,
  readWebpSize,
} from '../../common/sceneArtwork';
import type { TAgentProject } from '../studioAgent/agentProject';
import { GRID_SCHEMA } from '../studioAgent/gridTool';
import { LOOK_SCHEMA } from '../studioAgent/lookRequest';
import { VIEWS_SCHEMA } from '../studioAgent/viewsTool';
import watchPictures from '../studioAgent/watchPictures';
import { SONG_SCHEMA } from '../studioAgent/songTool';
import { WATCH_SCHEMA } from '../studioAgent/watchTool';
import type { IMcpTool } from '../studioAgent/mcpProtocol';
import {
  createStudioTools,
  type IStudioLook,
} from '../studioAgent/studioTools';
import type { THiggsfieldAccount } from '../../common/studioMakers';
import {
  readIdeaTrialAnswer,
  type IStudioIdeaTrialAsk,
  type TStudioIdeaTrialAnswer,
} from '../../common/studioIdeaTrial';
import { createChatAsks } from './chatAsks';
import {
  addHiggsfield,
  higgsfieldServerNamed,
  higgsfieldServers,
  signInToHiggsfield,
  signOutOfHiggsfield,
} from './higgsfieldMcp';
import { createHiggsfieldWatch } from './higgsfieldWatch';
import { isConnector, type TServersSeen } from './studioMakers';
import { createChatServer } from './chatServer';
import lookAnimationTool from './lookAnimationTool';
import { createPictureTools } from './pictureTools';
import sheetCodec from './sheetCodec';
import { createSheetTools } from './sheetTools';
import createVideoFramesTool from './videoFramesTool';
import createCategoriesTool from './categoriesTool';
import createIdeaTools from './ideaTools';
import createIdeasShown from './ideasShown';
import createScenesTool from './scenesTool';
import createWhatsNewTool from './whatsNewTool';
import createWindowAsks from './windowAsks';
import { keepWindowPage } from '../windowUnload';

/**
 * Everything the chat needs for pictures, wired to the window: the asks
 * and their cards, the packing the window does, Higgsfield's state and
 * sign-in, and the chat's tool servers (`chatServer.ts`) that carry them to
 * Claude beside the door's look and hear.
 *
 * One server a project, each with its own key and its tools bound to that
 * project (Ivan, 2026-11-07: "all chats needs to be parallel and take its
 * own captures"). There was one for every chat, and its tools asked which
 * project the Studio was showing: with Claude at work on two scenes, a look
 * that named no folder drew the scene the member had switched to, and
 * pack_artwork wrote one scene's artwork into the other.
 */

/** The look offers no folder to name: a chat's look is its own project's. */
const LOOK_WITHOUT_FOLDER = {
  ...LOOK_SCHEMA,
  properties: Object.fromEntries(
    Object.entries(LOOK_SCHEMA.properties).filter(([key]) => key !== 'folder'),
  ),
};

/** The same for the three views: they are this project's. */
const VIEWS_WITHOUT_FOLDER = {
  ...VIEWS_SCHEMA,
  properties: Object.fromEntries(
    Object.entries(VIEWS_SCHEMA.properties).filter(([key]) => key !== 'folder'),
  ),
};

/** The same for the frames watched: they are this project's too. */
const WATCH_WITHOUT_FOLDER = {
  ...WATCH_SCHEMA,
  properties: Object.fromEntries(
    Object.entries(WATCH_SCHEMA.properties).filter(([key]) => key !== 'folder'),
  ),
};

/** And for the grid checked. */
const GRID_WITHOUT_FOLDER = {
  ...GRID_SCHEMA,
  properties: Object.fromEntries(
    Object.entries(GRID_SCHEMA.properties).filter(([key]) => key !== 'folder'),
  ),
};

/** And for the song watched. */
const SONG_WITHOUT_FOLDER = {
  ...SONG_SCHEMA,
  properties: Object.fromEntries(
    Object.entries(SONG_SCHEMA.properties).filter(([key]) => key !== 'folder'),
  ),
};

/** The door's look, watch and hear, bound to the project in `folder`. */
const ownLookTools = (door: IStudioLook, folder: string): IMcpTool[] =>
  createStudioTools({
    look: (request) => door.look({ ...request, folder }),
    hear: door.hear,
    ...(door.shapeNow ? { shapeNow: door.shapeNow } : {}),
    pictures: watchPictures,
  }).map((tool) => {
    if (tool.name === 'look_at_scene') {
      return { ...tool, inputSchema: LOOK_WITHOUT_FOLDER };
    }
    if (tool.name === 'look_at_views') {
      return { ...tool, inputSchema: VIEWS_WITHOUT_FOLDER };
    }
    if (tool.name === 'check_grid') {
      return { ...tool, inputSchema: GRID_WITHOUT_FOLDER };
    }
    if (tool.name === 'watch_the_song') {
      return { ...tool, inputSchema: SONG_WITHOUT_FOLDER };
    }
    return tool.name === 'watch_scene'
      ? { ...tool, inputSchema: WATCH_WITHOUT_FOLDER }
      : tool;
  });

export interface IChatPicturesDeps {
  root: string;
  /**
   * Each project's chat folder, shared with FluidWallpapers
   * (`studioShare/sharedChats.ts`): its "Always allow" is kept there.
   * Under `root` by the project's id when left out.
   */
  chatDirOf?: (projectId: string) => string;
  pageOf(): WebContents | undefined;
  fromWindow(event: IpcMainInvokeEvent): boolean;
  /** The Studio's project in `folder`, if the member may use it now. */
  projectAt(folder: string): TAgentProject;
  /** The folders of the member's own projects. */
  ownFolders: () => readonly string[];
  /** The member's Stop for the reply in progress on a project. */
  signalOf(projectId: string): AbortSignal;
  door: IStudioLook;
  version: string;
  /** Whether a project is still one from outside FluidEQ (`chatAsks.ts`). */
  stillOutside?: (projectId: string) => boolean;
  logger?: { info(message: string): void; warn(message: string): void };
}

const CHANNELS = [
  'studio-chat-answer',
  'studio-chat-packed',
  'studio-chat-video-frames',
  'studio-chat-ideas-tried',
  'studio-chat-makers',
  'studio-chat-makers-known',
  'studio-chat-higgsfield-connect',
];

/**
 * The window's frames of a video, read as nothing unless they are what was
 * asked: as many as asked, each PNG bytes, none larger than a frame can be.
 * video_frames looks at each again before writing it.
 */
const readFrames = (
  raw: unknown,
  ask: IStudioChatVideoAsk,
): TStudioChatVideoAnswer => {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, reason: 'failed' };
  }
  const answer = raw as Record<string, unknown>;
  if (answer.ok === false) {
    return answer.reason === 'unreadable'
      ? { ok: false, reason: 'unreadable' }
      : { ok: false, reason: 'failed' };
  }
  const { frames, width, height, duration } = answer;
  const sized = (value: unknown) =>
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= ask.edge;
  return Array.isArray(frames) &&
    frames.length === ask.count &&
    frames.every((frame) => frame instanceof Uint8Array) &&
    sized(width) &&
    sized(height) &&
    typeof duration === 'number' &&
    Number.isFinite(duration)
    ? {
        ok: true,
        frames: frames as Uint8Array[],
        width: width as number,
        height: height as number,
        duration,
      }
    : { ok: false, reason: 'failed' };
};

/** The window's packed artwork, read as nothing unless it is what was asked. */
const readPacked = (
  raw: unknown,
  ask: IStudioChatPackAsk,
): TStudioChatPackAnswer => {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, reason: 'failed' };
  }
  const answer = raw as Record<string, unknown>;
  if (answer.ok === false) {
    return answer.reason === 'too-big' || answer.reason === 'unreadable'
      ? { ok: false, reason: answer.reason }
      : { ok: false, reason: 'failed' };
  }
  const { webp } = answer;
  if (
    !(webp instanceof Uint8Array) ||
    webp.byteLength > MAX_SCENE_ARTWORK_BYTES
  ) {
    return { ok: false, reason: 'failed' };
  }
  const size = readWebpSize((at) => webp[at], webp.byteLength);
  return size && size.width === ask.width && size.height === ask.height
    ? { ok: true, webp }
    : { ok: false, reason: 'failed' };
};

export const createChatPictures = ({
  root,
  chatDirOf,
  pageOf,
  fromWindow,
  projectAt,
  ownFolders,
  signalOf,
  door,
  version,
  stillOutside,
  logger,
}: IChatPicturesDeps) => {
  const asks = createChatAsks({
    root,
    ...(chatDirOf ? { dirOf: chatDirOf } : {}),
    show: (projectId, ask) =>
      pageOf()?.send('studio-chat-ask', { projectId, ask }),
    ...(stillOutside ? { stillOutside } : {}),
  });

  /**
   * Higgsfield as the chat can use it (`higgsfieldWatch.ts`): the last
   * answer at once, checked again on every ask, and the window told whenever
   * a chat's own report changes it.
   */
  const higgsfield = createHiggsfieldWatch({
    file: path.join(root, 'higgsfield.json'),
    list: () => higgsfieldServers(),
    named: (name) => higgsfieldServerNamed(name),
    changed: (account: THiggsfieldAccount) =>
      pageOf()?.send('studio-chat-makers-changed', account),
    ...(logger ? { logger } : {}),
  });
  /**
   * Counted up whenever the member's servers were changed here: a Claude
   * Code reads its servers once, at its start, so a chat started before
   * starts again at its next message (`chatSessions.ts`).
   */
  let serversChanged = 0;
  const changedServers = () => {
    serversChanged += 1;
    higgsfield.forgetSeen();
  };

  // The window's page is kept while it does any of these, as for a door's
  // ask (`windowAsks.ts`): a chat's turn can outlast the window being seen.
  const keep = () => keepWindowPage('studio-agent');
  const packs = createWindowAsks<IStudioChatPackAsk, TStudioChatPackAnswer>({
    channel: 'studio-chat-pack',
    pageOf,
    signalOf,
    read: readPacked,
    keep,
  });
  const videos = createWindowAsks<IStudioChatVideoAsk, TStudioChatVideoAnswer>({
    channel: 'studio-chat-video',
    pageOf,
    signalOf,
    read: readFrames,
    keep,
  });
  const ideaTrials = createWindowAsks<
    IStudioIdeaTrialAsk,
    TStudioIdeaTrialAnswer
  >({
    channel: 'studio-chat-ideas',
    pageOf,
    signalOf,
    read: (raw, ask) => readIdeaTrialAnswer(raw, ask.sources.length),
    keep,
  });
  // Every chat's ideas, so no chat shows the member one shown before.
  const ideasShown = createIdeasShown(root, logger);

  /**
   * The project as its chat started on it, asked again on every call: a
   * project taken off the list, locked, or moved since is no project of
   * this chat's, and never the one the Studio happens to show instead.
   */
  const boundProject = (projectId: string, folder: string): TAgentProject => {
    const found = projectAt(folder);
    return found.ok && found.id !== projectId
      ? { ok: false, reason: 'not-a-project' }
      : found;
  };

  const servers = new Map<
    string,
    { folder: string; server: ReturnType<typeof createChatServer> }
  >();

  /**
   * The project's own server, made on its chat's first message - or where
   * a Claude Code held across a restart already reaches it (`at`).
   */
  const serverFor = (
    projectId: string,
    folder: string,
    at?: { port: number; key: string },
  ) => {
    const known = servers.get(projectId);
    if (known?.folder === folder) {
      return known.server;
    }
    known?.server.close().catch(() => undefined);
    const server = createChatServer({
      tools: [
        ...ownLookTools(door, folder),
        lookAnimationTool(folder),
        ...createPictureTools({
          project: () => boundProject(projectId, folder),
          packInWindow: (what) => packs.ask(projectId, what),
          ...(logger ? { logger } : {}),
        }),
        // The chat makes and mends animation sheets itself: from the
        // project's own pictures, in main, nothing started.
        ...createSheetTools({
          project: () => boundProject(projectId, folder),
          signal: () => signalOf(projectId),
          codec: sheetCodec,
        }),
        // A video becomes an animation: the window draws its frames.
        createVideoFramesTool({
          project: () => boundProject(projectId, folder),
          signal: () => signalOf(projectId),
          framesInWindow: (what) => videos.ask(projectId, what),
        }),
        // The publish line, in the one shape the Publish dialog reads.
        createWhatsNewTool({
          project: () => boundProject(projectId, folder),
        }),
        // And the categories the dialog opens with.
        createCategoriesTool({
          project: () => boundProject(projectId, folder),
        }),
        // Asking before building: ideas to pick from, or one question.
        createScenesTool({
          folder,
          folders: ownFolders,
          codec: sheetCodec,
          shown: ideasShown,
        }),
        ...createIdeaTools({
          tryInWindow: (sources) => ideaTrials.ask(projectId, { sources }),
          codec: sheetCodec,
          shown: ideasShown,
        }),
      ],
      version,
      ...(logger ? { logger } : {}),
      ...(at ? { at } : {}),
    });
    servers.set(projectId, { folder, server });
    return server;
  };

  ipcMain.handle(
    'studio-chat-answer',
    (event, id: unknown, answer: unknown) => {
      if (
        fromWindow(event) &&
        typeof id === 'string' &&
        isStudioChatAnswer(answer)
      ) {
        asks.answer(id, answer);
      }
    },
  );

  // Checked again (`claude mcp get` or `list`), answered once it is.
  ipcMain.handle('studio-chat-makers', (event) =>
    fromWindow(event) ? higgsfield.refresh() : undefined,
  );
  // The last answer, kept across runs, with nothing started: the card
  // opens on it while the check above runs.
  ipcMain.handle('studio-chat-makers-known', (event) =>
    fromWindow(event) ? higgsfield.known() : undefined,
  );

  /**
   * "Set up Higgsfield" and "Sign in with Higgsfield", one press each:
   * added to the member's own Claude Code when the chat has none it can
   * use - not there at all, or only a claude.ai connector, which a headless
   * Claude Code does not reach - then Claude Code's own sign-in to it while
   * nobody is signed in. Answers what there is afterwards, whatever
   * happened: the card shows that. `another` is "Use another account":
   * Claude Code forgets the sign-in it has first.
   */
  ipcMain.handle(
    'studio-chat-higgsfield-connect',
    async (event, another: unknown) => {
      if (!fromWindow(event)) {
        return undefined;
      }
      let listed = await higgsfield.listNow();
      let server = higgsfield.choose(listed);
      if (!server || server.account.state === 'connector') {
        if (!listed.some(({ name }) => !isConnector(name))) {
          await addHiggsfield();
          changedServers();
          listed = await higgsfield.listNow();
        }
        // The member's own server now outranks the connector beside it.
        server = higgsfield.choose(listed);
      } else if (another === true && server.account.state === 'ready') {
        await signOutOfHiggsfield(server.name);
        changedServers();
        server = higgsfield.choose(await higgsfield.listNow());
      }
      if (server?.account.state === 'signed-out') {
        await signInToHiggsfield(server.name);
        changedServers();
      }
      // A sign-in made a moment ago in the browser counts at once.
      await higgsfield.listNow();
      return higgsfield.known() ?? { state: 'missing' };
    },
  );

  ipcMain.handle(
    'studio-chat-packed',
    (event, id: unknown, answer: unknown) => {
      if (fromWindow(event)) {
        packs.answer(id, answer);
      }
    },
  );

  ipcMain.handle(
    'studio-chat-ideas-tried',
    (event, id: unknown, answer: unknown) => {
      if (fromWindow(event)) {
        ideaTrials.answer(id, answer);
      }
    },
  );

  ipcMain.handle(
    'studio-chat-video-frames',
    (event, id: unknown, answer: unknown) => {
      if (fromWindow(event)) {
        videos.answer(id, answer);
      }
    },
  );

  return {
    asks,
    /** A chat's Claude Code reported its servers at the start of a turn. */
    noteServers: (servers: TServersSeen) => higgsfield.noteServers(servers),
    /** How many times the member's servers were changed here (`serversChanged`). */
    serversChanged: () => serversChanged,
    /** Where the project's Claude Code reaches its tools. */
    address: (
      projectId: string,
      folder: string,
      at?: { port: number; key: string },
    ) => serverFor(projectId, folder, at).address(),
    /** The project's chat let go: its server stops listening. */
    close: async (projectId: string) => {
      const known = servers.get(projectId);
      servers.delete(projectId);
      await known?.server.close();
    },
    dispose: async () => {
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
      packs.dispose();
      videos.dispose();
      ideaTrials.dispose();
      const closing = [...servers.values()].map(({ server }) => server.close());
      servers.clear();
      await Promise.all(closing);
    },
  };
};

export type TChatPictures = ReturnType<typeof createChatPictures>;
