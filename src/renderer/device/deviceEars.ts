/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILiveAudioFrame } from '../audio/liveFrameStore';
import type { ILiveFrame } from '../graph/liveFrameReader';
import { CLIP_HOLD_MS, CLIP_RAIL_AMPLITUDE } from '../graph/liveSpectrumFrames';
import { LEVEL_FLOOR_DB, amplitudeToDb } from '../graph/outputLevel';
import type { TDeviceReader } from './deviceDesk';
import type { IDeviceFrame, TDeviceEar } from './devicePiece';
import startFrontColumnReader from './readers/frontColumn';
import type { IFrontSound } from './readers/frontLevels';
import startFrontWaveReader from './readers/frontWave';

/**
 * The readers of the parts that stand beside every page: the title bar's wave,
 * and the meters of the left column and of the output. The page starts one for
 * each (`FrontReadings`), and the device's own thread another while the page
 * is held (`devicePlayer.worker.ts`).
 */
const READERS: Readonly<
  Record<TDeviceEar, (sound: IFrontSound) => TDeviceReader>
> = {
  'front-wave': startFrontWaveReader,
  'front-column': startFrontColumnReader,
};

/** How long a reader has to listen before what it says of it is whole. */
const REMEMBERS_MS: Readonly<Record<string, number>> = { song: 4_300 };

export const startReader = (ear: TDeviceEar, sound: IFrontSound) =>
  READERS[ear](sound);

/** What the pump publishes (`liveCapturePump.ts`), of a moment heard here. */
const createPublished = () => {
  const clipUntilMs: number[] = [];
  return (frame: ILiveFrame, now: number): ILiveAudioFrame => {
    const outputLevels = frame.channelPeaks.map((peak, channel) => {
      if (peak >= CLIP_RAIL_AMPLITUDE) {
        clipUntilMs[channel] = now + CLIP_HOLD_MS;
      }
      return {
        levelDb: amplitudeToDb(peak),
        peakDb: amplitudeToDb(peak),
        isClipping: now < (clipUntilMs[channel] ?? 0),
      };
    });
    return {
      graphPoints: frame.graphPoints,
      points: frame.points,
      waveform: frame.waveform,
      isClipping: outputLevels.some(({ isClipping }) => isClipping),
      outputLevels,
    };
  };
};

const SILENT: ILiveAudioFrame = {
  graphPoints: [],
  points: [],
  waveform: [],
  isClipping: false,
  outputLevels: [0, 1].map(() => ({
    levelDb: LEVEL_FLOOR_DB,
    peakDb: LEVEL_FLOOR_DB,
    isClipping: false,
  })),
};

/** Said by the page alone until the channels' own line has (`channelLine.ts`). */
const TOLD_UNTIL_HEARD = ['channels', 'channelPeaks'];

export const startEar = (
  ear: TDeviceEar,
  channels?: IFrontSound['channels'],
) => {
  let heard: ILiveFrame | undefined;
  let published = SILENT;
  const publish = createPublished();
  const read = startReader(ear, {
    frame: () => heard,
    published: () => published,
    channels,
  });
  return (
    frame: ILiveFrame,
    now: number,
    /** How long it has been listening. */
    heardMs: number,
    /** What the page told last, which stands for what is not whole yet. */
    told: IDeviceFrame['r'],
  ): IDeviceFrame['r'] => {
    heard = frame;
    published = publish(frame, now);
    return Object.fromEntries([
      ...TOLD_UNTIL_HEARD.filter((name) => name in told).map((name) => [
        name,
        told[name],
      ]),
      ...Object.entries(read(now, true)).map(([name, reading]) => [
        name,
        heardMs < (REMEMBERS_MS[name] ?? 0) ? (told[name] ?? reading) : reading,
      ]),
    ]);
  };
};
