/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { FilterTypeEnum } from '../../common/constants';
import type { IEqSettings } from '../../common/dsp/chain';
import { GenrePinMarks, type IGenrePinSpot } from '../graph/GenrePins';
import { biquadCoefficients, biquadMagnitudeDb } from './biquad';
import { dbToY, hzToX, MAX_HZ, MIN_HZ, toSpec } from './dspEqGraphScale';
import { genreNotesFor } from './genreNotesModel';

/**
 * The number's lift above its dot: past the 16px a band handle is grabbed
 * from, so a number never stands where a drag of the band on the same
 * frequency would begin.
 */
const BADGE_LIFT = 24;

/**
 * The plot's gain reach, from the canvas's own scale: a pin past it would
 * stand outside the box the line is drawn in.
 */
const EDGE_DB = 18;

/**
 * The curve's level at one frequency, worked out as the graph draws it: from
 * each band's coefficients at the rate it is built at (oversampled, unless
 * the curve is linear phase), the subsonic high pass in front.
 */
const curveDbAt = (
  eq: IEqSettings,
  hz: number,
  sampleRate: number,
  matched: boolean,
): number => {
  const designRate =
    eq.phase === 'linear'
      ? sampleRate
      : sampleRate * Math.max(1, eq.oversample);
  const bands = eq.bands.reduce(
    (sum, band) =>
      band.enabled
        ? sum +
          biquadMagnitudeDb(
            biquadCoefficients(
              toSpec(band),
              designRate,
              eq.model,
              eq.modelAmount,
              matched,
            ),
            hz,
            designRate,
          )
        : sum,
    0,
  );
  if (eq.subsonicHz <= 0) {
    return bands;
  }
  const subsonic = biquadCoefficients(
    {
      type: FilterTypeEnum.HPQ,
      frequency: eq.subsonicHz,
      gainDb: 0,
      quality: 0.707,
    },
    sampleRate,
  );
  return bands + biquadMagnitudeDb(subsonic, hz, sampleRate);
};

interface IDspCurveGenrePinsProps {
  /** The preset whose curve this is; only a genre's has notes and pins. */
  presetId: string | undefined;
  eq: IEqSettings;
  sampleRate: number;
  matched: boolean;
}

/**
 * A genre's numbered pins on the Curve card's graph, as the main graph puts
 * them on its Preset line (Ivan, 2026-12-03: the genre's information was on
 * the EQ page's curve and the Curve filter showed none). Each stands on the
 * line as it plays now, edits included, says what is there and why when
 * pointed at, and opens the genre's notes on a press.
 *
 * Over the canvas, sized to it by its own observer: the canvas draws in CSS
 * pixels from the same scale (`dspEqGraphScale.ts`), so the pins land on its
 * line at every width.
 */
const DspCurveGenrePins = ({
  presetId,
  eq,
  sampleRate,
  matched,
}: IDspCurveGenrePinsProps) => {
  const ref = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState<{ width: number; height: number }>();
  const notes = genreNotesFor(presetId);
  const hasNotes = notes !== undefined;

  useEffect(() => {
    const svg = ref.current;
    if (!svg || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox((was) =>
        was?.width === width && was.height === height ? was : { width, height },
      );
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [hasNotes]);

  if (!presetId || !notes) {
    return null;
  }
  const pins: IGenrePinSpot[] = box
    ? notes.note.pins
        .filter((hz) => hz >= MIN_HZ && hz <= MAX_HZ)
        .map((hz) => {
          const db = curveDbAt(eq, hz, sampleRate, matched);
          return {
            hz,
            index: notes.note.pins.indexOf(hz),
            db,
            x: hzToX(hz, box.width),
            y: dbToY(Math.max(-EDGE_DB, Math.min(EDGE_DB, db)), box.height),
          };
        })
    : [];

  return (
    <svg ref={ref} className="dsp-curve-pins" aria-hidden={pins.length === 0}>
      {pins.length > 0 && (
        <GenrePinMarks
          presetId={presetId}
          notes={notes}
          pins={pins}
          badgeLift={BADGE_LIFT}
        />
      )}
    </svg>
  );
};

export default DspCurveGenrePins;
