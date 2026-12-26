/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useRef, type ReactNode } from 'react';
import { VOICE_RANGES, type IVoiceSettings } from '../../common/dsp/voiceStage';
import type { IMicLowCutParts } from '../../common/micSound';
import DevicePicture from '../device/DevicePicture';
import { useDeviceControl, useDeviceDrag } from '../device/deviceStage';
import startMicLowCutReader from '../device/readers/micLowCut';
import { readDspSampleRate } from '../dsp/store';
import { lowCutTone } from './lowCutTone';

interface IMicLowCutDeviceProps {
  voice: IVoiceSettings;
  /** The three parts as the dials show them, switched off too. */
  shown: IMicLowCutParts;
  /** The card's switch: cut, shelf or pop guard on. */
  on: boolean;
  /** The engine answering on this mic. */
  live: boolean;
  onCut: (hz: number) => void;
  onCommit: () => void;
  /** The page's own picture, where no theme draws the card. */
  children: ReactNode;
}

/** Where a device's picture was pulled to, in Hz. */
const hzIn = (value: unknown): number | undefined => {
  const { hz } = (value ?? {}) as { hz?: unknown };
  return typeof hz === 'number' && Number.isFinite(hz) ? hz : undefined;
};

/**
 * The low cut's picture where a theme's device draws the page: the curve the
 * device is told, its readings, and the cut pulled along the device's own
 * picture. Among the card's children, because only there is the card's device
 * known.
 */
const MicLowCutDevice = ({
  voice,
  shown,
  on,
  live,
  onCut,
  onCommit,
  children,
}: IMicLowCutDeviceProps) => {
  const heard = useRef({ voice, on, live });
  heard.current = { voice, on, live };
  const { lowCutHz, proximityDb } = shown;
  const rate = readDspSampleRate();
  const tone = useMemo(
    () => lowCutTone({ lowCutHz, proximityDb }, rate),
    [lowCutHz, proximityDb, rate],
  );
  useDeviceControl('lowCut.tone', { value: tone });
  // Switched off, or with the shelf alone, there is no cut to take hold of.
  const canPull = on && voice.lowCutHz > 0;
  useDeviceDrag('curve', {
    onDrag: (value) => {
      const hz = hzIn(value);
      if (canPull && hz !== undefined) {
        const { min, max } = VOICE_RANGES.lowCutHz;
        onCut(Math.min(max, Math.max(min, Math.round(hz))));
      }
    },
    onEnd: () => {
      if (canPull) {
        onCommit();
      }
    },
  });
  return (
    <DevicePicture read={() => startMicLowCutReader(() => heard.current)}>
      {children}
    </DevicePicture>
  );
};

export default MicLowCutDevice;
