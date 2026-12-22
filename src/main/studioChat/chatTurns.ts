/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { randomUUID } from 'crypto';
import type {
  TStudioChatEntry,
  TStudioChatFailure,
  TStudioChatRestart,
} from '../../common/studioChat';
import type { IChatAsked, IChatSession } from './chatLaunch';
import { userLine, type IChatMessage } from './chatMessage';
import { chatPictureFromBytes, chatPictureFromDataUrl } from './chatPicture';
import type { TChatQueue } from './chatQueue';
import { stopFields, type IChatStop } from './chatStop';
import type { TChatStreamEvent } from './chatStream';
import { keepReplyVersion, nextReplyVersion } from './chatVersions';
import {
  clearOldNote,
  noteDue,
  noteAskWords,
  noteMarkOf,
  type INoteTranslation,
} from './noteDue';
import { createReplyPictures, type TFetchMade } from './chatPicturesFlow';
import withEvent from './replyEvents';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;
type TWords = Pick<IChatMessage, 'words' | 'picture'>;

interface IChatTurnsDeps {
  queue: TChatQueue;
  /** The entry put in the project's chat, and the window told. */
  upsert(projectId: string, entry: TStudioChatEntry): void;
  /** The window told of an entry that is not in the chat's file yet. */
  tell(projectId: string, entry: TStudioChatEntry): void;
  save(projectId: string): void;
  /** The chat saved with the reply being written in it, as far as it got. */
  saveWith(projectId: string, reply: TReply): void;
  versionsOf(projectId: string): string;
  /** The chat's entries, for the number its next kept version shows. */
  entriesOf(projectId: string): readonly TStudioChatEntry[];
  /** A card waiting on the member, or a picture being made, ends. */
  dropAsks(projectId: string): void;
  /**
   * Whether the scene in this folder has a version in the gallery; without
   * it no turn is followed by a request for the update note.
   */
  isPublished?: (folder: string) => boolean;
  /**
   * When a scene's version in the gallery went out, as the gallery last
   * said: an update note written before it is that version's, taken out
   * before a turn can fold into it (`clearOldNote`).
   */
  galleryAt?: (sceneId: string) => number | undefined;
  /** A finished Higgsfield picture brought in (`chatPicturesFlow.ts`). */
  fetchMade?: TFetchMade;
  /**
   * The chat taken to write in, for a turn Claude Code began by itself; false
   * while FluidWallpapers is answering in it.
   */
  take?: (projectId: string, folder: string, session: IChatSession) => boolean;
  /**
   * Whether the conversation the chat had is gone and no reply has said so
   * yet; the reply that asks says it.
   */
  tookLost?: (projectId: string) => boolean;
}

/** One of Claude Code's own control requests, as a line of its input. */
const controlLine = (request: Record<string, unknown>) =>
  `${JSON.stringify({ type: 'control_request', request_id: randomUUID(), request })}\n`;

/**
 * A project's replies on its running Claude Code: how one begins, how a
 * message queued while it is written joins it, how it is stopped, sent past
 * and taken back, and how it ends.
 *
 * Every line written to Claude Code carries a uuid, which Claude Code echoes
 * when it reads the line (`--replay-user-messages`, measured 2026-10-18 on
 * 2.1.296): a queued line is matched by it, never by counting. Counting was
 * the first version, and it hung the chat: Claude Code reads several lines
 * waiting at a turn's start as ONE message under the first one's uuid
 * ("no dude WTF", "that suckjs" and "WTF" in one turn), so two of three
 * expected reads never came, the chat stayed busy with no reply running, and
 * Stop, which stopped only a reply, did nothing.
 */
