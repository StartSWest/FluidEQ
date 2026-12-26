/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useState } from 'react';
import { NO_GAIN_FILTER_TYPES } from '../../common/constants';
import type { IEqBandSettings, IEqSettings } from '../../common/dsp/chain';
import { useDeviceControl, useDeviceDrag } from '../device/deviceStage';
import { eqTone } from './eqTone';
import useDspEqWidth from './useDspEqWidth';

/** The threshold's line on a device's picture, by the name it answers with. */
const THRESHOLD = 'threshold';

/** What a hand is on, as the device names it: a band, its threshold, nothing. */
const nameOf = (part: unknown): string | undefined => {
  const { id } = (part ?? {}) as { id?: unknown };
  return typeof id === 'string' ? id : undefined;
};

const bandOf = (part: unknown): number => {
  const [, index] = /^band\.(\d+)$/.exec(nameOf(part) ?? '') ?? [];
  return index === undefined ? -1 : Number(index);
};

const figureIn = (value: unknown, name: string): number | undefined => {
  const figure = ((value ?? {}) as Record<string, unknown>)[name];
  return typeof figure === 'number' && Number.isFinite(figure)
    ? figure
    : undefined;
};

/** Where a band was pulled to: a shape with no gain takes the frequency alone. */
const pulledTo = (
  value: unknown,
  { type }: IEqBandSettings,
): Partial<IEqBandSettings> => {
  const hz = figureIn(value, 'hz');
  const db = NO_GAIN_FILTER_TYPES.some((flat) => flat === type)
    ? undefined
    : figureIn(value, 'db');
  return {
    ...(hz === undefined ? {} : { frequency: Math.round(hz) }),
    ...(db === undefined ? {} : { gainDb: db }),
  };
};

interface IDspEqDeviceProps {
  eq: IEqSettings;
  sampleRate: number;
  matched: boolean;
  /** The band in hand, -1 for none, and the one its controls still show. */
  active: number;
  shown: number;
  onSelect: (index: number) => void;
  onPatch: (index: number, next: Partial<IEqBandSettings>) => void;
  onCommit: () => void;
}

/**
 * What no control of the Equaliser's page says of itself to a theme's device
 * (its curve, its bands, which of them is in hand), and the bands and the
 * threshold worked on the device's own picture, as they are on FluidEQ's
 * graph (`DspEqGraph.tsx`).
 */
const DspEqDevice = ({
  eq,
  sampleRate,
  matched,
  active,
  shown,
  onSelect,
  onPatch,
  onCommit,
}: IDspEqDeviceProps) => {
  /** What is being pulled, for the device to draw it held. */
  const [held, setHeld] = useState<string>();
  const tone = useMemo(
    () => eqTone(eq, sampleRate, matched),
    [eq, matched, sampleRate],
  );
  useDeviceControl('curve.tone', { value: tone });
  useDeviceControl('curve', { value: held });
  useDeviceControl('band.pick', { value: active });
  useDeviceControl('band.last', { value: shown });
  const width = useDspEqWidth({
    eq,
    sampleRate,
    matched,
    active,
    onPatch,
    onCommit,
  });

  const drag = {
    takes: 'id' as const,
    onTake: (part: unknown) => {
      setHeld(nameOf(part));
      // A grip of the width is the band in hand's own, and keeps it there.
      if (width.take(nameOf(part))) {
        return;
      }
      // Nothing under the hand lets go of the band, as an empty place of the
      // graph does; the threshold's line belongs to the one in hand.
      if (nameOf(part) !== THRESHOLD) {
        onSelect(bandOf(part));
      }
    },
    onDrag: (value: unknown, part: unknown, isFine: boolean) => {
      width.pull(figureIn(value, 'hz'), isFine);
      if (nameOf(part) === THRESHOLD) {
        const thresholdDb = figureIn(value, 'thresholdDb');
        if (thresholdDb !== undefined && active >= 0) {
          onPatch(active, { thresholdDb });
        }
        return;
      }
      const index = bandOf(part);
      const band = eq.bands[index];
      // Switched off, a band's dials are still, and so is the band.
      if (band?.enabled) {
        onPatch(index, pulledTo(value, band));
      }
    },
    onEnd: () => {
      setHeld(undefined);
      width.letGo();
      onCommit();
    },
    onDouble: (part: unknown) => width.home(nameOf(part)),
    onNotch: width.notch,
  };
  useDeviceDrag('curve', drag);
  // Where a theme has them: a console's faders, a pad's own knob.
  useDeviceDrag('curve.fader', drag);
  useDeviceDrag('band.turn', drag);
  return width.keys;
};

export default DspEqDevice;
