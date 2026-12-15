/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  AGENT_PROVIDERS,
  type TAgentProviderId,
  type TAgentProviderState,
  type TAgentProviderStates,
} from '../../../common/soundChat/agentProviders';
import type { IAgentProvider, TProviderDone } from './agentProvider';

/**
 * FluidEQ's sound server in every AI assistant on the computer, kept the
 * way the door is: added to each one installed when the member switches
 * "Use your own AI" on, brought to the new address or key when either
 * changes, taken out of each when the switch goes off. Each assistant's
 * state is pushed to the window as it changes, for its line on the card.
 *
 * One pass at a time, each doing what the door says by then: a switch
 * pressed twice quickly must not leave a server in an assistant under a
 * switch that is off.
 */

export interface IAgentRegistryDeps {
  providers: readonly IAgentProvider[];
  send(states: TAgentProviderStates): void;
  logger?: { warn(message: string): void };
}

export const createAgentRegistry = ({
  providers,
  send,
  logger,
}: IAgentRegistryDeps) => {
  const byId = new Map(providers.map((provider) => [provider.id, provider]));
  // Until the door first opens: each assistant here or not, and FluidEQ in
  // none of them yet as far as this sitting knows.
  let states = Object.fromEntries(
    AGENT_PROVIDERS.map((id) => [
      id,
      { state: byId.get(id)?.installed() ? 'off' : 'missing' },
    ]),
  ) as TAgentProviderStates;
  /** Where the door is, or nothing while it is shut. */
  let at: { url: string; key: string } | undefined;
  let pass: Promise<void> = Promise.resolve();

  const set = (id: TAgentProviderId, state: TAgentProviderState) => {
    states = { ...states, [id]: state };
    send(states);
  };

  const failedState = (done: TProviderDone, ok: TAgentProviderState) =>
    done.ok ? ok : ({ state: 'failed', why: done.why } as const);

  /** One assistant brought to where the door is now. */
  const follow = async (provider: IAgentProvider) => {
    if (!provider.installed()) {
      set(provider.id, { state: 'missing' });
      return;
    }
    set(provider.id, { state: 'working' });
    const now = at;
    try {
      const done = now ? await provider.put(now) : await provider.take();
      set(
        provider.id,
        failedState(done, now ? { state: 'connected' } : { state: 'off' }),
      );
    } catch {
      // Said without the error's own words: a command's may carry the key.
      logger?.warn(`Could not update ${provider.id} for the sound door.`);
      set(provider.id, { state: 'failed', why: 'command' });
    }
  };

  const queue = (work: () => Promise<void>) => {
    pass = pass.then(work, work);
    return pass;
  };

  return {
    read: (): TAgentProviderStates => states,
    /** The door opened at `next`, moved to it, or shut (nothing). */
    follow: (next: { url: string; key: string } | undefined) => {
      at = next;
      return queue(async () => {
        await Promise.all(providers.map(follow));
      });
    },
    /** The member's Retry on one assistant's line. */
    retry: (id: TAgentProviderId) => {
      const provider = byId.get(id);
      return provider ? queue(() => follow(provider)) : pass;
    },
  };
};

export type TAgentRegistry = ReturnType<typeof createAgentRegistry>;
