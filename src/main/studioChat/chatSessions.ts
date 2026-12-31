/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  TStudioChatEffort,
  TStudioChatEntry,
  TStudioChatFailure,
  TStudioChatModel,
  TStudioChatRestart,
} from '../../common/studioChat';
import {
  doorAt,
  keepSession,
  takeKeptSessions,
  takenUpEvents,
  writeKeptSessions,
  type IKeptSession,
} from './chatAdopt';
import {
  BRIEF_FILE,
  briefKey,
  claudeCodeCommand,
  claudeCodeEvents,
  type IChatAsked,
  type IChatSession,
} from './chatLaunch';
import type { IChatMessage } from './chatMessage';
import { startedCareful, startKey } from './chatForeign';
import { answerPermission } from './chatPermission';
import type { TChatPictures } from './chatPictures';
import type { IChatAdoption, IChatLauncher, IChatProcess } from './chatProcess';
import type { TChatQueue } from './chatQueue';
import createChatRetire from './chatRetire';
import { takeChatQueues, writeChatQueues } from './chatQueueFile';
import type { TChatTurns } from './chatTurns';
import type { IChatTranscript } from './chatTranscript';
import type { TChatUsage } from './chatUsage';
import { findClaudeCode, systemEnv } from './claudeCode';

interface IChatSessionsDeps {
  root: string;
  /**
   * The chat's own folder for a project, where its brief and its door's
   * address are written for its Claude Code; under `root` by the project's
   * id when left out. A sound chat's key holds a record's whole id, longer
   * than a folder's name may be: its folder goes by the chat's folder name.
   */
  ownDirOf?: (projectId: string) => string;
  /**
   * A reply was cut off by a restart: its Claude Code ended meanwhile, in
   * the middle of it. Or it never began, the conversation being gone from
   * Claude Code. The member's message goes again, once, on the picks its
   * Claude Code was started with (`studioChat.ts`).
   */
  resend?: (
    projectId: string,
    folder: string,
    replyId: string,
    picks: Pick<IChatMessage, 'brief' | 'model' | 'effort'>,
    why: 'sent-again' | 'new-conversation',
    /** What that reply was asked with, where it is known. */
    asked?: IChatAsked,
  ) => void;
  /** Claude Code no longer has a chat's conversation: the next is a new one. */
  onLost?: (projectId: string) => void;
  /**
   * A reply left running by the app before this one goes on here: its chat
   * is this app's to write again (`studioShare/sharedChats.ts`).
   */
  onResumed?: (projectId: string, folder: string) => void;
  /** Each project's running Claude Code, kept here and read by the chat. */
  sessions: Map<string, IChatSession>;
  launcher: IChatLauncher;
  transcriptOf(projectId: string): IChatTranscript;
  save(projectId: string): void;
  upsert(projectId: string, entry: TStudioChatEntry): void;
  turns: TChatTurns;
  queue: TChatQueue;
  pictures: TChatPictures;
  noteUsage(projectId: string, use: TChatUsage): void;
  /**
   * An answer finished, and spent some of the plan: the plan's usage is read
   * again (`planUsage.ts`), never asked of this chat's own Claude Code, which
   * keeps the sign-in it started with.
   */
  answered?(projectId: string): void;
  /** A project's Claude Code ended: what it was asked goes unanswered. */
  gone?(projectId: string): void;
  /**
   * FluidEQ's agent skills as it ships them (`studioSkills.ts`): the plugin
   * folder Claude Code loads, and a hash of what they say.
   */
  skills?: () => { dir: string; digest: string } | undefined;
  /**
   * Whether Claude Code offers `model` to this account (`claudeModels.ts`):
   * a line it does not is started as `default`, as the picker says.
   */
  offered?: (model: TStudioChatModel) => boolean;
  /** Claude Code refused `model` for this account (`claudeModels.ts`). */
  refuse?: (model: TStudioChatModel) => void;
  /**
   * Whether a project's chat must ask before every command: a folder
   * FluidEQ did not make, until the member trusts it (`projectOrigin.ts`).
   */
  mustAsk?: (projectId: string) => boolean;
  /**
   * A Claude Code was started or taken up: from now on a switch of Claude
   * account has a chat to reach (`accountSwitch.ts`).
   */
  following?: () => void;
  /**
   * A chat left on the account the member switched from ended at its reply's
   * end, and the reply ended well: what waits for it goes on, on a Claude
   * Code started on the account signed in now.
   */
  retired?: (projectId: string, folder: string) => void;
  /**
   * A chat that is not a scene's, by its key: what its Claude Code is
   * started with in place of the member's whole one, and where its own
   * tools are (`soundChat/soundChat.ts`). Nothing for a scene's chat.
   */
  closedOf?: (projectId: string) =>
    | {
        closed: { tools: string; allowed: readonly string[] };
        /**
         * What Claude Code is not to have, turned into a note on its way
         * there and back again on its way here (`soundSongNotes.ts`): the
         * chat itself never meets a note.
         */
        notes: { hide(text: string): string; show(text: string): string };
        address(at?: {
          port: number;
          key: string;
        }): Promise<{ url: string; key: string }>;
      }
    | undefined;
  logger?: { info(message: string): void; warn(message: string): void };
}

