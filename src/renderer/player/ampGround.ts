/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { clamp01, contrast, toGamma } from '../utils/oklab';
import { lumOf, over, type TRgb } from '../utils/themeInk';

/**
 * THE GROUND THE AMP'S WORDS REALLY STAND ON (Ivan, 2026-12-11: "fix amp ui
 * text smart detection it needs to be able to detect scenes and transparent
 * to choose white instead").
 *
 * Over a scene the amp's panes are glass: the window's own pane colour at the
 * share Transparency leaves it (`--backdrop-veil`), over the scene and its
 * blur. On a white window at Transparency 80 that is a fifth of white over a
 * night sky, a dark grey, and the window's dark ink on it measured under
 * 3:1. So the side the amp's words are written for is worked out here from
 * what is known of each layer: the pane's colour, its share, and the
 * picture's mean relative luminance behind each part of the amp, read on the
 * scene's own frames (`sceneProbe.ts`) and, before the first reading, taken
 * from the colour the scene was last measured at.
 *
 * Two grounds, because the amp has two:
 *
 * - `panes`, the glass from the transport down, which carries every word but
 *   the song's. While it is dark on a light window, the whole window wears
 *   its dark side (`holdWindowDark`, `sceneTintStore.ts`).
 * - `words`, the picture behind the song's title, which no pane covers. While
 *   it is dark and the window is still on its light side (solid white panes
 *   under a night sky), the title and the artist alone turn light, on the
 *   band of shade a dark window stands them on (`MiniPlayer.scss`).
 */
export type TGroundSide = 'dark' | 'light';

/**
 * The two inks, in relative luminance: a dark window's words (#ecf5fb) and
 * the white window's (#1b1b1b).
 */
export const INK_ON_DARK = 0.9;
export const INK_ON_LIGHT = 0.011;

/**
 * THE RULE. The window is on its light side, since only a light Brightness
 * is followed here, and it stays there while its own dark ink reads well on
 * the worst of the grounds that side gives it: WCAG AA, 4.5:1. A solid white
 * pane, half of white over anything and a fifth of white over a snowfield
 * all pass, and the listener's white window stays white. Under that, it
 * takes the side whose ink reads better on its own worst ground - which over
 * a night sky is the dark side by a long way, and over a grey that suits
 * neither is whichever is less bad.
 *
 * Each turn asks for a step more than the one back (`GROUND_STEP`), so a
 * picture pulsing with the beat, already smoothed, stays on one side. On a
 * single ground the dark ink is kept down to 3.5:1 and the light ink up to
 * where the dark one is back at 4.5:1, a band of 0.16 to 0.22 of relative
 * luminance: with the pane a fifth of white, the picture has to swing from
 * about 0.07 to 0.12 to cross it. At 1.15 the band was 0.17 to 0.21, and a
 * scene breathing over a few seconds could cross that on every breath.
 */
export const GROUND_READS_WELL = 4.5;
export const GROUND_STEP = 1.3;

/**
 * What each side's ink would stand on, in relative luminance, place by
 * place.
 */
export interface IGroundsBySide {
  /** Under the light ink of the dark side. */
  dark: readonly number[];
  /** Under the dark ink of the light side. */
  light: readonly number[];
}

/** The lowest contrast `ink` has on any of `grounds`. */
export const readsWorst = (ink: number, grounds: readonly number[]): number =>
  Math.min(...grounds.map((ground) => contrast(ink, ground)));

/**
 * The side of the amp's ground (`GROUND_READS_WELL` for the rule), from the
 * side it was on or with none yet.
 */
export const groundSide = (
  grounds: IGroundsBySide,
  previous?: TGroundSide,
): TGroundSide => {
  const own = readsWorst(INK_ON_LIGHT, grounds.light);
  const other = readsWorst(INK_ON_DARK, grounds.dark);
  if (previous === 'dark') {
    const isBack =
      own >= GROUND_READS_WELL * GROUND_STEP || own > other * GROUND_STEP;
    return isBack ? 'light' : 'dark';
  }
  if (previous === 'light') {
    const isGone =
      own < GROUND_READS_WELL / GROUND_STEP && other > own * GROUND_STEP;
    return isGone ? 'dark' : 'light';
  }
  return own < GROUND_READS_WELL && other > own ? 'dark' : 'light';
};

