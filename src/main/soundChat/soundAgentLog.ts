/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  SOUND_AGENT_ANSWER_MOST,
  withSoundAgentChange,
  type ISoundAgentActivity,
  type ISoundAgentStep,
  type TSoundAgentChange,
} from '../../common/soundChat/soundAgentActivity';
import { isSoundTool } from '../../common/soundChat/soundChat';
import type { IMcpClient, IMcpTool } from '../studioAgent/mcpProtocol';
import { soundFailureWhy } from './soundTools';

/**
 * The door's own record of what the member's own AI does through it: each
 * call as it comes and as it ends, and which assistant connected. Pushed to
 * the window change by change as it happens, so the Tune with AI pane draws
 * it at once and never asks again (`soundAgentActivity.ts`).
 *
 * Kept in the app's own folder too, as Tune with AI's own chats are (Ivan,
 * 2026-12-16: "can we recover the state of the external chat if we get out
 * of the chat by accident like we do for claude?"): FluidEQ closed or
 * restarted half-way through a tuning used to bring back an empty pane. One
 * sitting only, the last, and the door shut clears it.
 */

/** What the last sitting held, and where to keep each change of it. */
export interface ISoundAgentKept {
  initial?: ISoundAgentActivity;
  save: (activity: ISoundAgentActivity) => void;
}

/**
 * A sitting read back after FluidEQ closed: a call still running when it
 * closed never ends now, so it is shown as failed, not left spinning.
 */
export const resumedSoundAgentActivity = (
  kept: ISoundAgentActivity,
): ISoundAgentActivity => ({
  ...kept,
  steps: kept.steps.map((step) =>
    step.state === 'running'
      ? { ...step, state: 'failed', why: 'other' }
      : step,
  ),
});

/** What a call was about, by name, for its line in the pane. */
export type TSoundAgentAbout = (
  tool: string,
  args: Record<string, unknown>,
) => Pick<ISoundAgentStep, 'subject' | 'presetId'>;

export const createSoundAgentLog = (
  send: (change: TSoundAgentChange) => void,
  now: () => number = Date.now,
  kept: ISoundAgentKept | undefined = undefined,
) => {
  let activity: ISoundAgentActivity = kept?.initial
    ? resumedSoundAgentActivity(kept.initial)
    : { rev: 0, steps: [] };
  // Ids go on from the sitting read back, so none is given twice.
  let lastId = activity.steps.reduce(
    (most, step) => Math.max(most, step.id),
    0,
  );

  const apply = (change: TSoundAgentChange) => {
    activity = withSoundAgentChange(activity, change);
    kept?.save(activity);
    send(change);
  };
  const nextRev = () => activity.rev + 1;

  const door = (client: ISoundAgentActivity['client'], oldKeyAt?: number) =>
    apply({
      kind: 'door',
      rev: nextRev(),
      ...(client ? { client } : {}),
      ...(oldKeyAt === undefined ? {} : { oldKeyAt }),
    });

  /** Each tool, the same, with its calls written down as they come and end. */
  const watched = (
    tools: readonly IMcpTool[],
    about: TSoundAgentAbout,
  ): IMcpTool[] =>
    tools.map((tool) => {
      const { name } = tool;
      if (!isSoundTool(name)) {
        return tool;
      }
      return {
        ...tool,
        call: async (args) => {
          lastId += 1;
          const base = {
            id: lastId,
            tool: name,
            at: now(),
            ...about(name, args),
          };
          const step = (
            rest: Omit<ISoundAgentStep, keyof typeof base | 'rev'>,
          ) =>
            apply({ kind: 'step', step: { ...base, ...rest, rev: nextRev() } });
          step({ state: 'running' });
          try {
            const result = await tool.call(args);
            const words = result.content.find((part) => part.type === 'text');
            const text = words?.type === 'text' ? words.text : '';
            if (result.isError) {
              step({ state: 'failed', why: soundFailureWhy(text) });
            } else {
              step({
                state: 'done',
                // JSON alone: the pane draws from it, never from prose.
                ...(text.startsWith('{') &&
                text.length <= SOUND_AGENT_ANSWER_MOST
                  ? { answer: text }
                  : {}),
              });
            }
            return result;
          } catch (error) {
            step({ state: 'failed', why: 'other' });
            throw error;
          }
        },
      };
    });

  return {
    read: (): ISoundAgentActivity => activity,
    watched,
    /** An assistant said hello: connected, and by this name. */
    connected: (client: IMcpClient | undefined) =>
      door({
        name: client?.name ?? '',
        since: now(),
        ...(client?.version ? { version: client.version } : {}),
      }),
    /**
     * A key that is not the member's was offered. The assistant that was
     * connected stays shown: it may be another program of theirs.
     */
    oldKey: () => door(activity.client, now()),
    /** A new key: nobody is connected with it until they say hello again. */
    keyChanged: () => door(undefined),
    /** The door shut: what this sitting did goes with it. */
    clear: () => {
      if (activity.steps.length > 0 || activity.client || activity.oldKeyAt) {
        apply({ kind: 'cleared', rev: nextRev() });
      }
    },
  };
};

export type TSoundAgentLog = ReturnType<typeof createSoundAgentLog>;
