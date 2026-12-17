/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  TSoundAnswer,
  TSoundAskWhat,
  TSoundKept,
} from '../../common/soundChat/soundChat';
import type { IMcpToolResult } from '../studioAgent/mcpProtocol';
import type { IOutputHolder, TOutputTaken } from './outputLock';

/**
 * The tools that touch the output, which one tuning has at a time
 * (`outputLock.ts`): listen_live, keep_as_preset and bring_back here, and
 * the taking of the output try_draft puts its draft on with
 * (`soundTools.ts`).
 */

/** What a tool that waited for the output tells its AI, after its own answer. */
export const waitedNote = (waitedFor: IOutputHolder | undefined): string =>
  waitedFor
    ? ` It waited for the output first: ${
        waitedFor.why === 'draft'
          ? `the draft for "${waitedFor.name}" was being heard`
          : `"${waitedFor.name}" was being listened to`
      } in another tuning, until the member decided.`
    : '';

/** Why a tool gave up waiting for the output. */
export const NO_OUTPUT =
  'The member cancelled while this tuning was waiting for the output, which another tuning has. Do not try again unless they ask; say what you would have done.';

export interface IOutputToolsDeps {
  ask(what: TSoundAskWhat): Promise<TSoundAnswer>;
  measuring(): { signal: AbortSignal; end(): void };
  noteHeard(): void;
  kept: {
    read(): TSoundKept | undefined;
    write(kept: TSoundKept | undefined): void;
  };
  output: {
    take(
      why: 'listening' | 'draft',
      signal: AbortSignal,
    ): Promise<TOutputTaken>;
    release(): void;
    doneListening(): void;
  };
  said(value: unknown): IMcpToolResult;
  failed(reason: string): IMcpToolResult;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const createOutputTools = ({
  ask,
  measuring,
  noteHeard,
  kept,
  output,
  said,
  failed,
}: IOutputToolsDeps) => {
  /**
   * The output for this tuning, waited for while another has it: the
   * member's Cancel and the reply's Stop end the wait (`measuring`).
   */
  const takeOutput = async (why: 'listening' | 'draft') => {
    const { signal, end } = measuring();
    try {
      return await output.take(why, signal);
    } finally {
      end();
    }
  };

  const listenLive = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const seconds = Math.max(
      5,
      Math.min(typeof args.seconds === 'number' ? args.seconds : 20, 30),
    );
    const song = typeof args.song === 'string' ? args.song.trim() : '';
    // What plays is measured while no other tuning's draft is on it, and
    // no other tuning is listening (`outputLock.ts`).
    const taken = await takeOutput('listening');
    if (!taken.ok) {
      return failed(NO_OUTPUT);
    }
    try {
      const answer = await ask({
        what: 'live',
        seconds,
        ...(song ? { song } : {}),
      });
      if (!answer.ok) {
        return failed(answer.reason);
      }
      noteHeard();
      const note = waitedNote(taken.waitedFor).trim();
      return said(
        note && isRecord(answer.value)
          ? { ...answer.value, waited: note }
          : answer.value,
      );
    } finally {
      output.doneListening();
    }
  };

  const keep = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const name = typeof args.name === 'string' ? args.name.trim() : '';
    if (!name) {
      return failed('Give the preset a name.');
    }
    const answer = await ask({ what: 'keep', name });
    if (!answer.ok) {
      return failed(answer.reason);
    }
    kept.write(undefined);
    // Kept: the output is the member's again, for the next tuning.
    output.release();
    return said(answer.value);
  };

  const bringBack = async (): Promise<IMcpToolResult> => {
    const now = kept.read();
    if (!now) {
      return failed(
        'There is nothing to bring back: no draft of this chat is playing.',
      );
    }
    const back: TSoundKept = { kind: 'before', before: now.before };
    const answer = await ask({ what: 'apply', kept: back });
    if (!answer.ok) {
      return failed(answer.reason);
    }
    kept.write(back);
    output.release();
    return said({
      done: 'The sound from before the chat is playing again. The draft is still in the chat: the member can bring it back from its card.',
    });
  };

  return { takeOutput, listenLive, keep, bringBack };
};

export default createOutputTools;
