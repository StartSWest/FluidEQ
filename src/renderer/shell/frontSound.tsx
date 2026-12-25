/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useRef } from 'react';
import {
  useLiveAudioCapture,
  useLiveAudioControl,
  useLiveAudioFrames,
  useLiveAudioFrameSelector,
} from '../audio/LiveAudioContext';
import { LEVEL_FLOOR_DB } from '../graph/outputLevel';
import { startReader } from '../device/deviceEars';
import type { TDeviceEar } from '../device/devicePiece';
import { useDeviceReader } from '../device/deviceStage';
import type { IFrontSound } from '../device/readers/frontLevels';

/** The left column and the title bar's wave, by the names a theme's go by. */
export const FRONT_COLUMN = 'front-column' satisfies TDeviceEar;
export const FRONT_WAVE = 'front-wave' satisfies TDeviceEar;

/**
 * The output for a part of the window's frame drawn by a theme, and whether
 * it has anything to move for. Lit by the capture and not by the DSP rack:
 * the meter and the wave live with the rack off and under Equalizer APO.
 *
 * It sounds until the held peak has come down, not until the last sample: a
 * meter that stopped with the music would leave its bars in the air.
 */
export const useFrontSound = (): {
  sound: IFrontSound;
  isSounding: boolean;
} => {
  useLiveAudioCapture();
  const frames = useLiveAudioFrames();
  const { readFrame, isPaused } = useLiveAudioControl();
  const read = useRef(readFrame);
  read.current = readFrame;
  const isHeard = useLiveAudioFrameSelector(({ outputLevels }) =>
    outputLevels.some(({ peakDb }) => peakDb > LEVEL_FLOOR_DB),
  );
  const sound = useMemo<IFrontSound>(
    () => ({ frame: () => read.current(), published: frames.read }),
    [frames],
  );
  return { sound, isSounding: isHeard && !isPaused };
};

/**
 * The part's readings, handed to its device: it stands inside its panel. One
 * reader for every device the part is worn with: what it has heard is the
 * music's, and begun again with each theme the wave's last four seconds were
 * empty at every change of the show.
 */
export const FrontReadings = ({
  ear,
  sound,
}: {
  ear: TDeviceEar;
  sound: IFrontSound;
}) => {
  const reader = useMemo(() => startReader(ear, sound), [ear, sound]);
  useDeviceReader(() => reader);
  return undefined;
};
