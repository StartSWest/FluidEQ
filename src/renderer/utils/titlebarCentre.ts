/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE WAVE STANDS IN THE MIDDLE OF THE WINDOW (Ivan, 2026-12-24: "I hate how
 * the top wave gets offcenter when is 125% [...] we need to find a way to make
 * it always centered").
 *
 * The bar's two ends share what the window has over, in equal halves, but no
 * end goes under what it holds: with the capsule, the creature and the
 * window's buttons on the right, that end was up to 200px the wider, and from
 * about 2300px down the wave stood that much to the left, and shorter.
 * So both ends are given the width of the wider one.
 *
 * That costs the wave the difference, and the bar pays for it in this order:
 * the places' words, which their glyphs and tooltips go on saying; the
 * creature; the name beside the logo, where it is the left end that is wide;
 * then the capsule's tools, which the actions menu takes in. The first step at
 * which the wave has the room asked of that step is the one that stands. In a
 * window too narrow for any of them the wave goes where the ends leave it
 * (`useTitlebarRoom`), as it always did.
 */

/** What the bar may let go of for the wave's sake, in this order. */
export const CENTRE_STEPS = ['words', 'pet', 'name', 'tools'] as const;
export type TCentreStep = (typeof CENTRE_STEPS)[number];

/** The widest the wave asks for (`App.scss`: `min(31vw, 420px)`). */
const FULL_WAVE_PX = 420;
const FULL_WAVE_SHARE = 0.31;
/** Under this the drawing says nothing, and the middle is not worth it. */
const LEAST_WAVE_PX = 200;
/** What the wave may give up for the tools to stay in sight. */
const LENT_WAVE_PX = 240;

/** What the bar says it has let go of, and how wide both ends stand. */
const ATTRIBUTE = 'data-centred';
const END = '--titlebar-end';

export const fullWaveWidth = (windowWidth: number): number =>
  Math.min(windowWidth * FULL_WAVE_SHARE, FULL_WAVE_PX);

/** The least the wave must be left for the bar to stop at a step. */
export const leastWaveAt = (
  step: TCentreStep | undefined,
  windowWidth: number,
): number => {
  const full = fullWaveWidth(windowWidth);
  if (step === undefined || step === 'words') {
    return full;
  }
  return Math.min(full, step === 'tools' ? LEAST_WAVE_PX : LENT_WAVE_PX);
};

export interface ITitlebarEnds {
  left: number;
  right: number;
}

/** What two equal ends leave for the wave between them, px. */
export const centredWave = (
  room: number,
  { left, right }: ITitlebarEnds,
): number => room - 2 * Math.max(left, right);

export interface ITitlebarCentre {
  /** Gives both ends back their own width, and the bar all it had let go. */
  release: () => void;
  /**
   * The words alone, before the bar settles what else it can hold: with them
   * in the way it gave up the name beside the logo at 1920, for a wave that
   * had all its width once they were glyphs.
   */
  spendWords: (ends: () => ITitlebarEnds) => void;
  /** Stands the wave in the middle; whether the tools left the bar for it. */
  settle: (ends: () => ITitlebarEnds) => boolean;
}

export const createTitlebarCentre = (bar: HTMLElement): ITitlebarCentre => {
  const release = () => {
    bar.removeAttribute(ATTRIBUTE);
    bar.style.removeProperty(END);
  };
  /** Between the bar's insets and its two gaps, px. */
  const room = () => {
    const style = getComputedStyle(bar);
    const px = (value: string) => Number.parseFloat(value) || 0;
    return (
      bar.clientWidth -
      px(style.paddingLeft) -
      px(style.paddingRight) -
      2 * px(style.columnGap)
    );
  };
  return {
    release,
    spendWords: (ends) => {
      if (
        centredWave(room(), ends()) < leastWaveAt(undefined, window.innerWidth)
      ) {
        bar.setAttribute(ATTRIBUTE, CENTRE_STEPS[0]);
      }
    },
    settle: (ends) => {
      const areWordsSpent = bar.hasAttribute(ATTRIBUTE);
      const gone: TCentreStep[] = areWordsSpent ? [CENTRE_STEPS[0]] : [];
      let step: TCentreStep | undefined = areWordsSpent
        ? CENTRE_STEPS[0]
        : undefined;
      let measured = ends();
      const next = CENTRE_STEPS.filter((one) => !gone.includes(one));
      while (
        centredWave(room(), measured) < leastWaveAt(step, window.innerWidth)
      ) {
        step = next.shift();
        if (step === undefined) {
          release();
          return false;
        }
        // The name goes only where it is what makes its end the wider one.
        if (step !== 'name' || measured.left > measured.right) {
          gone.push(step);
          bar.setAttribute(ATTRIBUTE, gone.join(' '));
          measured = ends();
        }
      }
      bar.style.setProperty(
        END,
        `${Math.ceil(Math.max(measured.left, measured.right))}px`,
      );
      return gone.includes('tools');
    },
  };
};
