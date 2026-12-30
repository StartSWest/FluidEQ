/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import type { BrowserWindow } from 'electron';
import {
  isStudioChatModelOffered,
  type TStudioChatEntry,
} from '../../common/studioChat';
import { createChatTargets, type IChatTarget } from './chatTargets';
import removeAnimatorChats from './oldAnimatorChats';
import type { TAgentProject } from '../studioAgent/agentProject';
import type { IStudioLook } from '../studioAgent/studioTools';
import {
  mayGoAgain,
  readChatMessage,
  readChatPicks,
  resendOf,
  retryOf,
  type IChatMessage,
} from './chatMessage';
import createChatDrafts from './chatDraft';
import type { IChatAsked, IChatSession } from './chatLaunch';
import { createChatPictures } from './chatPictures';
import type { IChatLauncher } from './chatProcess';
import createChatQueue from './chatQueue';
import createChatRest from './chatRest';
import createChatSessions from './chatSessions';
import createChatShown from './chatShown';
import createChatTurns from './chatTurns';
import { fetchMadeFromWeb } from './chatPicturesFlow';
import {
  readNoteCategories,
  readNoteFirst,
  readNotePressed,
  readNoteTranslation,
} from './noteDue';
import { createContextAsks } from './chatContext';
import createChatUsage from './chatUsage';
import createUsageRead from './chatUsageRead';
import createChatWindow from './chatWindow';
import createPlanUsage from './planUsage';
import registerChatHandlers from './chatHandlers';
import { createPastChats } from './pastChats';
import {
  bringChatsInto,
  CHAT_FILE,
  CHAT_LOCK_FILE,
  chatHolder,
  markChat,
  releaseChatLock,
  sharedChatDir,
  takeChatLock,
  touchChatLock,
} from '../studioShare/sharedChats';
import { createTranscripts } from './chatTranscript';
import createTranscriptCache from './transcriptCache';
import { stageViewLine } from '../studioAgent/viewsTool';
import createAccountSwitch from './accountSwitch';
import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import { isSoundChatKey } from '../../common/soundChat/soundChatKeys';
import chatFolderNameOf from './chatFolderName';
import { createSoundChat, type ISoundLibrary } from '../soundChat/soundChat';
import { noteWorkOver, watchWork } from '../workUnderway';
import {
  claudeConfigFolder,
  findClaudeCode,
  signedInAccount,
  startClaudeCode,
  systemEnv,
} from './claudeCode';
import { createClaudeModels, CREDENTIALS, watchFolder } from './claudeModels';
import {
  readShippedSkills,
  removeOldChatPlugin,
  shippedPluginDir,
  skillsDigest,
} from './studioSkills';

/**
 * The Studio's chat (Ivan, 2026-10-09: "they connect their claude sub account
 * … and they can chat right there in the fluid to create vizualizers").
 *
 * What FluidEQ does, and what it will not, follow Anthropic's conditions for
 * a product running Claude Code (code.claude.com/docs/en/legal-and-compliance),
 * written out where Claude Code is started (`chatLaunch.ts`). Nothing runs
 * unless the member sent a message or pressed something: a reply is one
 * answer to one turn, and no loop asks Claude anything.
 *
 * One Claude Code process a project, kept for as long as the chat goes on, so
 * a second message is answered without starting anew; a process that ends
 * is started again on the next message with the session it was in
 * (`chatSessions.ts`).
 */

/** This app, as the shared chats' lock names it. */
const APP = 'fluideq';

export interface IStudioChatDeps {
  userDataDir: string;
  /**
   * Where the chats FluidWallpapers shares are (`studioShare/sharedChats.ts`):
   * each project's chat, its versions, past chats, draft and "Always
   * allow", kept by the project's folder. FluidEQ's old
   * `studio-chat/<id>/` is brought there at start. Left out (the tests),
   * the chats stay in `<userData>/studio-chat/<id>`.
   */
  sharedRoot?: string;
  /** A project's folder, by its id here: where its shared chat is kept. */
  folderOf?: (projectId: string) => string | undefined;
  getMainWindow: () => BrowserWindow | null | undefined;
  /** The open project, as the door finds it: the member's own and usable. */
  agentProject(folder?: string): TAgentProject;
  /** The folders of the member's own projects, never one only opened. */
  ownFolders?: () => readonly string[];
  /** The agent door's look and hear, carried on the chat's own door. */
  door: IStudioLook;
  version: string;
  /** How its Claude Code is started (`chatProcess.ts`). */
  launcher: IChatLauncher;
  /** A reply finished, however it finished: its project's files may have changed. */
  onReplyEnded?: (projectId: string) => void;
  /** Whether a project's chat must ask before every command (`projectOrigin.ts`). */
  mustAsk?: (projectId: string) => boolean;
  /**
   * Whether the scene in a folder has a version in the gallery: only then
   * does a turn that changed it owe an update note (`noteDue.ts`).
   */
  isPublished?: (folder: string) => boolean;
  /** When a scene's gallery version went out, as last heard (`chatTurns.ts`). */
  galleryAt?: (sceneId: string) => number | undefined;
  /** The Library, for the sound chat's measurements, once it is open. */
  library?: () => ISoundLibrary | undefined;
  logger?: { info(message: string): void; warn(message: string): void };
}

