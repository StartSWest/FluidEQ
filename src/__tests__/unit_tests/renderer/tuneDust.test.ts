/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { SOUND_BAND_HZ } from 'common/soundChat/soundChat';
import {
  SMART_MOST_CUT_DB,
  SMART_STRENGTH,
} from 'common/smartPreset/smartPreset';
import {
  beginTuneDust,
  endTuneDust,
  heardTuneDust,
  holdTuneDust,
  isTuneDustDrawn,
  readTuneDust,
  settleTuneDust,
  tuneDustOf,
  tuneDustOnGraph,
  whenTuneDustArrived,
} from 'renderer/soundChat/tuneDust';
import {
  endSmartEqPreview,
  startSmartEqPreview,
} from 'renderer/utils/smartEqPreview';

/**
 * A record measured for a preset, as the graph's points draw it: what they
 * gather onto, how sure each range is, and who the graph belongs to.
 */

/** A record on the balance, `topDb` more from 5 kHz up. */
const spectrum = (topDb: number): number[] =>
  SOUND_BAND_HZ.map((hz) => -30 - Math.log10(hz) + (hz >= 5000 ? topDb : 0));

/** The third octave nearest `hz`. */
const at = (hz: number): number =>
  SOUND_BAND_HZ.reduce(
    (best, centre, band) =>
      Math.abs(Math.log(centre / hz)) <
      Math.abs(Math.log(SOUND_BAND_HZ[best] / hz))
        ? band
        : best,
    0,
  );
const FLAT = (frequencies: Float64Array, into: Float64Array) => {
  into.fill(1.5, 0, frequencies.length);
};

afterEach(() => {
  endTuneDust();
  endSmartEqPreview();
});

describe('what the points gather onto', () => {
  it('is nothing where too little of the record was heard', () => {
    const silence = SOUND_BAND_HZ.map(() => -120);
    expect(tuneDustOf(silence, 0.5, undefined)).toBeUndefined();
  });

  it('turns an excess into a cut at the preset’s own strength, and no deeper than it cuts', () => {
    const mild = tuneDustOf(spectrum(2), 1, undefined);
    const wild = tuneDustOf(spectrum(30), 1, undefined);
    expect(mild?.wantedDb[at(8000)]).toBeCloseTo(-2 * SMART_STRENGTH, 1);
    expect(wild?.wantedDb[at(8000)]).toBe(-SMART_MOST_CUT_DB);
    // The middle of the record is on the balance: left where it is.
    expect(mild?.wantedDb[at(1000)]).toBeCloseTo(0, 1);
  });

  it('is surer of a range the more has been read, and less where the last piece still moved it', () => {
    const early = tuneDustOf(spectrum(2), 0.2, undefined);
    const steady = tuneDustOf(spectrum(2), 0.8, early?.wantedDb);
    const moved = tuneDustOf(spectrum(5), 0.8, early?.wantedDb);
    const top = at(8000);
    const middle = at(1000);
    expect(steady?.ranges[top].confidence).toBeGreaterThan(
      early?.ranges[top].confidence ?? 1,
    );
    expect(steady?.ranges[top].confidence).toBeCloseTo(0.8, 2);
    expect(moved?.ranges[top].confidence).toBeLessThan(
      steady?.ranges[top].confidence ?? 0,
    );
    // The middle did not move between the two: as sure as the steady read.
    expect(moved?.ranges[middle].confidence).toBeCloseTo(0.8, 2);
  });

  it('is never sure of a range that is not judged', () => {
    const heard = tuneDustOf(spectrum(2), 1, undefined);
    expect(heard?.ranges[at(20)].confidence).toBe(0);
    expect(heard?.ranges[at(20000)].confidence).toBe(0);
  });
});

describe('a measurement on the graph', () => {
  it('goes from loose points, to the record’s tone, to the preset’s curve, to its line', () => {
    expect(readTuneDust().phase).toBe('idle');
    beginTuneDust('smart');
    expect(readTuneDust()).toMatchObject({ phase: 'listening', share: 0 });
    expect(readTuneDust().curve).toBeUndefined();

    heardTuneDust(spectrum(4), 0.5);
    const forming = readTuneDust();
    const into = new Float64Array(2);
    forming.curve?.(Float64Array.of(1000, 8000), into);
    expect(into[0]).toBeCloseTo(0, 1);
    expect(into[1]).toBeCloseTo(-4 * SMART_STRENGTH, 1);
    expect(forming.share).toBe(0.5);

    settleTuneDust('smart', FLAT);
    expect(readTuneDust()).toMatchObject({ phase: 'settling', curve: FLAT });

    const { holdId } = readTuneDust();
    holdTuneDust('smart', FLAT);
    expect(readTuneDust()).toMatchObject({
      phase: 'held',
      holdId: holdId + 1,
    });

    endTuneDust();
    // The count of holds is kept, so the next one plays its arrival too.
    expect(readTuneDust()).toMatchObject({
      phase: 'idle',
      holdId: holdId + 1,
    });
  });

  it('takes nothing heard once the measuring is over', () => {
    beginTuneDust('smart');
    settleTuneDust('smart', FLAT);
    heardTuneDust(spectrum(9), 0.3);
    expect(readTuneDust()).toMatchObject({ curve: FLAT, share: 1 });
  });

  it('leaves the graph to Smart correction while that one measures', () => {
    const off = tuneDustOnGraph.subscribe(() => undefined);
    beginTuneDust('smart');
    expect(tuneDustOnGraph.read().phase).toBe('listening');
    expect(isTuneDustDrawn()).toBe(true);

    startSmartEqPreview();
    expect(tuneDustOnGraph.read().phase).toBe('idle');
    expect(isTuneDustDrawn()).toBe(false);
    // Its own measurement goes on underneath, and shows again after.
    expect(readTuneDust().phase).toBe('listening');
    endSmartEqPreview();
    expect(tuneDustOnGraph.read().phase).toBe('listening');
    off();
  });

  it('is drawn only while a graph on screen follows it', () => {
    beginTuneDust('smart');
    expect(isTuneDustDrawn()).toBe(false);
    const off = tuneDustOnGraph.subscribe(() => undefined);
    expect(isTuneDustDrawn()).toBe(true);
    off();
    expect(isTuneDustDrawn()).toBe(false);
  });
});

describe('waiting for the arrival to have played', () => {
  it('is told by the graph that drew it, once', () => {
    const off = tuneDustOnGraph.subscribe(() => undefined);
    const then = jest.fn();
    beginTuneDust('smart');
    holdTuneDust('smart', FLAT);
    whenTuneDustArrived(then);
    expect(then).not.toHaveBeenCalled();
    tuneDustOnGraph.arrived?.();
    tuneDustOnGraph.arrived?.();
    expect(then).toHaveBeenCalledTimes(1);
    off();
  });

  it('is never told where no graph was drawing it', () => {
    const then = jest.fn();
    beginTuneDust('smart');
    holdTuneDust('smart', FLAT);
    whenTuneDustArrived(then);
    tuneDustOnGraph.arrived?.();
    expect(then).not.toHaveBeenCalled();
  });

  it('is dropped when another measurement begins', () => {
    const off = tuneDustOnGraph.subscribe(() => undefined);
    const then = jest.fn();
    beginTuneDust('smart');
    holdTuneDust('smart', FLAT);
    whenTuneDustArrived(then);
    beginTuneDust('smart');
    tuneDustOnGraph.arrived?.();
    expect(then).not.toHaveBeenCalled();
    off();
  });
});
