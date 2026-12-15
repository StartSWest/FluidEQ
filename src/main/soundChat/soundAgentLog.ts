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
 * In memory alone: it is what one sitting did, and a list of the member's
 * songs measured is not something to leave on disk.
 */

/** What a call was about, by name, for its line in the pane. */
export type TSoundAgentAbout = (
  tool: string,
  args: Record<string, unknown>,
) => Pick<ISoundAgentStep, 'subject' | 'presetId'>;

export const createSoundAgentLog = (
  send: (change: TSoundAgentChange) => void,
  now: () => number = Date.now,
) => {
  let activity: ISoundAgentActivity = { rev: 0, steps: [] };
  let lastId = 0;

  const apply = (change: TSoundAgentChange) => {
    activity = withSoundAgentChange(activity, change);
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
