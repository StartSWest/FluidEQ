/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  AGENT_PROVIDERS,
  type TAgentProviderId,
  type TAgentProviderState,
  type TAgentProviderStates,
} from '../../../common/soundChat/agentProviders';
import type { TAgentOpener } from './agentOpen';
import type { IAgentProvider, TProviderDone } from './agentProvider';
import type { IRetiredProvider } from './fileProviders';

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
  /**
   * Assistants FluidEQ no longer adds itself to: taken out of each, once a
   * sitting, with the first pass, whatever the switch says. They have no
   * line on the card.
   */
  retired?: readonly IRetiredProvider[];
  send(states: TAgentProviderStates): void;
  /**
   * How an assistant is started on a new conversation, read when its line
   * says connected and again on Open: an app installed meanwhile counts.
   */
  openerOf?(id: TAgentProviderId): TAgentOpener | undefined;
  launch?(opener: TAgentOpener): Promise<boolean>;
  logger?: { warn(message: string): void };
}

export const createAgentRegistry = ({
  providers,
  retired = [],
  send,
  openerOf = () => undefined,
  launch = async () => false,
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

  const failedState = (
    done: Exclude<TProviderDone, { ok: true }>,
  ): TAgentProviderState =>
    done.why === 'edited'
      ? { state: 'edited' }
      : { state: 'failed', why: done.why };

  /**
   * One assistant brought to where the door is now. `force`: the member's
   * Update, which writes over an entry changed by hand.
   */
  const follow = async (provider: IAgentProvider, force = false) => {
    if (!provider.installed()) {
      set(provider.id, { state: 'missing' });
      return;
    }
    set(provider.id, { state: 'working' });
    const now = at;
    try {
      if (!now) {
        const taken = await provider.take();
        set(provider.id, taken.ok ? { state: 'off' } : failedState(taken));
        return;
      }
      const done = await provider.put(now, { force });
      set(
        provider.id,
        done.ok
          ? {
              state: 'connected',
              ...(openerOf(provider.id) ? { canOpen: true } : {}),
              ...(done.updated ? { updated: true } : {}),
              ...(done.allow ? { allow: done.allow } : {}),
            }
          : failedState(done),
      );
    } catch {
      // Said without the error's own words: a command's may carry the key.
      logger?.warn(`Could not update ${provider.id} for the sound door.`);
      set(provider.id, { state: 'failed', why: 'command' });
    }
  };

  // Once a sitting: a server an earlier version left in an assistant FluidEQ
  // has left is taken out, and nothing touches that file again.
  let isRetiredDone = false;
  const takeRetired = async () => {
    if (isRetiredDone) {
      return;
    }
    isRetiredDone = true;
    await Promise.all(
      retired.map(async (provider) => {
        if (!provider.installed()) {
          return;
        }
        try {
          const taken = await provider.take();
          if (!taken.ok) {
            logger?.warn(
              `Could not take the sound door out of ${provider.id}.`,
            );
          }
        } catch {
          logger?.warn(`Could not take the sound door out of ${provider.id}.`);
        }
      }),
    );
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
        await Promise.all([
          takeRetired(),
          ...providers.map((provider) => follow(provider)),
        ]);
      });
    },
    /** The member's Retry on one assistant's line. */
    retry: (id: TAgentProviderId) => {
      const provider = byId.get(id);
      return provider ? queue(() => follow(provider)) : pass;
    },
    /** The member's Update on a line whose entry was changed by hand. */
    update: (id: TAgentProviderId) => {
      const provider = byId.get(id);
      return provider ? queue(() => follow(provider, true)) : pass;
    },
    /**
     * The member's Open on one assistant's line: started on a new
     * conversation, only while FluidEQ is in it.
     */
    open: async (id: TAgentProviderId): Promise<boolean> => {
      const opener =
        states[id].state === 'connected' ? openerOf(id) : undefined;
      if (!opener) {
        return false;
      }
      const started = await launch(opener);
      if (!started) {
        logger?.warn(`Could not open ${id} from the sound door's card.`);
      }
      return started;
    },
  };
};

export type TAgentRegistry = ReturnType<typeof createAgentRegistry>;
