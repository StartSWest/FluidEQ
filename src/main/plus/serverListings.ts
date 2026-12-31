/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createListingLine,
  type IListingLineDeps,
  type IListingWord,
} from './listingLine';
import { createListingWords, type IWordedListing } from './listingWords';
import type { ISceneCatalog } from './sceneCatalog';

/**
 * The server's lists kept up by its own word (Ivan, 2026-12-28: "si hay una
 * cosa nueva para que el cliente no tenga que pedir nunca más"; "si el
 * servidor empujó y no estaba activo, tiene que saber pedir").
 *
 * With the line open (`listingLine.ts`) a list is asked for only when a word
 * says it is another (`listingWords.ts`), and then only for what changed
 * (`listingSince.ts`). What was pushed with FluidEQ closed is found by the
 * lists' own question as it starts, and by the first word of every line.
 *
 * With none, each list goes by its age at the events it always did, so a
 * server without the line, or one that refuses it, costs a change some
 * minutes and nothing else.
 *
 * FluidEQ's own scenes are not a list of their own here: the gallery's file
 * names them all (`scenePackCatalogue.ts`), and the server's list of them is
 * asked for only while that file has never been had.
 */

export interface IServerListingsDeps extends Omit<IListingLineDeps, 'onWord'> {
  /** Nothing is asked by a build with no server. */
  isConfigured: boolean;
  onIdentityChange: (listener: () => void) => () => void;
  looks: Pick<IWordedListing<number>, 'held' | 'ask'> & {
    /** Asks what is new, if the copy here is too old for a come-back. */
    refreshIfDue(): Promise<void>;
  };
  gallery: Pick<ISceneCatalog, 'renew'>;
}

export interface IServerListings {
  /** Whether what is held of this list is what the server last said it is. */
  isTold(name: keyof IListingWord): boolean;
  refreshIfDue(reason: string): Promise<void>;
  windowHidden(): void;
  dispose(): void;
}

export const createServerListings = ({
  isConfigured,
  onIdentityChange,
  looks,
  gallery,
  ...lineDeps
}: IServerListingsDeps): IServerListings => {
  /** The name of the gallery's file that the copy here is. */
  let galleryName: string | undefined;

  const words = createListingWords({
    looks: {
      held: looks.held,
      ask: looks.ask,
      isWanted: () => lineDeps.session.state().identity !== undefined,
    },
    gallery: {
      isWanted: () => true,
      held: () => galleryName,
      ask: async (name) => {
        // The file does not say its own name, so the first one heard asks
        // too: a 304, and the copy here is known to be that one.
        if (!(await gallery.renew())) {
          return false;
        }
        galleryName = name;
        return true;
      },
    },
    logger: lineDeps.logger,
  });

  const line = createListingLine({ ...lineDeps, onWord: words.heard });

  const offIdentity = onIdentityChange(() => {
    words.forget();
    if (isConfigured) {
      line.identityChanged();
    }
  });

  return {
    isTold: (name) => line.isLive() && words.isCurrent(name),
    refreshIfDue: async () => {
      if (!isConfigured) {
        return;
      }
      line.comeBack();
      await looks.refreshIfDue();
    },
    windowHidden: line.close,
    dispose: () => {
      offIdentity();
      line.close();
    },
  };
};