const createChatTurns = ({
  queue,
  upsert,
  tell,
  save,
  saveWith,
  versionsOf,
  entriesOf,
  dropAsks,
  isPublished = () => false,
  galleryAt = () => undefined,
  fetchMade,
  take = () => true,
  tookLost = () => false,
}: IChatTurnsDeps) => {
  const write = (session: IChatSession, line: string) => {
    session.process.write(line);
  };
  const pictures = createReplyPictures({
    fetchMade,
    entriesOf,
    upsert,
    tell,
    save,
    saveWith,
  });

  /** A new reply, working, shown before Claude has said a word. */
  const open = (
    projectId: string,
    session: IChatSession,
    id?: string,
    said?: TStudioChatRestart,
  ) => {
    const isNew = tookLost(projectId);
    const restarted = said ?? (isNew ? 'new-conversation' : undefined);
    session.replyFrom = session.process.position();
    session.reply = {
      kind: 'claude',
      id: id ?? randomUUID(),
      text: '',
      steps: [],
      state: 'working',
      ...(restarted ? { restarted } : {}),
    };
    session.controller = new AbortController();
    tell(projectId, session.reply);
    saveWith(projectId, { ...session.reply });
  };

  /**
   * The scene as this turn finds it, kept until its note is settled. Taken
   * once: turns that end with more waiting, or stopped, are judged together
   * at the next good end. Only for a scene in the gallery, which has a
   * version to be new against: a first version's line is asked for by the
   * publish dialog.
   */
  const markNote = (session: IChatSession) => {
    if (!session.noteMark && isPublished(session.folder)) {
      clearOldNote(session.folder, galleryAt);
      session.noteMark = noteMarkOf(session.folder);
    }
  };

  /**
   * A turn nobody asked for: a command Claude left running ended, and Claude
   * Code took it up by itself. A reply of its own from its first word or
   * step. With none open its words went nowhere, the chat looked free, and
   * what the member wrote meanwhile was ended by that turn's end, its real
   * answer dropped.
   */
  const openUnasked = (
    projectId: string,
    session: IChatSession,
    event: TChatStreamEvent,
  ) => {
    if (
      (event.type === 'text' || event.type === 'step') &&
      !session.retiring &&
      take(projectId, session.folder, session)
    ) {
      markNote(session);
      open(projectId, session);
    }
  };

  /**
   * The reply being written closed as it stands, with the version it left;
   * nothing running is left running in it.
   */
  const close = (
    projectId: string,
    session: IChatSession,
    state: 'done' | 'stopped' | 'failed',
    stop?: IChatStop,
  ) => {
    const { reply } = session;
    if (!reply) {
      return;
    }
    session.reply = undefined;
    session.replyFrom = undefined;
    pictures.forget(reply);
    session.controller?.abort();
    session.controller = undefined;
    dropAsks(projectId);
    const version = keepReplyVersion(
      reply,
      session.folder,
      versionsOf(projectId),
      nextReplyVersion(entriesOf(projectId)),
    );
    upsert(projectId, {
      ...reply,
      state,
      steps: reply.steps.map((step) =>
        step.state === 'running' ? { ...step, state: 'failed' } : step,
      ),
      ...(stop && state === 'failed' ? stopFields(stop) : {}),
      ...(version === undefined ? {} : { version }),
    });
    save(projectId);
  };

  /**
   * Everything waiting, handed to Claude Code as one message, to read at its
   * next step. The line's uuid, or nothing when nothing waited.
   */
  const hand = (projectId: string, session: IChatSession) => {
    // On the account the member left: what waits goes to the Claude Code
    // that follows this one, on the account signed in now.
    if (session.retiring) {
      return undefined;
    }
    const line = randomUUID();
    const messages = queue.send(projectId, line);
    if (messages.length === 0) {
      return undefined;
    }
    write(session, userLine(line, ...messages));
    return line;
  };

  /** A reply begins on what is asked: shown working, then written. */
  const ask = (
    projectId: string,
    session: IChatSession,
    asked: IChatAsked,
    /** The failed reply this one takes the place of, by its id. */
    replacing?: string,
    restarted?: 'sent-again' | 'new-conversation',
  ) => {
    if (asked.forNote) {
      clearOldNote(session.folder, galleryAt);
      session.askingNote = true;
    } else {
      markNote(session);
    }
    open(projectId, session, replacing, restarted);
    session.asked = asked;
    write(session, userLine(randomUUID(), ...asked.messages));
  };

  /**
   * FluidEQ asks for the update note, or for the line the member set to be
   * written in every language: a reply of its own, nothing shown as the
   * member's.
   */
  const askNote = (
    projectId: string,
    session: IChatSession,
    translation?: INoteTranslation,
    first = false,
    categories = false,
  ) => {
    ask(projectId, session, {
      messages: [{ words: noteAskWords(translation, first, categories) }],
      forNote: true,
    });
  };

  /**
   * A turn ended well with nothing waiting after it: the scene's note is
   * settled now. Asked for when the turn changed a scene in the gallery and
   * left its note as it was (`noteDue.ts`); never after FluidEQ's own ask,
   * which would ask for ever if the AI did not write it.
   */
  const settleNote = (projectId: string, session: IChatSession) => {
    const mark = session.noteMark;
    const asked = session.askingNote;
    session.noteMark = undefined;
    session.askingNote = false;
    if (asked || !mark) {
      return;
    }
    if (noteDue(mark, noteMarkOf(session.folder))) {
      askNote(projectId, session);
    }
  };

  /** Lines handed over and not read yet taken back from Claude Code: they wait again. */
  const withdraw = (projectId: string, session: IChatSession) => {
    queue.lines(projectId).forEach((line) =>
      write(
        session,
        controlLine({
          subtype: 'cancel_async_message',
          message_uuid: line,
        }),
      ),
    );
    queue.unsend(projectId);
  };

  /** Claude Code read a line: when it was queued, it joins the chat there. */
  const read = (
    projectId: string,
    session: IChatSession,
    event: Extract<TChatStreamEvent, { type: 'read' }>,
  ) => {
    if (!queue.read(projectId, event.uuid, event.texts)) {
      return;
    }
    // The member's words land where Claude read them, as one message, in
    // the words Claude Code says it read; the reply so far ends there, and
    // what Claude does next is a reply of its own under them.
    close(projectId, session, 'done');
    const shown = event.picture
      ? chatPictureFromDataUrl(event.picture)
      : undefined;
    upsert(projectId, {
      kind: 'me',
      id: randomUUID(),
      text: event.texts.join('\n\n'),
      ...(shown ? { picture: shown } : {}),
    });
    open(projectId, session);
  };

  return {
    /** A reply begins on the member's words. */
    begin: (
      projectId: string,
      session: IChatSession,
      messages: readonly TWords[],
      replacing?: string,
      /** Sent again by main itself, its reply's Claude Code gone in a restart. */
      restarted?: 'sent-again' | 'new-conversation',
    ) => ask(projectId, session, { messages }, replacing, restarted),

    /** A reply asked again as it was, on a conversation just begun. */
    askAgain: (
      projectId: string,
      session: IChatSession,
      asked: IChatAsked,
      replacing: string,
    ) => ask(projectId, session, asked, replacing, 'new-conversation'),

    /**
     * A reply a FluidEQ before this one left running, open again under its
     * own id and empty, for what Claude Code said from where it began to be
     * read into it again (`chatAdopt.ts`). Nothing is written: Claude Code
     * has its turn already. It says so: went on, or - a reply that was
     * itself sent again after an earlier restart - still that one.
     */
    resume: (
      projectId: string,
      session: IChatSession,
      id: string,
      restarted: TStudioChatRestart,
    ) => open(projectId, session, id, restarted),

    /** The member's messages as one, joining the conversation as written. */
    show: (projectId: string, messages: readonly TWords[]) => {
      const picture = messages.find((message) => message.picture)?.picture;
      const shown = picture ? chatPictureFromBytes(picture) : undefined;
      upsert(projectId, {
        kind: 'me',
        id: randomUUID(),
        text: messages.map(({ words }) => words).join('\n\n'),
        ...(shown ? { picture: shown } : {}),
      });
    },

    /**
     * The publish dialog found an update with no note: the chat asked for
     * it now. False when a reply is running, whose end asks by itself.
     */
    askForNote: (
      projectId: string,
      session: IChatSession,
      translation?: INoteTranslation,
      first = false,
      categories = false,
    ) => {
      if (session.reply || queue.hasSent(projectId)) {
        return false;
      }
      askNote(projectId, session, translation, first, categories);
      return true;
    },

    /** Whether Claude is answering, or about to answer what it was handed. */
    isWorking: (projectId: string, session: IChatSession | undefined) =>
      session?.reply !== undefined || queue.hasSent(projectId),

    /** Whether a picture its replies made is still being brought in. */
    isBringing: pictures.isBringing,

    /** A message sent while Claude answers: it waits for Claude's next step. */
    queueMessage: (projectId: string, message: IChatMessage) =>
      queue.add(projectId, message),

    /**
     * A queued message taken back: from the queue, and from Claude Code when
     * it had been handed over, which cancels its whole line - the line's
     * other messages wait again and go with the next.
     */
    unqueue: (
      projectId: string,
      session: IChatSession | undefined,
      id: string,
    ) => {
      const line = queue.remove(projectId, id);
      if (line !== undefined && session) {
        write(
          session,
          controlLine({ subtype: 'cancel_async_message', message_uuid: line }),
        );
      }
    },

    /**
     * Send now (Ivan, 2026-10-18: "I also need the send now that will send
     * it now"): what waits is handed over at once, and Claude Code's own
     * send-now ends the step Claude is on so the message is read next.
     * Whether there was a reply to cut short; without one the caller sends
     * what waits as a message of its own.
     */
    sendNow: (projectId: string, session: IChatSession) => {
      if (!session.reply) {
        return false;
      }
      // On the account the member left, nothing more is handed to it: the
      // step it is on ends, and so does the reply, so that what waits is
      // read next by a Claude Code on the account signed in now.
      if (session.retiring) {
        if (queue.list(projectId).length > 0) {
          session.sendingNow = true;
          write(session, controlLine({ subtype: 'interrupt' }));
        }
        return true;
      }
      const handed = queue.lines(projectId);
      const line = hand(projectId, session) ?? handed[handed.length - 1];
      if (line === undefined) {
        return true;
      }
      session.sendingNow = true;
      write(
        session,
        controlLine({
          subtype: 'interrupt',
          send_now: true,
          message_uuid: line,
        }),
      );
      return true;
    },

    /**
     * One event of Claude Code's stream, into the reply it belongs to. At a
     * reply's end, how it ended.
     */
    onEvent: (
      projectId: string,
      session: IChatSession,
      // A permission question is the member's to answer (`chatPermission.ts`).
      event: Exclude<
        TChatStreamEvent,
        { type: 'session' } | { type: 'permission' }
      >,
    ): 'done' | 'stopped' | 'failed' | undefined => {
      if (event.type === 'read') {
        read(projectId, session, event);
        return undefined;
      }
      // The session's to act on (`chatSessions.ts`): no turn ever began.
      if (event.type === 'gone') {
        return undefined;
      }
      if (!session.reply) {
        openUnasked(projectId, session, event);
      }
      const { reply } = session;
      if (!reply) {
        return undefined;
      }
      if (event.type === 'end') {
        let state: 'done' | 'stopped' | 'failed' = 'done';
        if (session.stopping) {
          state = 'stopped';
        } else if (event.failure && !session.sendingNow) {
          state = 'failed';
        }
        session.stopping = false;
        session.sendingNow = false;
        close(
          projectId,
          session,
          state,
          event.failure ? { ...event, failure: event.failure } : undefined,
        );
        // On the account the member left, it takes nothing more: lines it
        // was handed before the switch and has not read wait again, for the
        // Claude Code that follows, and the note is judged at that one's
        // next good end, against the scene as this turn found it.
        if (session.retiring) {
          withdraw(projectId, session);
          return state;
        }
        // Stopped or done, what waits goes on, read as Claude's next turn
        // (2026-10-16: "stop but read any pending message and continue with
        // those until user stop them"). A failure keeps it waiting: the
        // plan's limit or a sign-in would refuse it the same way.
        if (state !== 'failed') {
          const handed = hand(projectId, session);
          if (state === 'done' && handed === undefined) {
            settleNote(projectId, session);
          }
        }
        return state;
      }
      session.reply = withEvent(reply, pictures.hashed(event));
      if (event.type === 'step') {
        pictures.began(event.step, session.folder);
      } else if (event.type === 'step-end') {
        pictures.ended(projectId, session, event);
      }
      if (event.type !== 'text') {
        saveWith(projectId, { ...session.reply });
      }
      tell(projectId, { ...session.reply });
      // A step began: what waits goes now, as one, read when it returns.
      if (event.type === 'step') {
        hand(projectId, session);
      }
      return undefined;
    },

    /**
     * Stop. With a reply running, Claude Code ends the turn and keeps going,
     * so what waits is read next; pressed again before it has, the process
     * ends. With none running but lines handed over (Claude about to start
     * on them), they are withdrawn and wait again: Stop always does
     * something, and never leaves the chat busy with nothing to stop.
     */
    stop: (projectId: string, session: IChatSession) => {
      if (!session.reply) {
        withdraw(projectId, session);
        return;
      }
      if (session.stopping) {
        session.process.end();
        return;
      }
      session.stopping = true;
      // A picture being made or brought in, or a card waiting on the member,
      // ends with it.
      session.controller?.abort();
      pictures.end(session);
      dropAsks(projectId);
      write(session, controlLine({ subtype: 'interrupt' }));
    },

    /**
     * The process ended: the reply it was writing closed (stopped, when the
     * chat ended it), and what it was handed and never read waits again.
     */
    ended: (
      projectId: string,
      session: IChatSession,
      failure: TStudioChatFailure,
    ) => {
      queue.unsend(projectId);
      pictures.end(session);
      const stopped = session.stopping;
      session.stopping = false;
      session.sendingNow = false;
      session.askingNote = false;
      close(
        projectId,
        session,
        stopped ? 'stopped' : 'failed',
        stopped ? undefined : { failure },
      );
    },
  };
};

export type TChatTurns = ReturnType<typeof createChatTurns>;

export default createChatTurns;
