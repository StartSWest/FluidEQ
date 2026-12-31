/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IListingWord } from './listingLine';

/**
 * What a word on the line sets going (`listingLine.ts`): a list whose mark is
 * not the one held is asked for what is new, and no other is asked anything.
 *
 * Compared with "is not", never "is later": the server may go back. A list
 * answers with the mark it stands at then, which may be past the word's, so
 * the word answered is remembered too and is not asked about twice.
 *
 * One question at a time for each list. Words that come meanwhile are one more
 * question after it, about the last of them. One that failed is not tried
 * again by itself: it differs still, at the next word and at the next
 * come-back.
 */

export interface IWordedListing<TMark> {
  /** Whether this list is of any use now. */
  isWanted(): boolean;
  /** The mark of what is kept here. */
  held(): TMark | undefined;
  /** Asks what is new, for the word that said so; whether it was answered. */
  ask(mark: TMark): Promise<boolean>;
}

export interface IListingWords {
  heard(word: IListingWord): void;
  /** Another account: what was answered was the other's. */
  forget(): void;
  /**
   * Whether the last word about this list is what is held: false before any
   * word named it, and while what one said has not been had.
   */
  isCurrent(name: keyof IListingWord): boolean;
}

interface IHearing<TMark> {
  heard(mark: TMark | undefined): void;
  isCurrent(): boolean;
  forget(): void;
}

const createHearing = <TMark extends number | string>(
  name: string,
  listing: IWordedListing<TMark>,
  logger?: { warn(message: string): void },
): IHearing<TMark> => {
  let last: TMark | undefined;
  /** The last word nobody has asked about yet. */
  let waiting: TMark | undefined;
  let answered: TMark | undefined;
  let isAsking = false;
  /** Moves with the account. */
  let turn = 0;

  const isHeld = (mark: TMark) => mark === answered || mark === listing.held();

  const run = async () => {
    while (waiting !== undefined) {
      const mark = waiting;
      const mine = turn;
      waiting = undefined;
      if (listing.isWanted() && !isHeld(mark)) {
        // eslint-disable-next-line no-await-in-loop -- one question at a time
        const isAnswered = await listing.ask(mark).catch((error: unknown) => {
          logger?.warn(`What is new of ${name} was not had: ${String(error)}`);
          return false;
        });
        if (isAnswered && mine === turn) {
          answered = mark;
        }
      }
    }
    // In the same breath as the last look, so that no word falls between.
    isAsking = false;
  };

  return {
    heard: (mark) => {
      if (mark === undefined) {
        return;
      }
      last = mark;
      waiting = mark;
      if (!isAsking) {
        isAsking = true;
        run().catch(() => undefined);
      }
    },
    isCurrent: () => last !== undefined && isHeld(last),
    forget: () => {
      turn += 1;
      last = undefined;
      waiting = undefined;
      answered = undefined;
    },
  };
};

export const createListingWords = ({
  looks,
  gallery,
  logger,
}: {
  looks: IWordedListing<number>;
  gallery: IWordedListing<string>;
  logger?: { warn(message: string): void };
}): IListingWords => {
  const of = {
    looks: createHearing('the looks', looks, logger),
    gallery: createHearing('the gallery', gallery, logger),
  };
  return {
    heard: (word) => {
      of.looks.heard(word.looks);
      of.gallery.heard(word.gallery);
    },
    forget: () => Object.values(of).forEach((hearing) => hearing.forget()),
    isCurrent: (name) => of[name].isCurrent(),
  };
};