/** Claude Code's own command that makes a conversation smaller. */
const COMPACT = '/compact';

export const createStudioChat = ({
  userDataDir,
  sharedRoot,
  folderOf = () => undefined,
  getMainWindow,
  agentProject,
  ownFolders = () => [],
  door,
  version,
  launcher,
  onReplyEnded,
  mustAsk,
  isPublished = () => false,
  galleryAt = () => undefined,
  library = () => undefined,
  logger,
}: IStudioChatDeps) => {
  const root = path.join(userDataDir, 'studio-chat');
  // Each project's chat, shared with FluidWallpapers: one app writes it at
  // a time.
  const shared = sharedRoot ?? root;
  const sharing = path.resolve(shared) !== path.resolve(root);
  /**
   * A project's chat folder: the shared one, by its folder; FluidEQ's own,
   * by the chat's folder name (`chatFolderName.ts`), for a project no list
   * names a folder for.
   */
  const chatDirOf = (projectId: string) => {
    const folder = sharing ? folderOf(projectId) : undefined;
    return folder
      ? sharedChatDir(shared, folder)
      : path.join(root, chatFolderNameOf(projectId));
  };
  const transcripts = createTranscripts(chatDirOf, logger);
  const chatWindow = createChatWindow(getMainWindow);
  const { pageOf, fromWindow, handle } = chatWindow;
  /** The chats whose lock FluidEQ holds now. */
  const holding = new Set<string>();
  /** The other app answering in a project's chat now, if one is. */
  const elsewhere = (projectId: string) => {
    try {
      return chatHolder(chatDirOf(projectId), APP);
    } catch {
      return undefined;
    }
  };
  const { transcriptOf, save, saveWith, unload, changedOnDisk, readable } =
    createTranscriptCache(
      transcripts,
      logger,
      (projectId) => elsewhere(projectId) !== undefined,
      // Each write while FluidEQ answers says it is still at it.
      (projectId) => {
        if (holding.has(projectId)) {
          try {
            touchChatLock(chatDirOf(projectId), APP);
          } catch {
            // Refreshed at the next write.
          }
        }
      },
      // The window was shown it as empty: it loads it again.
      (projectId) => pageOf()?.send('studio-chat-shared', { projectId }),
    );
  // What Claude Code offers, asked at the first picker and again whenever
  // Claude Code changes; every picker in the window hears a change.
  const claudeModels = createClaudeModels({
    dir: root,
    logger,
    onChange: (models) => pageOf()?.send('studio-chat-models-changed', models),
  });
  // The message being written, kept per project until it is sent.
  createChatDrafts({ root, dirOf: chatDirOf, handle });

  /** Already aborted: what a project with no reply running is handed. */
  const nothingRunning = new AbortController();
  nothingRunning.abort();
  // Each project's running Claude Code (`chatSessions.ts`).
  const sessions = new Map<string, IChatSession>();
  // Tune with AI: a chat of the same kind with a folder, a brief and a door
  // of its own (`soundChat/soundChat.ts`), reached with its own key where a
  // scene's chat is reached with its project's.
  const sound = createSoundChat({
    userDataDir,
    pageOf,
    handle,
    signalOf: (key) =>
      sessions.get(key)?.controller?.signal ?? nothingRunning.signal,
    library,
    version,
    ...(logger ? { logger } : {}),
  });
  /**
   * The chat the window is on: a tuning's while the sound chat's pane is in
   * front, otherwise the open project's. One window shows one chat, so
   * every action from it is on that one. The window names the tuning in
   * front (`soundChatKeys.ts`); `true` from an older window is the
   * general one.
   */
  let soundInFront: string | undefined;
  handle('sound-chat-front', undefined, (on) => {
    if (isSoundChatKey(on)) {
      soundInFront = on;
    } else {
      soundInFront = on === true ? SOUND_CHAT_KEY : undefined;
    }
  });
  /**
   * The chats whose pane the window shows, as it settled
   * (`renderer/studio/chat/chatPanes.ts`): a scene's while the Studio's
   * column is open on it, or its tab chosen where the bench is narrow; Tune
   * with AI while its pane is up. Apart from `sound-chat-front`, which
   * says only which chat the window's parts talk to.
   */
  let shownPanes: readonly string[] = [];
  handle('studio-chat-panes', undefined, (on) => {
    shownPanes = Array.isArray(on)
      ? on.filter((key): key is string => typeof key === 'string')
      : [];
    rest.settleAll();
  });
  /**
   * Whether a chat is in view: a tuning while Tune with AI's pane is up,
   * whichever of its tabs is in front (the member goes from one to another),
   * and a scene's while its pane shows it.
   */
  const isShown = (projectId: string) =>
    isSoundChatKey(projectId)
      ? shownPanes.some(isSoundChatKey)
      : shownPanes.includes(projectId);
  const frontProject = (): TAgentProject =>
    soundInFront
      ? { ok: true, id: soundInFront, folder: sound.folderOf(soundInFront) }
      : agentProject();
  // A tuning's folder is FluidEQ's own: never a scene from outside.
  const sceneMustAsk = mustAsk
    ? (projectId: string) => !isSoundChatKey(projectId) && mustAsk(projectId)
    : undefined;
  const pictures = createChatPictures({
    root,
    chatDirOf,
    pageOf,
    fromWindow,
    projectAt: (folder) => agentProject(folder),
    ownFolders,
    signalOf: (projectId) =>
      sessions.get(projectId)?.controller?.signal ?? nothingRunning.signal,
    door,
    version,
    ...(sceneMustAsk ? { stillOutside: sceneMustAsk } : {}),
    ...(logger ? { logger } : {}),
  });

  const isBusy = (projectId: string) =>
    turns.isWorking(projectId, sessions.get(projectId));

  // A reply being written, or a message on its way to one, holds back an
  // update that would restart FluidEQ under it (`workUnderway.ts`).
  // So does a picture still coming in, made and paid for by then.
  const forgetWork = watchWork(() =>
    [...sessions.keys()].some(
      (projectId) => isBusy(projectId) || turns.isBringing(projectId),
    ),
  );

  /** One entry changed: the window upserts it by id. */
  const tell = (projectId: string, entry: TStudioChatEntry) => {
    pageOf()?.send('studio-chat-entry', {
      projectId,
      entry,
      busy: isBusy(projectId),
    });
    if (entry.kind === 'claude' && entry.state !== 'working') {
      onReplyEnded?.(projectId);
      sound.tuningOf(projectId)?.replyEnded();
      // Once nothing more goes on in it (a queued message starts the next
      // turn at once), the chat is FluidWallpapers' to write again.
      setImmediate(() => {
        if (!isBusy(projectId)) {
          letGoOfChat(projectId);
          // Its pane closed while it worked: its Claude Code goes now.
          rest.settle(projectId);
          noteWorkOver();
        }
      });
    }
  };

  /**
   * The chat as FluidWallpapers left it, when it wrote since: read again
   * from disk, and its Claude Code ended, so the next message carries on the
   * conversation as both apps left it rather than as this one remembers it.
   */
  const catchUp = (projectId: string) => {
    if (!isBusy(projectId) && changedOnDisk(projectId)) {
      chatSessions.end(projectId);
      unload(projectId);
    }
  };

  /** The chat let go of, for FluidWallpapers to write. */
  const letGoOfChat = (projectId: string) => {
    if (!holding.delete(projectId)) {
      return;
    }
    try {
      releaseChatLock(chatDirOf(projectId), APP);
    } catch (error) {
      logger?.warn(`The Studio's chat was not let go of: ${String(error)}`);
    }
  };

  /**
   * The chat taken for FluidEQ before a reply begins: false while another
   * app answers in it, or its file cannot be read, and nothing may be written
   * to it.
   */
  const claimChat = (projectId: string, folder: string): boolean => {
    const dir = chatDirOf(projectId);
    try {
      if (!takeChatLock(dir, APP).taken) {
        return false;
      }
      holding.add(projectId);
      markChat(dir, APP, folder);
    } catch (error) {
      logger?.warn(`The Studio's chat could not be taken: ${String(error)}`);
      return false;
    }
    catchUp(projectId);
    // After the catch-up, which reads again what the other app wrote.
    if (!readable(projectId)) {
      letGoOfChat(projectId);
      return false;
    }
    return true;
  };

  /**
   * The projects with a message the member sent while their chat could not be
   * taken, waiting to go the moment it can.
   */
  const heldForLater = new Set<string>();

  const usage = createChatUsage({
    contextOf: (projectId) => transcriptOf(projectId).context,
    setContext: (projectId, context) => {
      transcriptOf(projectId).context = context;
    },
    // A reply running keeps it as it goes; a chat FluidWallpapers has
    // written since is never written over for it.
    saveContext: (projectId) => {
      if (!isBusy(projectId) && !changedOnDisk(projectId)) {
        save(projectId);
      }
    },
    send: (channel, payload) => pageOf()?.send(channel, payload),
  });

  const contextAsks = createContextAsks();
  /** What fills a chat's window, asked of the Claude Code it is running on. */
  const askContext = (projectId: string): Promise<void> => {
    const session = sessions.get(projectId);
    return session && !session.retiring
      ? contextAsks.ask(projectId, session.process)
      : Promise.resolve();
  };

  // The plan's usage, always asked of a Claude Code started for the question,
  // which names the account it read it for (`planUsage.ts`).
  const usageRead = createUsageRead({
    executable: () => findClaudeCode(systemEnv()),
    start: (executable, args, cwd) =>
      startClaudeCode(executable, args, {
        cwd,
        stdio: ['pipe', 'pipe', 'ignore'],
        windowsHide: true,
      }),
    cwd: root,
    onReading: (reading) => planUsage.reading(reading),
    onEnded: () => planUsage.ended(),
  });
  const planUsage = createPlanUsage({
    root,
    read: usageRead.read,
    send: (news) => pageOf()?.send('studio-chat-limits', news),
    ...(logger ? { logger } : {}),
  });
  const queue = createChatQueue((projectId, queued) =>
    pageOf()?.send('studio-chat-queue', { projectId, queued }),
  );

  const upsert = (projectId: string, entry: TStudioChatEntry) => {
    const transcript = transcriptOf(projectId);
    const at = transcript.entries.findIndex((known) => known.id === entry.id);
    if (at === -1) {
      transcript.entries.push(entry);
    } else {
      transcript.entries[at] = entry;
    }
    tell(projectId, entry);
  };

  const turns = createChatTurns({
    queue,
    upsert,
    tell,
    save,
    saveWith,
    versionsOf: transcripts.versionsOf,
    entriesOf: (projectId) => transcriptOf(projectId).entries,
    dropAsks: pictures.asks.drop,
    isPublished,
    galleryAt,
    fetchMade: fetchMadeFromWeb,
    tookLost: (projectId) => chatSessions.tookLost(projectId),
    take: (projectId, folder, session) => {
      if (!claimChat(projectId, folder)) {
        return false;
      }
      // Taking it reads what FluidWallpapers wrote since, which ends this
      // Claude Code: it knows a conversation the chat has left behind.
      // Nor one the member's next message has another in the place of: its
      // last word would open a second reply over the one being written.
      const speaking = sessions.get(projectId);
      if (speaking !== session) {
        if (!speaking) {
          letGoOfChat(projectId);
        }
        return false;
      }
      return true;
    },
  });

  // The copy of the skills the first version kept here: the chat loads
  // them from what FluidEQ ships now.
  try {
    removeOldChatPlugin(root);
  } catch (error) {
    logger?.warn(
      `The Studio chat's old copy of FluidEQ's skills was not removed: ${String(error)}`,
    );
  }
  // The animations' own chats are gone (Ivan, 2026-11-10: "remove that
  // second chat"); what they left on disk goes with them, once.
  try {
    const ownChats = createTranscripts(root);
    removeAnimatorChats(
      root,
      (folderName) => ownChats.read(decodeURIComponent(folderName)).sessionId,
    );
  } catch (error) {
    logger?.warn(
      `The Studio's old animator chats were not all removed: ${String(error)}`,
    );
  }
  // FluidEQ's chats from before they were shared, brought in by renaming:
  // merged with FluidWallpapers' where it brought the same chat first. A
  // chat FluidWallpapers is answering in now comes at a later start.
  if (sharing) {
    try {
      const brought = bringChatsInto(root, shared, APP, {
        folderOf,
        ...(logger ? { logger } : {}),
      });
      if (brought.moved.length + brought.merged.length > 0) {
        logger?.info(
          `The Studio's chats are shared with FluidWallpapers now: ${brought.moved.length} moved, ${brought.merged.length} merged`,
        );
      }
    } catch (error) {
      logger?.warn(
        `The Studio's chats were not brought into the shared chats: ${String(error)}`,
      );
    }
  }

  // The Claude account signed in, followed from the first chat on: a switch
  // ends the chats still on the account left (`chatSessions.switched`).
  const accountSwitch = createAccountSwitch({
    who: () => signedInAccount(),
    folder: () => claudeConfigFolder(systemEnv()),
    file: CREDENTIALS,
    watch: watchFolder,
    switched: () => chatSessions.switched(),
  });

  const chatSessions = createChatSessions({
    root,
    ownDirOf: (projectId) => path.join(root, chatFolderNameOf(projectId)),
    // What the conversation before it had measured is not this one's to say.
    onLost: (projectId) => sound.tuningOf(projectId)?.forgetFacts(),
    resend: (projectId, folder, replyId, picks, why, asked) => {
      answerAgain(projectId, folder, replyId, picks, why, asked).catch(
        (error: unknown) => {
          logger?.warn(`A Studio reply was not sent again: ${String(error)}`);
        },
      );
    },
    // A reply left running across a restart writes on: the chat is ours.
    onResumed: (projectId, folder) => {
      claimChat(projectId, folder);
    },
    ...(sceneMustAsk ? { mustAsk: sceneMustAsk } : {}),
    closedOf: (projectId) => sound.tuningOf(projectId),
    following: accountSwitch.follow,
    // What waited on a chat ended for a switch goes on, on the new account,
    // as it would have on the old one; a chat answering again by then reads
    // it at its next step.
    retired: (projectId, folder) => {
      if (isBusy(projectId)) {
        return;
      }
      const waiting = queue.takeWaiting(projectId);
      if (waiting.length > 0) {
        dispatch(projectId, folder, waiting).catch((error: unknown) => {
          logger?.warn(
            `What waited in a Studio chat did not go on after the Claude account changed: ${String(error)}`,
          );
        });
      }
    },
    offered: (model) => isStudioChatModelOffered(claudeModels.known(), model),
    refuse: claudeModels.refuse,
    sessions,
    launcher,
    transcriptOf,
    save,
    upsert,
    turns,
    queue,
    pictures,
    noteUsage: (projectId, use) => {
      usage.note(projectId, use);
      if (use.type === 'filling') {
        contextAsks.settled(projectId);
      } else if (
        use.type === 'context' &&
        transcriptOf(projectId).context?.parts === undefined
      ) {
        // A conversation's first message, or the one after it was compacted:
        // its window and what fills it, without waiting for the reply's end.
        askContext(projectId).catch(() => undefined);
      }
    },
    answered: (projectId) => {
      planUsage.answered();
      askContext(projectId).catch(() => undefined);
    },
    gone: contextAsks.settled,
    skills: () => {
      const dir = shippedPluginDir();
      try {
        const shipped = readShippedSkills(dir);
        return shipped.length > 0
          ? { dir, digest: skillsDigest(shipped) }
          : undefined;
      } catch (error) {
        logger?.warn(
          `FluidEQ's agent skills could not be read for the chat: ${String(error)}`,
        );
        return undefined;
      }
    },
    ...(logger ? { logger } : {}),
  });
  const { sessionFor } = chatSessions;
  // A chat's Claude Code kept only while its pane is open or it works.
  const rest = createChatRest({
    running: () => sessions.keys(),
    isBusy: (projectId) =>
      isBusy(projectId) ||
      turns.isBringing(projectId) ||
      chatSessions.isOpening(projectId),
    isShown,
    isOpening: chatSessions.anyOpening,
    end: chatSessions.end,
    rest: () => launcher.rest(),
    ...(logger ? { logger } : {}),
  });

  const { sceneChat } = createChatTargets(frontProject);

  /**
   * Which view the member's stage shows, written to Claude after their words
   * and never shown as theirs (`stageViewLine`): "look at this" then names a
   * view without the AI having to ask (Ivan, 2026-11-12).
   */
  const stageView = (projectId: string) =>
    door.shapeNow && !isSoundChatKey(projectId)
      ? [{ words: stageViewLine(door.shapeNow()) }]
      : [];

  /**
   * Messages to Claude, now, as one turn: each shown as the member wrote it,
   * then all written to Claude Code together, on the latest one's picks.
   */
  const dispatch = async (
    projectId: string,
    folder: string,
    messages: readonly IChatMessage[],
  ): Promise<void> => {
    const latest = messages[messages.length - 1];
    if (!latest) {
      return;
    }
    // FluidWallpapers is answering in this chat, or its file cannot be read:
    // the messages wait, shown in the queue, and go once it can be taken
    // (`sendHeld`).
    if (!claimChat(projectId, folder)) {
      messages.forEach((message) => turns.queueMessage(projectId, message));
      heldForLater.add(projectId);
      return;
    }
    turns.show(projectId, messages);
    const session = await sessionFor(projectId, folder, latest);
    if (session) {
      turns.begin(projectId, session, [...messages, ...stageView(projectId)]);
    } else {
      letGoOfChat(projectId);
    }
  };

  /**
   * Claude Code's own /compact: the conversation shrunk into a summary so
   * Claude can go on without running out of room. Shown as a reply with
   * one step, sized before and after, and nothing sent in the member's name.
   */
  const compact = async (
    chat: IChatTarget | undefined,
    raw: unknown,
  ): Promise<void> => {
    await chatSessions.ready;
    const picks = readChatPicks(raw);
    if (!chat || !picks || isBusy(chat.key)) {
      return;
    }
    if (
      transcriptOf(chat.key).entries.length === 0 ||
      !claimChat(chat.key, chat.folder)
    ) {
      return;
    }
    const session = await sessionFor(chat.key, chat.folder, picks);
    if (session) {
      turns.begin(chat.key, session, [{ words: COMPACT }]);
    } else {
      letGoOfChat(chat.key);
    }
  };

  /**
   * What fills the open chat's window, for its ring pressed: asked of the
   * Claude Code it runs on. A chat none runs on says what was last read of
   * it, and where nothing ever was, its Claude Code is started as its next
   * message would start it.
   */
  const readContext = async (
    chat: IChatTarget | undefined,
    raw: unknown,
  ): Promise<void> => {
    await chatSessions.ready;
    const picks = readChatPicks(raw);
    if (!chat || !picks) {
      return;
    }
    const { context, entries } = transcriptOf(chat.key);
    if (
      !sessions.has(chat.key) &&
      (context?.parts !== undefined ||
        entries.length === 0 ||
        elsewhere(chat.key) !== undefined ||
        !findClaudeCode(systemEnv()) ||
        !(await sessionFor(chat.key, chat.folder, picks)))
    ) {
      return;
    }
    await askContext(chat.key);
  };

  /**
   * The publish dialog met a publication with no note, a first version as
   * much as an update: the scene's chat asked to write it, on the member's picks, as FluidEQ and not in their name.
   * True when the ask went; false with nothing to ask (no conversation yet,
   * Claude Code missing) or a reply running, whose end asks by itself.
   */
  const askForNote = async (
    chat: IChatTarget | undefined,
    raw: unknown,
  ): Promise<boolean> => {
    await chatSessions.ready;
    const picks = readChatPicks(raw);
    if (!chat || !picks || isBusy(chat.key)) {
      return false;
    }
    // The dialog's own ask, as it opens, never starts a scene's first
    // conversation unbidden. The member's press does: refused on a scene
    // whose chat was still empty, "Write with AI" did nothing at all and
    // said nothing (Ivan, 2026-11-19, on Aurora: "write with AI is not
    // working").
    if (transcriptOf(chat.key).entries.length === 0 && !readNotePressed(raw)) {
      return false;
    }
    if (!claimChat(chat.key, chat.folder)) {
      return false;
    }
    const session = await sessionFor(chat.key, chat.folder, picks);
    const translation = readNoteTranslation(raw);
    const asked = session
      ? turns.askForNote(
          chat.key,
          session,
          translation,
          readNoteFirst(raw),
          readNoteCategories(raw),
        )
      : false;
    if (!asked) {
      letGoOfChat(chat.key);
    }
    return asked;
  };

  /**
   * A message from the window: sent now, with anything a failure left
   * waiting, or queued for Claude to read at its next step.
   */
  const send = async (
    chat: IChatTarget | undefined,
    raw: unknown,
  ): Promise<void> => {
    // A chat still being taken up after a restart is busy, and a message
    // to it waits in its queue like any other.
    await chatSessions.ready;
    const message = readChatMessage(raw);
    if (!message || !chat) {
      return;
    }
    if (isBusy(chat.key)) {
      turns.queueMessage(chat.key, message);
      return;
    }
    await dispatch(chat.key, chat.folder, [
      ...queue.takeWaiting(chat.key),
      message,
    ]);
  };

  /**
   * The failed reply at the end of the chat answered again, in its place, on
   * the member's words before it (Ivan, 2026-10-16: "after signed in with
   * claude it needs to auto refresh"): signing in from the reply's card ends
   * here, so the message goes on its own rather than being typed again. On
   * a Claude Code started afresh, which reads the sign-in as it is now.
   */
  const retry = async (
    chat: IChatTarget | undefined,
    raw: unknown,
  ): Promise<void> => {
    await chatSessions.ready;
    const picks = readChatPicks(raw);
    if (!chat || !picks || isBusy(chat.key)) {
      return;
    }
    if (!claimChat(chat.key, chat.folder)) {
      return;
    }
    const transcript = transcriptOf(chat.key);
    const again = retryOf(transcript.entries);
    if (!again) {
      letGoOfChat(chat.key);
      return;
    }
    chatSessions.end(chat.key);
    const session = await sessionFor(chat.key, chat.folder, picks);
    if (!session) {
      letGoOfChat(chat.key);
      return;
    }
    const at = transcript.entries.findIndex(({ id }) => id === again.replyId);
    const [failed] = at === -1 ? [] : transcript.entries.splice(at, 1);
    // The conversation is as new as it was when that one failed.
    const isNew =
      failed?.kind === 'claude' && failed.restarted === 'new-conversation';
    turns.begin(
      chat.key,
      session,
      [...again.messages, ...stageView(chat.key)],
      again.replyId,
      isNew ? 'new-conversation' : undefined,
    );
  };

  /**
   * A reply a restart of main cut off - its Claude Code ended in the middle
   * of it - or one Claude Code had no conversation left for, answered again
   * in its place, once, on what it was asked with (the member's words before
   * it, where a restart left only the chat) and the picks its Claude Code was
   * started with: the member asked once and is answered without asking again.
   * Not while the chat answers something else, nor once the member has
   * written since.
   */
  const answerAgain = async (
    projectId: string,
    folder: string,
    replyId: string,
    picks: Pick<IChatMessage, 'brief' | 'model' | 'effort'>,
    why: 'sent-again' | 'new-conversation',
    asked?: IChatAsked,
  ): Promise<void> => {
    await chatSessions.ready;
    const againOf = (): IChatAsked | undefined => {
      const { entries } = transcriptOf(projectId);
      return asked && mayGoAgain(entries, replyId)
        ? asked
        : resendOf(entries, replyId);
    };
    if (isBusy(projectId) || !againOf() || !claimChat(projectId, folder)) {
      return;
    }
    if (asked?.messages[0]?.words === COMPACT) {
      // Nothing to make smaller: a new conversation is as small as one gets.
      const { entries } = transcriptOf(projectId);
      const last = entries[entries.length - 1];
      if (last?.kind === 'claude') {
        chatSessions.tookLost(projectId);
        upsert(projectId, {
          ...last,
          state: 'done',
          restarted: 'new-conversation',
        });
        save(projectId);
      }
      letGoOfChat(projectId);
      return;
    }
    const session = await sessionFor(projectId, folder, picks);
    // The member may have written while it was being opened: theirs goes.
    const again = againOf();
    if (!session || !again || isBusy(projectId)) {
      if (!isBusy(projectId)) {
        letGoOfChat(projectId);
      }
      return;
    }
    const transcript = transcriptOf(projectId);
    transcript.entries = transcript.entries.filter(({ id }) => id !== replyId);
    if (asked) {
      turns.askAgain(projectId, session, asked, replyId);
    } else {
      turns.begin(
        projectId,
        session,
        [...again.messages, ...stageView(projectId)],
        replyId,
        why,
      );
    }
    logger?.info(
      `The Studio chat for ${projectId} sent its message again: ${why}.`,
    );
  };

  /**
   * Send now: with a reply running, Claude Code ends the step it is on and
   * reads what waits next (`chatTurns.ts`); with none, what waits goes as
   * a message of its own.
   */
  const sendNow = async (
    chat: IChatTarget | undefined,
    raw: unknown,
  ): Promise<void> => {
    await chatSessions.ready;
    const picks = readChatPicks(raw);
    if (!chat || !picks) {
      return;
    }
    const session = sessions.get(chat.key);
    if (session && turns.sendNow(chat.key, session)) {
      return;
    }
    if (isBusy(chat.key)) {
      return;
    }
    const waiting = queue.takeWaiting(chat.key);
    if (waiting.length > 0) {
      await dispatch(chat.key, chat.folder, waiting);
    }
  };

  const { chatOf, setPicks } = createChatShown({
    transcriptOf,
    save,
    saveWith,
    replyOf: (projectId) => sessions.get(projectId)?.reply,
    isBusy,
    standingAsk: pictures.asks.standing,
    queuedOf: queue.list,
  });
  /** The project whose shared chat folder is watched, while the window shows it. */
  let watching: { projectId: string; watcher: fs.FSWatcher } | undefined;
  let noticed = false;

  /**
   * What the member wrote while a chat could not be taken, sent once it can.
   * Asked as FluidWallpapers lets the chat go, and as the chat is opened: it
   * may have let it go while another was on screen, with nobody watching.
   */
  const sendHeld = (projectId: string, folder: string) => {
    if (
      !heldForLater.has(projectId) ||
      isBusy(projectId) ||
      elsewhere(projectId) ||
      !readable(projectId)
    ) {
      return;
    }
    heldForLater.delete(projectId);
    const waiting = queue.takeWaiting(projectId);
    if (waiting.length > 0) {
      dispatch(projectId, folder, waiting).catch((error: unknown) => {
        logger?.warn(
          `A message that waited for its chat was not sent: ${String(error)}`,
        );
      });
    }
  };

  /**
   * The open chat's shared folder watched, never polled: when
   * FluidWallpapers writes the chat, or takes it or lets it go, the window
   * loads it again (`studio-chat-shared`), so what its reply says shows here
   * as it goes. A message sent meanwhile goes once its reply ends.
   */
  const watchChat = (projectId: string, folder: string) => {
    if (!sharing || watching?.projectId === projectId) {
      return;
    }
    watching?.watcher.close();
    watching = undefined;
    const dir = chatDirOf(projectId);
    try {
      fs.mkdirSync(dir, { recursive: true });
      const watcher = fs.watch(dir, (_event, name) => {
        if ((name !== CHAT_FILE && name !== CHAT_LOCK_FILE) || noticed) {
          return;
        }
        // One look for the burst of events a single write makes.
        noticed = true;
        setImmediate(() => {
          noticed = false;
          if (isBusy(projectId) || holding.has(projectId)) {
            return;
          }
          pageOf()?.send('studio-chat-shared', { projectId });
          sendHeld(projectId, folder);
        });
      });
      watcher.on('error', () => {
        watcher.close();
        if (watching?.watcher === watcher) {
          watching = undefined;
        }
      });
      watching = { projectId, watcher };
    } catch (error) {
      logger?.warn(`The Studio's shared chat is not watched: ${String(error)}`);
    }
  };

  /**
   * The open project's chat as the window shows it: read again first when
   * FluidWallpapers wrote it since, and saying so while it answers in it.
   */
  const activeChat = () => {
    const chat = sceneChat();
    if (!chat) {
      return chatOf(chat);
    }
    watchChat(chat.key, chat.folder);
    catchUp(chat.key);
    sendHeld(chat.key, chat.folder);
    const shown = chatOf(chat);
    const other = holding.has(chat.key) ? undefined : elsewhere(chat.key);
    return shown && other ? { ...shown, elsewhere: other } : shown;
  };

  /**
   * Another chat takes the open one's place: its Claude Code ended, so the
   * next message starts on the chat now open, and the copy in memory
   * dropped, so it is read from disk again.
   */
  const letGo = (projectId: string) => {
    sound.tuningOf(projectId)?.forget();
    chatSessions.end(projectId);
    unload(projectId);
    pictures.asks.forget(projectId);
    pictures.close(projectId).catch(() => undefined);
    queue.clear(projectId);
    heldForLater.delete(projectId);
    letGoOfChat(projectId);
  };

  const past = createPastChats({
    root,
    dirOf: chatDirOf,
    transcripts,
    agentProject: frontProject,
    fromWindow,
    // A chat FluidWallpapers is answering in is not put aside for another,
    // nor replaced; nor one whose file cannot be read, with what waits for it.
    isBusy: (projectId) =>
      isBusy(projectId) ||
      elsewhere(projectId) !== undefined ||
      !readable(projectId),
    letGo,
    activeChat,
    asChat: (projectId, text) =>
      sound.tuningOf(projectId)?.notes.show(text) ?? text,
    ...(logger ? { logger } : {}),
  });

  registerChatHandlers({
    handle,
    models: claudeModels.list,
    signedIn: () => {
      claudeModels.refresh();
      accountSwitch.check();
    },
    agentProject: frontProject,
    restored: (projectId) => {
      sound
        .tuningOf(projectId)
        ?.restored()
        .catch(() => undefined);
    },
    isBusy,
    activeChat,
    setPicks: (raw) => setPicks(sceneChat(), raw),
    send: (raw) => send(sceneChat(), raw),
    compact: (raw) => compact(sceneChat(), raw),
    readContext: (raw) => readContext(sceneChat(), raw),
    askForNote: (raw) => askForNote(sceneChat(), raw),
    retry: (raw) => retry(sceneChat(), raw),
    unqueue: (projectId, id) =>
      turns.unqueue(projectId, sessions.get(projectId), id),
    sendNow: (raw) => sendNow(sceneChat(), raw),
    stop: (projectId) => {
      const session = sessions.get(projectId);
      if (session) {
        turns.stop(projectId, session);
      }
    },
    entriesOf: (projectId) => transcriptOf(projectId).entries,
    versionsOf: transcripts.versionsOf,
    // The card shows the account's last reading at once and, past the
    // minute, asks for a new one, which reaches it as news.
    limits: planUsage.ask,
  });

  return {
    /**
     * The member trusted a scene from outside FluidEQ: its waiting card is
     * one of their own now. Its next question in this reply asks as one of
     * theirs too (`chatSessions.ts`), and its next reply runs on their own
     * Claude Code rules.
     */
    trusted: (projectId: string) => pictures.asks.trusted(projectId),
    /**
     * A project's folder let go of, for a rename: its Claude Code stands in
     * it, and Windows renames no folder a program stands in. False while it
     * works, which a rename never cuts short.
     */
    leaveFolder: async (projectId: string): Promise<boolean> => {
      if (
        isBusy(projectId) ||
        turns.isBringing(projectId) ||
        chatSessions.isOpening(projectId)
      ) {
        return false;
      }
      await chatSessions.endAndWait(projectId);
      return true;
    },
    dispose: () => {
      forgetWork();
      watching?.watcher.close();
      watching = undefined;
      [...holding].forEach(letGoOfChat);
      chatWindow.dispose();
      accountSwitch.dispose();
      usageRead.dispose();
      pictures.dispose().catch(() => undefined);
      past.dispose();
      chatSessions.dispose();
      sound.dispose().catch(() => undefined);
    },
  };
};
