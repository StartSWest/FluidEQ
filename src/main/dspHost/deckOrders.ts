/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { sameFile, type createDeckRelease } from './deckRelease';
import type { DspHostSupervisor } from './supervisor';

/**
 * The orders that change what the native host plays, each noted in the book
 * of what its two decks hold (`deckRelease.ts`): given by the window's player
 * through `ipc/dspHost.ts`, and by main while the Library goes from song to
 * song with the window's page let go (`libraryPlaysOn.ts`). One place, so the
 * book is right whoever gave the order.
 *
 * Each answers false, or no deck, for a host that is not there or refused.
 */
export interface IDeckOrders {
  /** A file onto the deck the host chooses (`HOST_DECKS`), and which it is. */
  loadFor: (
    purpose: 'handoff' | 'spare',
    path: string,
    startSeconds: number,
  ) => Promise<0 | 1 | null>;
  select: (deck: 0 | 1) => Promise<boolean>;
  crossfade: (
    deck: 0 | 1,
    durationMs: number,
    curve: number,
  ) => Promise<boolean>;
}

const createDeckOrders = (
  host: () => DspHostSupervisor | undefined,
  { decks, noteLoad }: ReturnType<typeof createDeckRelease>,
): IDeckOrders => {
  const readyHost = () => {
    const running = host();
    return running?.getState() === 'ready' ? running : undefined;
  };
  return {
    loadFor: async (purpose, path, startSeconds) => {
      const running = readyHost();
      if (!running) {
        return null;
      }
      if (purpose === 'handoff') {
        noteLoad();
      }
      const deck = await running.loadDeckFor(purpose, path, startSeconds);
      if (purpose === 'spare') {
        decks.spare = { path, seconds: startSeconds };
      } else {
        if (deck === 0 || deck === 1) {
          decks.paths[deck] = path;
        }
        if (decks.spare && sameFile(decks.spare.path, path)) {
          decks.spare = undefined;
        }
      }
      // Held to the two decks there are, whatever the host said.
      return deck === 0 || deck === 1 ? deck : null;
    },
    select: async (deck) => {
      const isSelected = (await readyHost()?.selectDeck(deck)) === true;
      if (isSelected) {
        decks.heard = deck;
      }
      return isSelected;
    },
    crossfade: async (deck, durationMs, curve) => {
      const isFading =
        (await readyHost()?.crossfade(deck, durationMs, curve)) === true;
      if (isFading) {
        decks.heard = deck;
      }
      return isFading;
    },
  };
};

export default createDeckOrders;
