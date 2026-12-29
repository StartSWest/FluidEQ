/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Studio chat's modules on a real folder, as main makes them at launch:
 * the transcripts, their cache, the chat as the window is shown it, and the
 * earlier chats' moving aside and back. The test mocks `electron` and hands
 * over the map its `ipcMain` keeps the handlers in.
 */

import fs from 'fs';
import type { IStudioChat, TStudioChatEntry } from '../../common/studioChat';
import createChatShown from '../../main/studioChat/chatShown';
import { createTranscripts } from '../../main/studioChat/chatTranscript';
import { createPastChats } from '../../main/studioChat/pastChats';
import createTranscriptCache from '../../main/studioChat/transcriptCache';

type TReply = Extract<TStudioChatEntry, { kind: 'claude' }>;
export type TChatHandlers = Map<
  string,
  (event: unknown, arg?: unknown) => unknown
>;

export const saidByMember = (id: string, text: string) => ({
  kind: 'me' as const,
  id,
  text,
});

const held = new Set<() => void>();

/** Lets go of whatever a test still holds, however the test ended. */
export const releaseHeldFiles = () => held.forEach((release) => release());

/**
 * `file` held by another program, as a virus scanner or a sync holds one:
 * every read of it fails until the returned function lets it go.
 */
export const holdFile = (file: string) => {
  const read = fs.readFileSync;
  const spy = jest.spyOn(fs, 'readFileSync').mockImplementation(((
    ...args: Parameters<typeof fs.readFileSync>
  ) => {
    if (args[0] === file) {
      throw Object.assign(new Error(`EBUSY: resource busy, open '${file}'`), {
        code: 'EBUSY',
      });
    }
    return read(...args);
  }) as typeof fs.readFileSync);
  const release = () => {
    spy.mockRestore();
    held.delete(release);
  };
  held.add(release);
  return release;
};

export const launchChatModules = ({
  root,
  folder,
  projectId,
  handlers,
}: {
  root: string;
  /** The project's own folder. */
  folder: string;
  projectId: string;
  handlers: TChatHandlers;
}) => {
  handlers.clear();
  const logger = { warn: () => undefined };
  const transcripts = createTranscripts(root);
  const cache = createTranscriptCache(transcripts, logger);
  let reply: TReply | undefined;
  const target = { key: projectId, folder };
  const { chatOf, setPicks } = createChatShown({
    transcriptOf: cache.transcriptOf,
    save: cache.save,
    saveWith: cache.saveWith,
    replyOf: () => reply,
    isBusy: () => false,
    standingAsk: () => undefined,
    queuedOf: () => [],
  });
  createPastChats({
    root,
    transcripts,
    agentProject: () => ({ ok: true, id: projectId, folder }),
    fromWindow: () => true,
    isBusy: () => false,
    letGo: cache.unload,
    activeChat: () => chatOf(target),
    logger,
  });
  const ask = (channel: string, arg?: unknown) => {
    const handler = handlers.get(channel);
    if (!handler) {
      throw new Error(`${channel} is not handled`);
    }
    return handler({}, arg);
  };
  return {
    cache,
    /** The open chat as the window is shown it. */
    shown: () => chatOf(target) as IStudioChat,
    /** Something said in the open chat, and saved as a turn's end saves it. */
    say: (id: string, text: string) => {
      cache.transcriptOf(projectId).entries.push(saidByMember(id, text));
      cache.save(projectId);
    },
    pick: (model: string, effort: string) =>
      setPicks(target, { projectId, model, effort }),
    writing: (next: TReply) => {
      reply = next;
    },
    newChat: () => ask('studio-chat-new'),
    openPast: (id: string) => ask('studio-chat-open-past', id),
    pastChats: () => ask('studio-chat-past'),
  };
};
