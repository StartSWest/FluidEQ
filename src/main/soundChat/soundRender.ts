/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IDspSettings, IEqSettings } from '../../common/dsp/chain';
import { DSP_DEFAULTS } from '../../common/dsp/chain';
import {
  appendPresetTone,
  encodeChainSettings,
} from '../../common/dsp/chainWire';
import type { FilterTypeEnum } from '../../common/constants';
import { NATIVE_DSP_PARAMETERS } from '../../common/dsp/nativeParameters';
import type { ISoundFigures } from '../../common/soundChat/soundChat';
import createCurvePlayer from '../../common/soundChat/soundCurve';
import { createSoundMeter } from '../../common/soundChat/soundMeter';
import { findDspHostExecutable } from '../dspHost/hostPath';
import { DspHostSupervisor } from '../dspHost/supervisor';

/**
 * A song of the member's Library measured without being heard: decoded and,
 * where a profile is given, run through the rack by a DSP host of its own -
 * never the one that is playing - a few seconds at a time into a file that
 * is read, measured and thrown away. The way the presets FluidEQ ships were
 * tuned (`smoke-presets.ts`), from inside the app.
 *
 * One measurement at a time: each is a host's worth of work, and the sound
 * chat asks for them one after another.
 */

/** Seconds of sound a piece holds: what the host renders into one file. */
const PIECE_SECONDS = 10;
/** The host renders at this rate with no output open. */
const HOST_RATE = 48_000;
/** A measurement reads this much of a song at most. */
export const SOUND_MEASURE_MOST_SECONDS = 8 * 60;

export interface ISoundRenderAsk {
  file: string;
  /** Where in the song to begin, and how much of it to read. */
  from: number;
  seconds: number;
  /** The profile to play it through; none measures the song itself. */
  through?: { settings: IDspSettings; curve?: IEqSettings };
  signal: AbortSignal;
  /**
   * After each piece: how many are read, and the third-octave spectrum of
   * everything read so far, for whoever draws the measurement forming.
   */
  onProgress?: (done: number, total: number, spectrumDb: number[]) => void;
}

export type TSoundRendered =
  | { ok: true; figures: ISoundFigures }
  | { ok: false; reason: 'no-host' | 'unreadable' | 'cancelled' | 'failed' };

const readFloatWav = (
  file: string,
): { rate: number; channels: Float32Array[] } | undefined => {
  const bytes = fs.readFileSync(file);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 12;
  let format = 0;
  let channelCount = 0;
  let rate = 0;
  let bits = 0;
  while (at + 8 <= bytes.length) {
    const id = bytes.toString('ascii', at, at + 4);
    const size = view.getUint32(at + 4, true);
    if (id === 'fmt ') {
      format = view.getUint16(at + 8, true);
      channelCount = view.getUint16(at + 10, true);
      rate = view.getUint32(at + 12, true);
      bits = view.getUint16(at + 22, true);
    } else if (id === 'data') {
      if (format !== 3 || bits !== 32 || channelCount < 1) {
        return undefined;
      }
      const start = at + 8;
      const frames = Math.floor(
        Math.min(size, bytes.length - start) / (4 * channelCount),
      );
      const channels = Array.from(
        { length: channelCount },
        () => new Float32Array(frames),
      );
      for (let frame = 0; frame < frames; frame += 1) {
        for (let channel = 0; channel < channelCount; channel += 1) {
          channels[channel][frame] = view.getFloat32(
            start + (frame * channelCount + channel) * 4,
            true,
          );
        }
      }
      return { rate, channels };
    }
    at += 8 + size + (size % 2);
  }
  return undefined;
};

/**
 * Where the sound in a piece ends: one past its last sample above
 * -120 dBFS, which is digital silence or the rack's own floor. 0 for a
 * piece with nothing in it.
 */
const soundEnds = (samples: Float32Array): number => {
  let at = samples.length;
  while (at > 0 && Math.abs(samples[at - 1]) < 1e-6) {
    at -= 1;
  }
  return at;
};

/** The rack switched off: the song as its file holds it. */
const DRY_LINE = encodeChainSettings({ ...DSP_DEFAULTS, enabled: false });

