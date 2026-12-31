/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch's tail duck, read as a hit lands. Part of `smoke-analysis.ts`.
 *
 * The duck lane is a stored value: a frame carries what the last block of audio
 * left in it, and an offline render is drained only once it is over. The smoke
 * used to read it after half a second of a song at a time, long after each kick
 * had gone, and saw 0.00 dB on a 3.1 and a 3.2 host alike with the duck
 * working. So here a kick lands 30 ms before the end of every half second
 * rendered, and every reading is a reading of a hit.
 *
 * On a signal of its own, so it needs neither a song nor ffmpeg. Silent: an
 * offline render, no endpoint opened.
 */
import path from 'path';
import { DspHostSupervisor } from '../../src/main/dspHost/supervisor';
import { IHostAnalysis } from '../../src/common/dsp/analysisWire';
import { NATIVE_DSP_PARAMETERS } from '../../src/common/dsp/nativeParameters';
import { DSP_DEFAULTS } from '../../src/common/dsp/chain';
import { encodeChainSettings } from '../../src/common/dsp/chainWire';
import { readFloatWav, writeFloatWav } from './preset-hearing';

/** The host's rate with no device open. */
const RATE = 48_000;
/** One render, and one reading of the lane. */
const SLICE = RATE / 2;
/** The first hit lands out of silence, each later one after another. */
const HITS = 4;
/** 30 ms before its slice ends, well inside the time the duck is at full. */
const LEAD = 1_440;

/** A 60 Hz kick landing `LEAD` frames before the end of each of the slices. */
const writeHits = (file: string): void => {
  const samples = new Float32Array(HITS * SLICE);
  for (let hit = 0; hit < HITS; hit += 1) {
    const onset = (hit + 1) * SLICE - LEAD;
    const end = Math.min(samples.length, onset + SLICE);
    for (let at = onset; at < end; at += 1) {
      const t = (at - onset) / RATE;
      samples[at] = 0.8 * Math.sin(2 * Math.PI * 60 * t) * Math.exp(-t / 0.035);
    }
  }
  writeFloatWav(file, { rate: RATE, channels: [samples, samples] });
};

const peakOf = (samples: Float32Array): number =>
  samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);

const must = async (command: Promise<boolean>, what: string) => {
  if (!(await command)) {
    throw new Error(`punch duck check: the host refused ${what}`);
  }
};

/**
 * What the lane reads at each hit, with Punch on or off, and the quietest
 * slice's peak. Each run is in a host of its own: the control starts from the
 * same silence as the run it controls, with nothing left over from it.
 */
const readHits = async (
  executablePath: string,
  hits: string,
  rendered: string,
  punch: boolean,
) => {
  /** Whoever is waiting for the next frame. */
  let waiting:
    | { resolve: (frame: IHostAnalysis) => void; reject: (gone: Error) => void }
    | undefined;
  const nextFrame = () =>
    new Promise<IHostAnalysis>((resolve, reject) => {
      waiting = { resolve, reject };
    });
  const host = new DspHostSupervisor({
    executablePath,
    expectedParameterCount: NATIVE_DSP_PARAMETERS.length,
    // A spectrum says the frame is from after new audio was processed. The host
    // also sends frames with none in them, and one of those is not a hit.
    onAnalysis: (analysis) => {
      if (Object.keys(analysis.spectra).length > 0) {
        waiting?.resolve(analysis);
      }
    },
    // A host that leaves sends no frame: fail the wait rather than hang on it.
    onStateChange: (state) => {
      if (state !== 'ready') {
        waiting?.reject(new Error(`punch duck check: the host is ${state}`));
      }
    },
  });

  if (!(await host.start())) {
    throw new Error('punch duck check: the host does not start');
  }
  await must(
    host.applyChain(
      encodeChainSettings({
        ...DSP_DEFAULTS,
        bassPunch: {
          ...DSP_DEFAULTS.bassPunch,
          enabled: punch,
          // The duck pulls down Punch's own tail, so there has to be one.
          bloomAmount: 1,
          duck: 1,
        },
      }),
    ),
    'the chain',
  );
  await must(host.loadDeck(0, hits), 'the hits');
  await must(host.setPlaying(true), 'to play');
  await must(host.setAnalysis(true), 'the analysis command');

  const ducks: number[] = [];
  let quietest = Infinity;
  for (let hit = 0; hit < HITS; hit += 1) {
    // Asked for before the render: its frame can arrive with the render's ack.
    const frame = nextFrame();
    // eslint-disable-next-line no-await-in-loop -- the deck plays on from one slice into the next.
    await must(host.renderToFile(SLICE, rendered), 'the render');
    // eslint-disable-next-line no-await-in-loop -- one reading for each slice.
    ducks.push((await frame).bassPunch.duckGainDb);
    quietest = Math.min(quietest, peakOf(readFloatWav(rendered).channels[0]));
  }
  await host.stop();
  return { ducks, quietest };
};

export const checkDuckAsHitsLand = async (
  executablePath: string,
  scratch: string,
  check: (condition: boolean, what: string) => void,
): Promise<void> => {
  const hits = path.join(scratch, 'hits.wav');
  const rendered = path.join(scratch, 'hits-out.wav');
  writeHits(hits);

  console.log('the duck, as each hit lands');
  const on = await readHits(executablePath, hits, rendered, true);
  const off = await readHits(executablePath, hits, rendered, false);

  const listed = (ducks: number[]) =>
    ducks.map((db) => db.toFixed(2)).join(' ');
  console.log(`       Punch on: ${listed(on.ducks)} dB at the hits`);
  console.log(`       Punch off: ${listed(off.ducks)} dB at the hits`);
  check(
    on.ducks.every((db) => db < -5),
    'Punch pulls the tail down as every hit lands',
  );
  // The control: the same hits and the same chain, with Punch off.
  check(off.quietest > 0.5, 'with Punch off the same hits are played');
  check(
    off.ducks.every((db) => db === 0),
    'and nothing is pulled down',
  );
};
