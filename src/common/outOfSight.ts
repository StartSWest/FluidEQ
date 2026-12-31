/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHAT PLAYS FROM THE WINDOW ITSELF WHEN THE WINDOW IS PUT AWAY.
 *
 * Minimised or in the tray, FluidEQ lets its window's page go and has it
 * again when it is opened (`main/windowUnload.ts`). The system's sound and
 * the Library are not the page's and go on as they were. A video in Online
 * media and a Karaoke song ARE the page's: playing, they keep the page, and
 * that is most of what FluidEQ weighs. So their listener says which they
 * want: keep it playing, or stop it and have the memory back.
 * Stopped, it is where it was left when the window is opened again, as it is
 * after FluidEQ is closed and opened (each player keeps its own place).
 *
 * Asked EACH TIME, on the desktop since the window is away
 * (`main/awayCard.ts`), until its listener chooses for good: in the main
 * menu's "Out of sight", or right on the card, whose "Don't ask me again"
 * makes the answer pressed the choice (Ivan, 2026-12-27). An answer without
 * it is for this time only. Never stopped while nobody has answered: nothing
 * that sounds stops by surprise, and the card closed by its X keeps playing.
 */

export const OUT_OF_SIGHT_PLAYERS = ['video', 'karaoke'] as const;
export type TOutOfSightPlayer = (typeof OUT_OF_SIGHT_PLAYERS)[number];

/** `ask`, each time, until its listener chooses one of the other two. */
export const OUT_OF_SIGHT_CHOICES = ['ask', 'keep', 'free'] as const;
export type TOutOfSightChoice = (typeof OUT_OF_SIGHT_CHOICES)[number];
export type TOutOfSightAnswer = Exclude<TOutOfSightChoice, 'ask'>;

export type TOutOfSightChoices = Readonly<
  Record<TOutOfSightPlayer, TOutOfSightChoice>
>;

export const OUT_OF_SIGHT_DEFAULT: TOutOfSightChoices = {
  video: 'ask',
  karaoke: 'ask',
};

export const isOutOfSightPlayer = (
  value: unknown,
): value is TOutOfSightPlayer =>
  OUT_OF_SIGHT_PLAYERS.some((player) => player === value);

export const isOutOfSightAnswer = (
  value: unknown,
): value is TOutOfSightAnswer => value === 'keep' || value === 'free';

const isChoice = (value: unknown): value is TOutOfSightChoice =>
  OUT_OF_SIGHT_CHOICES.some((choice) => choice === value);

/** The choices as they were kept; anything unreadable is asked again. */
export const parseOutOfSight = (raw: unknown): TOutOfSightChoices => {
  const kept =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  return {
    video: isChoice(kept.video) ? kept.video : OUT_OF_SIGHT_DEFAULT.video,
    karaoke: isChoice(kept.karaoke)
      ? kept.karaoke
      : OUT_OF_SIGHT_DEFAULT.karaoke,
  };
};

/** Where main puts the memory the page holds, in megabytes, into the words. */
export const OUT_OF_SIGHT_MB = '{mb}';

/**
 * The question, in the window's language: the window writes it, because the
 * language is the window's, and main draws it and fills in the figure.
 */
export interface IOutOfSightCard {
  player: TOutOfSightPlayer;
  what: string;
  title: string;
  detail: string;
  keep: string;
  free: string;
  /** Beside the box that makes the answer the choice from here on. */
  always: string;
  /** Where the choice is changed. */
  foot: string;
  /** The X, for whoever cannot see it. */
  close: string;
}

export const OUT_OF_SIGHT_WORDS = [
  'what',
  'title',
  'detail',
  'keep',
  'free',
  'always',
  'foot',
  'close',
] as const;
/** No sentence of the card is this long; anything longer is not one. */
const LONGEST_WORDS = 400;

/** The card as a window sent it, or nothing for anything else. */
export const parseOutOfSightCard = (
  raw: unknown,
): IOutOfSightCard | undefined => {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return undefined;
  }
  const said = raw as Record<string, unknown>;
  if (
    !isOutOfSightPlayer(said.player) ||
    !OUT_OF_SIGHT_WORDS.every((name) => {
      const words = said[name];
      return (
        typeof words === 'string' &&
        words !== '' &&
        words.length <= LONGEST_WORDS
      );
    })
  ) {
    return undefined;
  }
  return {
    player: said.player,
    what: said.what as string,
    title: said.title as string,
    detail: said.detail as string,
    keep: said.keep as string,
    free: said.free as string,
    always: said.always as string,
    foot: said.foot as string,
    close: said.close as string,
  };
};

/** Window → main: ask this, on the desktop (`[IOutOfSightCard]`). */
export const OUT_OF_SIGHT_ASK_CHANNEL = 'out-of-sight-ask';
/** Window → main: the question is no longer one; take the card away (`[]`). */
export const OUT_OF_SIGHT_CLOSE_CHANNEL = 'out-of-sight-close';
/** Main → window: what was answered, and whether for good (`player`, `answer`, `isForGood`). */
export const OUT_OF_SIGHT_ANSWER_CHANNEL = 'out-of-sight-answer';
/**
 * The card's own page → main: the key pressed on it, and whether its box was
 * ticked (`answer`, `isForGood`).
 */
export const OUT_OF_SIGHT_CARD_CHANNEL = 'out-of-sight-card-answer';
/** What the card's X says there: nothing is chosen. */
export const OUT_OF_SIGHT_CLOSED = 'closed';
/** The card's own page → main: laid out, at this size (`{ width, height }`). */
export const OUT_OF_SIGHT_CARD_DRAWN_CHANNEL = 'out-of-sight-card-drawn';