const lineOf = (through: ISoundRenderAsk['through']): number[] => {
  if (!through) {
    return DRY_LINE;
  }
  const bands = (through.curve?.enabled ? through.curve.bands : [])
    .filter((band) => band.enabled && !band.dynamic)
    .map((band) => ({
      type: band.type as FilterTypeEnum,
      frequency: band.frequency,
      gain: band.gainDb,
      quality: band.quality,
    }));
  // The Maximizer limits through the curve, as it does where it plays.
  return appendPresetTone(
    encodeChainSettings(through.settings),
    bands.length > 0 ? { bands, matched: false } : undefined,
  );
};

export const createSoundRender = (logger?: { warn(message: string): void }) => {
  let host: DspHostSupervisor | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  const hostNow = async (): Promise<DspHostSupervisor | undefined> => {
    if (host) {
      return host;
    }
    const executablePath = findDspHostExecutable();
    if (!executablePath) {
      return undefined;
    }
    const made = new DspHostSupervisor({
      executablePath,
      expectedParameterCount: NATIVE_DSP_PARAMETERS.length,
    });
    if (!(await made.start())) {
      await made.stop();
      return undefined;
    }
    host = made;
    return made;
  };

  const render = async (ask: ISoundRenderAsk): Promise<TSoundRendered> => {
    const running = await hostNow();
    if (!running) {
      return { ok: false, reason: 'no-host' };
    }
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-measure-'));
    const piece = path.join(scratch, 'piece.wav');
    try {
      if (
        !(await running.loadDeck(0, ask.file)) ||
        !(await running.setPlaying(true)) ||
        !(await running.applyChain(lineOf(ask.through))) ||
        !(await running.seekDeck(0, Math.max(0, ask.from))) ||
        !(await running.setTrackGains(0, 0, true))
      ) {
        return { ok: false, reason: 'unreadable' };
      }
      const pieces = Math.max(1, Math.ceil(ask.seconds / PIECE_SECONDS));
      let meter: ReturnType<typeof createSoundMeter> | undefined;
      let play: ReturnType<typeof createCurvePlayer> | undefined;
      let heard = false;
      for (let index = 0; index < pieces; index += 1) {
        if (ask.signal.aborted) {
          return { ok: false, reason: 'cancelled' };
        }
        // Each piece carries on where the one before ended: the host's
        // playhead moves with what it renders.
        // eslint-disable-next-line no-await-in-loop -- one piece after another, in order, is the measurement
        if (!(await running.renderToFile(HOST_RATE * PIECE_SECONDS, piece))) {
          return { ok: false, reason: 'failed' };
        }
        const audio = readFloatWav(piece);
        if (!audio) {
          return { ok: false, reason: 'failed' };
        }
        const pair = audio.channels.slice(0, 2);
        // Past the song's end the host renders silence, and a song whose
        // length the Library does not know is asked for more than it has.
        // A piece that goes quiet in its first half and stays so is the
        // end: measured up to its last sound and no further, so the
        // spectrum is the song's and not the song's and a silence's. A 30 s
        // tone asked for 60 s read 40 s until the piece's own few
        // milliseconds of tail stopped counting as a piece of song.
        const sounding = Math.max(...pair.map(soundEnds));
        const ended = heard && sounding < pair[0].length / 2;
        heard = heard || sounding > 0;
        const part = ended
          ? pair.map((samples) => samples.subarray(0, sounding))
          : pair;
        meter = meter ?? createSoundMeter(audio.rate, part.length);
        play =
          play ??
          createCurvePlayer(ask.through?.curve, audio.rate, part.length);
        play(part);
        meter.push(part);
        if (ended) {
          ask.onProgress?.(pieces, pieces, meter.figures().spectrumDb);
          break;
        }
        ask.onProgress?.(index + 1, pieces, meter.figures().spectrumDb);
      }
      return meter
        ? { ok: true, figures: meter.figures() }
        : { ok: false, reason: 'failed' };
    } catch (error) {
      logger?.warn(`The sound chat could not measure a song: ${String(error)}`);
      return { ok: false, reason: 'failed' };
    } finally {
      try {
        await running.unloadDeck(0);
      } catch {
        // The host went away; the next measurement starts another.
      }
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  };

  return {
    /** One measurement, after any already asked for. */
    render: (ask: ISoundRenderAsk): Promise<TSoundRendered> => {
      const next = queue.then(() => render(ask));
      queue = next.catch(() => undefined);
      return next;
    },
    /** The measuring host ended: a reply is over, or FluidEQ is quitting. */
    stop: async () => {
      const running = host;
      host = undefined;
      await queue.catch(() => undefined);
      await running?.stop();
    },
  };
};

export type TSoundRender = ReturnType<typeof createSoundRender>;