/**
 * Each project's running Claude Code: started on the picks given, followed
 * line by line into the chat, and - in development, where a change to
 * FluidEQ's own code restarts it - left running across the restart and
 * taken up again by the FluidEQ that follows (`chatRelayClient.ts`).
 */
const createChatSessions = ({
  root,
  ownDirOf = (projectId) => path.join(root, encodeURIComponent(projectId)),
  resend,
  onLost,
  onResumed,
  sessions,
  launcher,
  transcriptOf,
  save,
  upsert,
  turns,
  queue,
  pictures,
  noteUsage,
  answered,
  gone,
  skills,
  offered,
  refuse,
  mustAsk,
  closedOf,
  following,
  retired,
  logger,
}: IChatSessionsDeps) => {
  /**
   * What a Claude Code process was started on, as one key: the brief this
   * FluidEQ wrote and the skills it ships. Either differing - FluidEQ
   * updated, or changed in development - starts the chat again on the same
   * conversation at its next message, which pays one cache rebuild; a
   * release that changes neither costs nothing, as the key is their text,
   * never the app's version.
   */
  const startedOn = (brief: string, digest = skills?.()?.digest ?? '') =>
    briefKey(`${brief}\u0000${digest}`);
  /**
   * Which change of the member's servers each Claude Code started after
   * (`pictures.serversChanged`): it reads its servers once, at its start, so
   * one started before Higgsfield was set up never has its tools. One taken
   * up across a restart counts as current.
   */
  const serversAt = new WeakMap<IChatSession, number>();
  const retiring = createChatRetire({
    sessions,
    turns,
    ...(logger ? { logger } : {}),
  });
  const keptFile = path.join(root, 'relay-sessions.json');
  const queueFile = path.join(root, 'queued.json');
  // What the member queued before FluidEQ last closed waits again now.
  takeChatQueues(queueFile).forEach((entries, projectId) =>
    queue.restore(projectId, entries),
  );

  /**
   * The chats whose conversation Claude Code no longer had, until a reply
   * says so. Not always the reply it was found on: the ring that shows what
   * fills a conversation finds it too, and that is nobody's reply.
   */
  const lost = new Set<string>();

  /** The processes let go of that have not ended yet. */
  const leaving = new Set<IChatProcess>();
  /** Who waits for a process to have ended. */
  const onGone = new Map<IChatProcess, () => void>();

  /** Already aborted: what a project with no reply running is handed. */
  const nothingRunning = new AbortController();
  nothingRunning.abort();

  /** A chat's process, written to in what its Claude Code may have. */
  const guarded = (projectId: string, process: IChatProcess): IChatProcess => {
    const notes = closedOf?.(projectId)?.notes;
    return notes
      ? { ...process, write: (text) => process.write(notes.hide(text)) }
      : process;
  };

  /** What a project's Claude Code says, into its chat. */
  const follow = (projectId: string, sessionOf: () => IChatSession) => {
    const notes = closedOf?.(projectId)?.notes;
    const events = claudeCodeEvents(
      (event) => {
        const session = sessionOf();
        if (event.type === 'gone') {
          // Let go of here, or every message after it asked for the same
          // conversation and none was ever answered. What it was asked goes
          // again once its Claude Code, which has nothing to do, is gone.
          const transcript = transcriptOf(projectId);
          transcript.sessionId = undefined;
          transcript.context = undefined;
          save(projectId);
          lost.add(projectId);
          onLost?.(projectId);
          session.conversationGone = session.reply?.id;
          if (!session.reply && sessions.get(projectId) === session) {
            // Asked only what fills it. A message written now is for the
            // next Claude Code, never for the one on its way out.
            sessions.delete(projectId);
          }
          session.process.end();
          return;
        }
        if (event.type === 'session') {
          const transcript = transcriptOf(projectId);
          if (transcript.sessionId !== event.sessionId) {
            transcript.sessionId = event.sessionId;
            save(projectId);
          }
          return;
        }
        if (event.type === 'permission') {
          answerPermission(
            pictures.asks,
            projectId,
            session.process,
            event,
            session.controller?.signal ?? nothingRunning.signal,
            // Careful while the process was started so AND the scene is
            // still from outside: trusted mid-reply, its next question is
            // the member's own card (Ivan, 2026-11-23).
            startedCareful(session.brief) && (mustAsk?.(projectId) ?? true)
              ? session.folder
              : undefined,
            // A closed chat reads none of the member's settings, so an
            // "Always allow" is this chat's alone and writes no rule there.
            closedOf?.(projectId) === undefined,
            session.folder,
          ).catch(() => undefined);
          return;
        }
        const ended = turns.onEvent(projectId, session, event);
        if (event.type !== 'end') {
          return;
        }
        // Each answer spent some of the plan: the card reads it again. It
        // also grew the conversation: what fills it is asked again.
        answered?.(projectId);
        // The model it was started on was refused: the picker marks it, and
        // the next message starts on Default. A model not offered when it
        // started was started as `default` already, and is not the one
        // refused.
        const refused =
          event.failure === 'model' &&
          session.model !== 'default' &&
          (offered?.(session.model) ?? true);
        if (refused) {
          refuse?.(session.model);
        }
        if (session.retiring) {
          // On the account the member switched from (`chatRetire.ts`).
          retiring.retire(projectId, session, ended !== 'failed');
        } else if (event.failure === 'signed-out' || refused) {
          // A Claude Code that answered "signed out" holds the sign-in it
          // started with, and a sign-in renewed since does not reach it: it
          // ends, and the next message starts one that reads the sign-in
          // afresh (the head said "Max plan" over a reply saying signed
          // out). One refused its model ends for the next to start on
          // Default.
          session.process.end();
        }
        // A stop the chat has no notice for: what Claude Code named, kept
        // for the bug report that will give it one.
        if (event.report) {
          logger?.warn(
            `A Studio reply ended on something the chat has no notice for: ${event.report}`,
          );
        }
      },
      (use) => {
        // What fills the window is said of the conversation it was asked
        // in: one let go of since says nothing of the one open now.
        if (use.type !== 'filling' || sessions.get(projectId) === sessionOf()) {
          noteUsage(projectId, use);
        }
      },
      (failure, errors) => {
        const session = sessionOf();
        const wasIdle = leaving.delete(session.process);
        onGone.get(session.process)?.();
        onGone.delete(session.process);
        if (wasIdle && sessions.has(projectId)) {
          // Let go of with nothing under way, and a moment in going: the chat
          // is another Claude Code's by now, and what is put back here as
          // unread is what that one holds, which would be sent twice.
          return;
        }
        gone?.(projectId);
        if (sessions.get(projectId) === session) {
          sessions.delete(projectId);
        }
        if (session.reply && !session.stopping && !session.conversationGone) {
          logger?.warn(
            `Claude Code ended in the middle of a Studio reply: ${errors.trim().slice(-400)}`,
          );
        }
        const unanswered = session.stopping
          ? undefined
          : session.conversationGone;
        if (unanswered !== undefined) {
          session.stopping = true;
        }
        turns.ended(projectId, session, failure);
        if (unanswered !== undefined) {
          logger?.info(
            `The Studio chat for ${projectId} had no conversation left in Claude Code: a new one begins.`,
          );
          sendAgain(
            projectId,
            session,
            unanswered,
            'new-conversation',
            session.asked,
          );
        }
        if (retiring.goesOn(session)) {
          retired?.(projectId, session.folder);
        }
      },
      (servers) => pictures.noteServers(servers),
    );
    return notes
      ? { ...events, line: (line: string) => events.line(notes.show(line)) }
      : events;
  };

  const start = (
    projectId: string,
    folder: string,
    executable: string,
    brief: string,
    tools: { url: string; key: string } | undefined,
    model: TStudioChatModel,
    effort: TStudioChatEffort,
    careful: boolean,
  ): IChatSession => {
    const own = closedOf?.(projectId);
    const shipped = own ? undefined : skills?.();
    const command = claudeCodeCommand({
      ...(own ? { closed: own.closed } : {}),
      own: ownDirOf(projectId),
      folder,
      executable,
      brief,
      tools,
      model: offered && !offered(model) ? 'default' : model,
      effort,
      sessionId: transcriptOf(projectId).sessionId,
      ...(shipped ? { skills: shipped.dir } : {}),
      careful,
    });
    // Followed before it starts, so a switch that lands while it reads its
    // sign-in is heard.
    following?.();
    const noteMark = retiring.takeMark(projectId);
    // Its events reach the session only once it exists: a process reports
    // nothing from inside its own start.
    const session: IChatSession = {
      process: guarded(
        projectId,
        launcher.start(
          projectId,
          command,
          follow(projectId, () => session),
        ),
      ),
      folder,
      ...(tools ? { door: tools } : {}),
      model,
      effort,
      brief: startKey(startedOn(brief, shipped?.digest ?? ''), careful),
      stopping: false,
      sendingNow: false,
      ...(noteMark ? { noteMark } : {}),
    };
    sessions.set(projectId, session);
    serversAt.set(session, pictures.serversChanged());
    return session;
  };

  /** Each project's Claude Code being opened now, settled once it is. */
  const opening = new Map<string, Promise<unknown>>();

  const failNow = (projectId: string, failure: TStudioChatFailure) => {
    upsert(projectId, {
      kind: 'claude',
      id: randomUUID(),
      text: '',
      steps: [],
      state: 'failed',
      failure,
    });
    save(projectId);
  };

  /**
   * A reply cut off by a restart, or one whose conversation Claude Code no
   * longer has, sent again on the brief its Claude Code was started with -
   * the file it read it from, which the window wrote -
   * and the model and effort it was kept with.
   */
  function sendAgain(
    projectId: string,
    one: Pick<IKeptSession, 'folder' | 'model' | 'effort'>,
    replyId: string,
    why: 'sent-again' | 'new-conversation',
    asked?: IChatAsked,
  ) {
    let brief: string;
    try {
      brief = fs.readFileSync(
        path.join(ownDirOf(projectId), BRIEF_FILE),
        'utf8',
      );
    } catch (error) {
      logger?.warn(
        `A Studio reply was not sent again, its brief unread: ${String(error)}`,
      );
      return;
    }
    resend?.(
      projectId,
      one.folder,
      replyId,
      { brief, model: one.model, effort: one.effort },
      why,
      asked,
    );
  }

  /**
   * A chat a FluidEQ before this one left running: its door opened again
   * where its Claude Code reaches it, its queue put back, the reply it was
   * writing opened again under its own id, and what it said meanwhile read
   * in. One that nothing was kept for (that FluidEQ crashed rather than
   * restarted) is ended: its reply reads as stopped, as after any crash.
   */
  const kept = takeKeptSessions(keptFile);
  const adopt = ({ child, process, attach }: IChatAdoption) => {
    const one = kept.get(child.id);
    kept.delete(child.id);
    if (!one) {
      process.end();
      return;
    }
    const { projectId, folder } = one;
    const transcript = transcriptOf(projectId);
    // A reply that was itself sent again after an earlier restart stays
    // the one sent again: it is never sent a second time (`resendOf`).
    let restarted: TStudioChatRestart = 'went-on';
    if (one.reply) {
      // It reads back from disk as stopped, at the last step it reached.
      const { id } = one.reply;
      const before = transcript.entries.find((entry) => entry.id === id);
      if (
        before?.kind === 'claude' &&
        (before.restarted === 'sent-again' ||
          before.restarted === 'new-conversation')
      ) {
        restarted = before.restarted;
      }
      transcript.entries = transcript.entries.filter(
        (entry) => entry.id !== id,
      );
    }
    const session: IChatSession = {
      process: guarded(projectId, process),
      folder,
      ...(one.door ? { door: one.door } : {}),
      model: one.model,
      effort: one.effort,
      // A chat kept by a FluidEQ before briefs were kept has none, which no
      // brief matches: its next message starts it again on the current one.
      brief: one.brief ?? '',
      stopping: one.stopping,
      sendingNow: one.sendingNow,
      ...(one.retiring ? { retiring: true } : {}),
    };
    following?.();
    sessions.set(projectId, session);
    const at = one.door ? doorAt(one.door) : undefined;
    if (at) {
      const own = closedOf?.(projectId);
      (own ? own.address(at) : pictures.address(projectId, folder, at)).catch(
        (error: unknown) => {
          logger?.warn(
            `The Studio chat's tools did not open again: ${String(error)}`,
          );
        },
      );
    }
    const { reply } = one;
    if (reply) {
      onResumed?.(projectId, folder);
      turns.resume(projectId, session, reply.id, restarted);
      session.replyFrom = reply.from;
    }
    const events = follow(projectId, () => session);
    // One that ended while FluidEQ was away, with the reply still open when
    // its stream ran out, died in the middle of it: what it said is read
    // in, the reply ends as failed, and the member's message goes again.
    // Only then: one that ends later, live, ends as any reply does.
    const end =
      (ending: () => void): (() => void) =>
      () => {
        const cut = session.reply?.id === reply?.id && !session.stopping;
        ending();
        if (reply && cut) {
          sendAgain(projectId, one, reply.id, 'sent-again');
        }
      };
    attach(
      takenUpEvents(
        child.ended && reply
          ? {
              ...events,
              closed: end(events.closed),
              failed: end(events.failed),
            }
          : events,
        process.position,
        one,
      ),
    );
    logger?.info(`The Studio chat for ${projectId} went on across a restart.`);
  };
  // Once every chat a host still held is taken up, what is left was not.
  const afterTakeUp = () => {
    // A chat kept with a reply that nothing took up - its Claude Code gone
    // with the helper that held it - had that reply cut off: the member's
    // message goes again. Stop pressed before the restart: it was ending.
    kept.forEach((one) => {
      if (one.reply && !one.stopping) {
        sendAgain(one.projectId, one, one.reply.id, 'sent-again');
      }
    });
    kept.clear();
    // A line handed to a Claude Code nobody took up will never be read: its
    // messages wait again.
    [...queue.all().keys()].forEach((projectId) => {
      if (!sessions.has(projectId)) {
        queue.unsend(projectId);
      }
    });
  };
  const takenUp = launcher
    .takeUp(adopt)
    .catch(() => undefined)
    .then(afterTakeUp);

  /** The project's Claude Code on the picks given, as `sessionFor` hands it. */
  const openFor = async (
    projectId: string,
    folder: string,
    picks: Pick<IChatMessage, 'brief' | 'model' | 'effort'>,
  ): Promise<IChatSession | undefined> => {
    // A chat left running by the FluidEQ before is this project's process.
    await takenUp;
    const executable = findClaudeCode(systemEnv());
    if (!executable) {
      failNow(projectId, 'missing');
      return undefined;
    }
    const running = sessions.get(projectId);
    // Whether the scene is one from outside is fixed for a process too,
    // and looked at only between replies.
    const careful =
      running?.reply !== undefined
        ? startedCareful(running.brief)
        : closedOf?.(projectId) === undefined &&
          (mustAsk?.(projectId) ?? false);
    // A model, an effort and a brief are fixed for a Claude Code process:
    // a new pick, or a newer brief - FluidEQ updated, or its brief changed
    // in development (Ivan, 2026-11-08: "make sure to update the latest AI
    // system prompt on all studio scenes") - ends the one running and
    // starts another on the same conversation, which loses nothing of it.
    // So does a change to the member's servers made here, between replies.
    const startedAfter = running ? serversAt.get(running) : undefined;
    const serversCurrent =
      running?.reply !== undefined ||
      startedAfter === undefined ||
      startedAfter === pictures.serversChanged();
    // One left on the account the member switched from is never answered
    // again.
    if (
      running &&
      !running.retiring &&
      serversCurrent &&
      running.model === picks.model &&
      running.effort === picks.effort &&
      running.brief === startKey(startedOn(picks.brief), careful)
    ) {
      return running;
    }
    if (running) {
      sessions.delete(projectId);
      running.process.end();
    }
    let tools: { url: string; key: string } | undefined;
    try {
      const own = closedOf?.(projectId);
      tools = await (own ? own.address() : pictures.address(projectId, folder));
    } catch (error) {
      // Claude still answers; it cannot look, hear or make pictures.
      logger?.warn(`The Studio chat's tools did not open: ${String(error)}`);
    }
    try {
      return start(
        projectId,
        folder,
        executable,
        picks.brief,
        tools,
        picks.model,
        picks.effort,
        careful,
      );
    } catch (error) {
      // Its brief or its door's address could not be written beside the
      // chat: the member's message would sit there unanswered, and nothing
      // said why (the sound chat's folder for a YouTube song, named for the
      // whole key, was longer than Windows lets a folder's name be).
      logger?.warn(
        `The Studio chat's Claude Code for ${projectId} was not started: ${String(error)}`,
      );
      failNow(projectId, 'crashed');
      return undefined;
    }
  };

  return {
    /**
     * Settled once every chat a FluidEQ before this one left running is
     * taken up: until then a project looks idle that is not.
     */
    ready: takenUp,

    /**
     * The project's Claude Code, running on the picks given: the one running
     * when they match, else a new one on the same conversation; undefined,
     * with the chat told, when Claude Code is not installed.
     */
    sessionFor: async (
      projectId: string,
      folder: string,
      picks: Pick<IChatMessage, 'brief' | 'model' | 'effort'>,
    ): Promise<IChatSession | undefined> => {
      // One at a time: a message sent while the chat's Claude Code is being
      // opened for something else goes to that one, not to a second.
      while (opening.has(projectId)) {
        // eslint-disable-next-line no-await-in-loop -- each waits on the one before it
        await opening.get(projectId);
      }
      const opened = openFor(projectId, folder, picks);
      const settled = opened.then(
        () => undefined,
        () => undefined,
      );
      opening.set(projectId, settled);
      try {
        return await opened;
      } finally {
        opening.delete(projectId);
      }
    },

    /**
     * Whether the project's Claude Code is being opened for a message now:
     * between that and the message being written to it, it has no reply yet
     * and is not idle.
     */
    isOpening: (projectId: string) => opening.has(projectId),

    /** Whether any chat's Claude Code is being opened now. */
    anyOpening: () => opening.size > 0,

    /**
     * The member switched Claude accounts: every chat ends now, or at its
     * reply's end when it is answering (`chatRetire.ts`).
     */
    switched: retiring.switched,

    /** The project's Claude Code ended, when one runs. */
    end: (projectId: string) => {
      const session = sessions.get(projectId);
      if (!session) {
        return;
      }
      sessions.delete(projectId);
      if (session.reply || !session.process.leave) {
        session.process.end();
      } else {
        leaving.add(session.process);
        session.process.leave();
      }
    },

    /** Whether a reply is to say the conversation is a new one: once. */
    tookLost: (projectId: string) => lost.delete(projectId),

    /**
     * A project's Claude Code ended, answered once it has: it stands in the
     * project's folder, and Windows renames no folder a program stands in.
     */
    endAndWait: (projectId: string): Promise<void> => {
      const session = sessions.get(projectId);
      if (!session) {
        return Promise.resolve();
      }
      sessions.delete(projectId);
      return new Promise((resolve) => {
        onGone.set(session.process, resolve);
        session.process.end();
      });
    },

    /**
     * FluidEQ is going. Restarting for a change to its own code, every chat
     * is left running and what the next FluidEQ needs to take it up is
     * written down; really quitting, a reply cut short is kept as it stood,
     * stopped, with any version it had made, and every process ends.
     */
    dispose: () => {
      if (launcher.restarting()) {
        writeChatQueues(queueFile, queue.all());
        if (sessions.size > 0) {
          writeKeptSessions(
            keptFile,
            [...sessions].map(([projectId, session]) =>
              keepSession(projectId, session),
            ),
          );
        }
        sessions.clear();
        return;
      }
      sessions.forEach((session, projectId) => {
        session.stopping = true;
        turns.ended(projectId, session, 'crashed');
        session.process.end();
      });
      sessions.clear();
      // And those let go of that have not gone yet: nothing outlives FluidEQ.
      leaving.forEach((process) => process.end());
      launcher.close();
      // Every process ended above put back what it held unread.
      writeChatQueues(queueFile, queue.all());
    },
  };
};

export type TChatSessions = ReturnType<typeof createChatSessions>;

export default createChatSessions;
