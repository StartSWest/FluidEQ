/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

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
  readChatMessage,
  readChatPicks,
  retryOf,
  type IChatMessage,
} from './chatMessage';
import createChatDrafts from './chatDraft';
import type { IChatSession } from './chatLaunch';
import { createChatPictures } from './chatPictures';
import type { IChatLauncher } from './chatProcess';
import createChatQueue from './chatQueue';
import createChatSessions from './chatSessions';
import createChatShown from './chatShown';
import createChatTurns from './chatTurns';
import { fetchMadeFromWeb } from './chatPicturesFlow';
import { readNoteFirst, readNotePressed, readNoteTranslation } from './noteDue';
import createChatUsage from './chatUsage';
import createUsageRead from './chatUsageRead';
import createChatWindow from './chatWindow';
import createPlanUsage from './planUsage';
import registerChatHandlers from './chatHandlers';
import { createPastChats } from './pastChats';
import { createTranscripts } from './chatTranscript';
import createTranscriptCache from './transcriptCache';
import { stageViewLine } from '../studioAgent/viewsTool';
import createAccountSwitch from './accountSwitch';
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
import createChatBusy from './chatBusy';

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

export interface IStudioChatDeps {
  userDataDir: string;
  getMainWindow: () => BrowserWindow | null | undefined;
  /** The open project, as the door finds it: the member's own and usable. */
  agentProject(folder?: string): TAgentProject;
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
  logger?: { info(message: string): void; warn(message: string): void };
  /**
   * Whether Claude is answering in any project. Its looks are drawn by the
   * window's page, so a window in the tray is kept until every reply has
   * finished (`windowUnload.ts`).
   */
  onBusy?: (isBusy: boolean) => void;
}

export const createStudioChat = ({
  userDataDir,
  getMainWindow,
  agentProject,
  door,
  version,
  launcher,
  onReplyEnded,
  mustAsk,
  isPublished = () => false,
  galleryAt = () => undefined,
  logger,
  onBusy,
}: IStudioChatDeps) => {
  const root = path.join(userDataDir, 'studio-chat');
  const transcripts = createTranscripts(root);
  const { transcriptOf, save, saveWith, unload } = createTranscriptCache(
    transcripts,
    logger,
  );
  const chatWindow = createChatWindow(getMainWindow);
  const { pageOf, fromWindow, handle } = chatWindow;
  // What Claude Code offers, asked at the first picker and again whenever
  // Claude Code changes; every picker in the window hears a change.
  const claudeModels = createClaudeModels({
    dir: root,
    logger,
    onChange: (models) => pageOf()?.send('studio-chat-models-changed', models),
  });
  // The message being written, kept per project until it is sent.
  createChatDrafts({ root, handle });

  /** Already aborted: what a project with no reply running is handed. */
  const nothingRunning = new AbortController();
  nothingRunning.abort();
  // Each project's running Claude Code (`chatSessions.ts`).
  const sessions = new Map<string, IChatSession>();
  const pictures = createChatPictures({
    root,
    pageOf,
    fromWindow,
    projectAt: (folder) => agentProject(folder),
    signalOf: (projectId) =>
      sessions.get(projectId)?.controller?.signal ?? nothingRunning.signal,
    door,
    version,
    ...(mustAsk ? { stillOutside: mustAsk } : {}),
    ...(logger ? { logger } : {}),
  });

  const isBusy = (projectId: string) =>
    turns.isWorking(projectId, sessions.get(projectId));

  const busyChanged = createChatBusy(onBusy);

  /** One entry changed: the window upserts it by id. */
  const tell = (projectId: string, entry: TStudioChatEntry) => {
    const busy = isBusy(projectId);
    busyChanged(projectId, busy);
    pageOf()?.send('studio-chat-entry', { projectId, entry, busy });
    if (entry.kind === 'claude' && entry.state !== 'working') {
      onReplyEnded?.(projectId);
    }
  };

  const usage = createChatUsage({
    contextOf: (projectId) => transcriptOf(projectId).context,
    setContext: (projectId, context) => {
      transcriptOf(projectId).context = context;
    },
    send: (channel, payload) => pageOf()?.send(channel, payload),
  });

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
    removeAnimatorChats(
      root,
      (folderName) =>
        transcripts.read(decodeURIComponent(folderName)).sessionId,
    );
  } catch (error) {
    logger?.warn(
      `The Studio's old animator chats were not all removed: ${String(error)}`,
    );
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
    ...(mustAsk ? { mustAsk } : {}),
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
    noteUsage: (projectId, use) => usage.note(projectId, use),
    answered: () => planUsage.answered(),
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

  const { sceneChat } = createChatTargets(agentProject);

  /**
   * Which view the member's stage shows, written to Claude after their words
   * and never shown as theirs (`stageViewLine`): "look at this" then names a
   * view without the AI having to ask (Ivan, 2026-11-12).
   */
  const stageView = () =>
    door.shapeNow ? [{ words: stageViewLine(door.shapeNow()) }] : [];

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
    turns.show(projectId, messages);
    const session = await sessionFor(projectId, folder, latest);
    if (session) {
      turns.begin(projectId, session, [...messages, ...stageView()]);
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
    if (transcriptOf(chat.key).entries.length === 0) {
      return;
    }
    const session = await sessionFor(chat.key, chat.folder, picks);
    if (session) {
      turns.begin(chat.key, session, [{ words: '/compact' }]);
    }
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
    const session = await sessionFor(chat.key, chat.folder, picks);
    const translation = readNoteTranslation(raw);
    return session
      ? turns.askForNote(chat.key, session, translation, readNoteFirst(raw))
      : false;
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
    const transcript = transcriptOf(chat.key);
    const again = retryOf(transcript.entries);
    if (!again) {
      return;
    }
    chatSessions.end(chat.key);
    const session = await sessionFor(chat.key, chat.folder, picks);
    if (!session) {
      return;
    }
    const at = transcript.entries.findIndex(({ id }) => id === again.replyId);
    if (at !== -1) {
      transcript.entries.splice(at, 1);
    }
    turns.begin(
      chat.key,
      session,
      [...again.messages, ...stageView()],
      again.replyId,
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
  const activeChat = () => chatOf(sceneChat());

  /**
   * Another chat takes the open one's place: its Claude Code ended, so the
   * next message starts on the chat now open, and the copy in memory
   * dropped, so it is read from disk again.
   */
  const letGo = (projectId: string) => {
    chatSessions.end(projectId);
    unload(projectId);
    pictures.asks.forget(projectId);
    pictures.close(projectId).catch(() => undefined);
    queue.clear(projectId);
  };

  const past = createPastChats({
    root,
    transcripts,
    agentProject,
    fromWindow,
    isBusy,
    letGo,
    activeChat,
    ...(logger ? { logger } : {}),
  });

  registerChatHandlers({
    handle,
    models: claudeModels.list,
    signedIn: () => {
      claudeModels.refresh();
      accountSwitch.check();
    },
    agentProject,
    isBusy,
    activeChat,
    setPicks: (raw) => setPicks(sceneChat(), raw),
    send: (raw) => send(sceneChat(), raw),
    compact: (raw) => compact(sceneChat(), raw),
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
    dispose: () => {
      chatWindow.dispose();
      accountSwitch.dispose();
      usageRead.dispose();
      pictures.dispose().catch(() => undefined);
      past.dispose();
      chatSessions.dispose();
    },
  };
};