/**
 * The relative luminance of a pane of `tint` at `share` (0 to 1) over a
 * picture of mean relative luminance `picture`, itself under `shade` of
 * black: blended as the browser blends, in sRGB, the picture taken as the
 * grey that sends the same light.
 */
export const paneGround = (
  tint: TRgb,
  share: number,
  picture: number,
  shade = 0,
): number => {
  const grey = toGamma(clamp01(picture)) * (1 - clamp01(shade));
  return lumOf(over(tint, clamp01(share), [grey, grey, grey]));
};

const BLACK: TRgb = [0, 0, 0];

/**
 * The shade the stage holds the picture down with under the sound and the
 * queue (`.player-stage::after`, `_miniPlayerStage.scss`): 38% of black from
 * the top panel's foot down, eased in over its first 45%, about three tenths
 * over the two. Laid only while the window's ink is light
 * (`MiniPlayer.scss`), so it counts for the dark side alone; the transport
 * has none on either.
 */
export const DECKS_SHADE = 0.3;

/**
 * How much of the pane's colour lies over the picture behind the song's
 * words on a light window (`.player-hero__shade`): rising to 30% at the
 * panel's foot, about a fifth where the words are.
 */
export const WORDS_SCRIM = 0.2;

/**
 * The band of black a dark side stands the song's words on
 * (`.player-hero__now::before`, `_miniPlayerHero.scss`).
 */
export const WORDS_BAND = 0.55;

/**
 * The folded line's floor where the song is (`.player-fold::before`, 30% of
 * the floor) over the picture at the 80% it is drawn at there
 * (`_miniPlayerFold.scss`), the floor showing through the rest: 0.3 + 0.7 x
 * 0.2 of the floor over the picture. The light side's floor is taken as its
 * pane's colour and the dark side's as black, each a few hundredths off.
 */
export const FOLD_SCRIM = 0.44;

/**
 * How much of each new reading the followed picture takes. A reading comes
 * every eight frames (`PROBE_EVERY_FRAMES`), and what turns here is the
 * whole window rather than one figure's ink (`SCENE_INK_SMOOTHING`, a
 * quarter), so it is followed more slowly: a white flash on one frame lifts
 * a night sky to 0.1 and turns nothing (at a tenth it did), and a picture
 * that really changed lands in under a second toward light and in four or
 * so toward dark. A new scene waits for none of it: it starts from its own
 * picture.
 */
export const GROUND_SMOOTHING = 0.07;

/** A scene never measured: a night sky, which most of them are. */
export const PICTURE_UNKNOWN = 0.05;

/**
 * The picture's mean relative luminance behind each part of the amp: the
 * transport's keys, the sound and the queue under them, and the song's
 * words. The transport is read apart from the rest because a scene is
 * seldom one brightness top to foot - a sky over a dark ground - and the
 * mean of the two chose white ink for keys standing on the sky.
 */
export interface IAmpPicture {
  keys: number;
  decks: number;
  words: number;
}

export interface IAmpGroundInput {
  /**
   * What is on the stage: a new one starts from its own picture, with no
   * side carried over from the last.
   */
  identity: string;
  /** The panes' own colour at the Brightness itself. */
  tint: TRgb;
  /** The pane's share over the picture, 0 to 1: `--backdrop-veil`. */
  veil: number;
  /** The amp folded to its one line. */
  isFolded: boolean;
  /**
   * The picture before its first reading: the scene as last measured.
   * Undefined for one never measured, which is taken for a night sky until
   * it is read - a guess, so the first reading decides with no side to keep.
   */
  prior: number | undefined;
}

export interface IAmpGround {
  panes: TGroundSide;
  words: TGroundSide;
}

/**
 * The glass open: the transport as it is, the decks under the dark side's
 * shade.
 */
