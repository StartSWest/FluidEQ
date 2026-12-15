/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import {
  useLiveAudioCapture,
  useLiveAudioFrameListener,
} from '../audio/LiveAudioContext';
import type { IChartPointData } from '../graph/ChartController';
import { getEaseFactor } from '../../common/smoothing';
import { getBandLevelExact, stepBandLevel } from '../utils/bandLevel';

interface IBand {
  /** The band's lit core (`.range__glow`), whose opacity is the level. */
  element: HTMLElement;
  frequency: number;
  /** What it was last told; -1 until it has been told anything. */
  published: number;
  /** The level as it eases towards the music (`RISE_MS`, `FALL_MS`). */
  shown: number;
}

/**
 * How fast a band's light follows its music: quick up, so a beat still lands
 * on its band, and slow down, so the light settles back instead of snapping
 * off (Ivan, 2026-12-14: "make sure in all cases the meters that showcase
 * the music inside the sliders to be more soft smooth less blinky so it
 * doesn't cause eye strain"). A band's slice swings fifteen to twenty dB from
 * one frame to the next (`bandLevel.ts`), and written straight, a third to a
 * half of its light came and went thirty times a second. Half-lives, as a
 * meter's needle moves: half the way up in 60 ms, half the way down in
 * 380. Eased in JavaScript, still written in `LEVEL_STEPS`, so the work
 * stays the stepped writes it was; a CSS fade between them cost the page a
 * fifth of its main thread (`RangeInput.scss`).
 */
const RISE_MS = 60;
const FALL_MS = 380;

/**
 * Each band's slider lit by its own frequency (Ivan, 2026-09-26: "no need
 * for the meters next to slider just blink the freq inside the slider").
 *
 * Every band's lit core (`.range__glow`) is given the music at its frequency
 * (`getBandLevel`) as its opacity. It used to be written only in euphoria,
 * for a glow round the track; it is the sliders' own now, so it is written
 * whenever the bands are on screen.
 *
 * On the core itself, not as `--band-level` on the band: a custom property
 * written on the band restyled everything in it - the slider, its scale,
 * its labels - each time the level stepped, about seventeen times a second
 * a band, where the core's own opacity restyles one empty element and the
 * compositor does the rest. Measured in the running window at 240 Hz
 * (2026-11-16), with music on the EQ page.
 *
 * Its own component for the reason `EuphoriaGlow` split its audio half out:
 * the live frame re-renders its subscriber about twenty times a second, and
 * this renders nothing, where the page that owns the bands renders a great
 * deal. The writes go straight to the elements, and only when a band's
 * stepped level changes.
 *
 * It holds the capture open while it is mounted, like anything else that
 * draws the live sound: the tracks are that drawing, whether or not the graph
 * above them is showing its trace.
 */
const BandLevels = ({
  row,
}: {
  /** The bands' row, once it is drawn. */
  row: HTMLElement | null;
}) => {
  useLiveAudioCapture();
  const bands = useRef<IBand[]>([]);

  // Read again whenever the row's bands change — one added or removed, a new
  // layout putting new elements where the old ones were with the same count,
  // or a band moved to another frequency, none of which a prop here would
  // say. Every level is forgotten with it, so the next frame writes all of
  // them: a band whose energy has not crossed a step since would otherwise
  // keep the value it was last told and sit unlit while its neighbours move.
  useEffect(() => {
    if (!row) {
      bands.current = [];
      return undefined;
    }
    const readRow = () => {
      bands.current = Array.from(
        row.querySelectorAll<HTMLElement>('.bandWrapper'),
      ).flatMap((band) => {
        const glow = band.querySelector<HTMLElement>('.range__glow');
        return glow
          ? [
              {
                element: glow,
                frequency: Number(band.dataset.frequency),
                published: -1,
                shown: 0,
              },
            ]
          : [];
      });
    };
    readRow();
    const watch = new MutationObserver(readRow);
    watch.observe(row, {
      childList: true,
      subtree: true,
      attributeFilter: ['data-frequency'],
    });
    return () => {
      watch.disconnect();
      bands.current.forEach(({ element }) =>
        element.style.removeProperty('opacity'),
      );
    };
  }, [row]);

  // Each frame handed straight here: as a render it was this component thirty
  // times a second, to write a style on the bands whose step changed.
  const lastPointsRef = useRef<IChartPointData[] | undefined>(undefined);
  const lastAtRef = useRef<number | undefined>(undefined);
  useLiveAudioFrameListener(({ graphPoints }) => {
    if (graphPoints === lastPointsRef.current) {
      return;
    }
    lastPointsRef.current = graphPoints;
    const now = performance.now();
    // The time this frame stands for, held to a fifth of a second: after a
    // pause the first frame eases from where the light was, not across it.
    const elapsed = Math.min(200, now - (lastAtRef.current ?? now));
    lastAtRef.current = now;
    // No spectrum is silence, or no capture: every core goes back to its
    // resting light rather than holding whatever the music was doing when
    // it stopped.
    const hasSpectrum = graphPoints.length > 0;
    for (let index = 0; index < bands.current.length; index += 1) {
      const band = bands.current[index];
      const target =
        hasSpectrum && Number.isFinite(band.frequency)
          ? getBandLevelExact(graphPoints, band.frequency)
          : 0;
      // Silence or no capture puts the light out at once: no further frame
      // may come to ease it down, and a half-lit band would stand there.
      band.shown = hasSpectrum
        ? band.shown +
          (target - band.shown) *
            getEaseFactor(elapsed, target > band.shown ? RISE_MS : FALL_MS)
        : 0;
      const level = stepBandLevel(band.shown);
      if (level !== band.published) {
        band.published = level;
        band.element.style.opacity = String(level);
      }
    }
  });

  return null;
};

export default BandLevels;