const openPanes = (
  { tint, veil }: IAmpGroundInput,
  picture: IAmpPicture,
): IGroundsBySide => {
  const keys = paneGround(tint, veil, picture.keys);
  return {
    dark: [keys, paneGround(tint, veil, picture.decks, DECKS_SHADE)],
    light: [keys, paneGround(tint, veil, picture.decks)],
  };
};

/** The folded line: each side's own floor over the picture. */
const foldedLine = (
  { tint }: IAmpGroundInput,
  picture: IAmpPicture,
): IGroundsBySide => ({
  dark: [paneGround(BLACK, FOLD_SCRIM, picture.words)],
  light: [paneGround(tint, FOLD_SCRIM, picture.words)],
});

/** The song's words open: the dark side's band, the light side's scrim. */
const openWords = (
  { tint }: IAmpGroundInput,
  picture: IAmpPicture,
): IGroundsBySide => ({
  dark: [paneGround(BLACK, WORDS_BAND, picture.words)],
  light: [paneGround(tint, WORDS_SCRIM, picture.words)],
});

const decide = (
  input: IAmpGroundInput,
  picture: IAmpPicture,
  previous: IAmpGround | undefined,
): IAmpGround => {
  if (input.isFolded) {
    // One line, one ground: the song and the keys stand on the same floor.
    const line = foldedLine(input, picture);
    return {
      panes: groundSide(line, previous?.panes),
      words: groundSide(line, previous?.words),
    };
  }
  return {
    panes: groundSide(openPanes(input, picture), previous?.panes),
    words: groundSide(openWords(input, picture), previous?.words),
  };
};

export interface IAmpGroundFollower {
  /** What the amp is set to now; decided at once, before any reading. */
  set(input: IAmpGroundInput | undefined): void;
  /** A reading of the picture, as the scene's probe hands it over. */
  hear(picture: IAmpPicture): void;
  /** The grounds' sides; undefined with nothing on the stage. */
  get(): IAmpGround | undefined;
  subscribe(listener: () => void): () => void;
}

const isRead = ({ keys, decks, words }: IAmpPicture) =>
  Number.isFinite(keys) && Number.isFinite(decks) && Number.isFinite(words);

/**
 * Follows the amp's grounds: decided the moment the amp is set (a scene
 * arriving, Transparency or Brightness moved, the amp folded), from the
 * readings so far or the scene's last measured colour, and again on every
 * reading. Listeners hear only a change of side, never a reading.
 */
export const createAmpGroundFollower = (): IAmpGroundFollower => {
  let input: IAmpGroundInput | undefined;
  let picture: IAmpPicture | undefined;
  let ground: IAmpGround | undefined;
  // The side now held was decided on a guess of the picture, not on it.
  let isGuessed = false;
  const listeners = new Set<() => void>();

  const settle = () => {
    let next: IAmpGround | undefined;
    if (input) {
      const prior = input.prior ?? PICTURE_UNKNOWN;
      next = decide(
        input,
        picture ?? { keys: prior, decks: prior, words: prior },
        isGuessed ? undefined : ground,
      );
      isGuessed = !picture && input.prior === undefined;
    }
    if (next?.panes === ground?.panes && next?.words === ground?.words) {
      return;
    }
    ground = next;
    listeners.forEach((listener) => listener());
  };

  return {
    set: (next) => {
      if (next?.identity !== input?.identity) {
        picture = undefined;
        ground = undefined;
        isGuessed = false;
      }
      input = next;
      settle();
    },
    hear: (heard) => {
      if (!isRead(heard)) {
        return;
      }
      // The first reading as it is, the rest smoothed (`GROUND_SMOOTHING`).
      const follow = (from: number, to: number) =>
        from + (to - from) * GROUND_SMOOTHING;
      picture = picture
        ? {
            keys: follow(picture.keys, heard.keys),
            decks: follow(picture.decks, heard.decks),
            words: follow(picture.words, heard.words),
          }
        : { keys: heard.keys, decks: heard.decks, words: heard.words };
      settle();
    },
    get: () => ground,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
