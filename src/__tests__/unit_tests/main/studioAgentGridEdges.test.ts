/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What check_grid hears from the window and tells the Studio's AI about the
 * plot past the spectrum and the analyser slope (Ivan, 2026-12-09: "is the
 * agent taking into consideration all freq ranges and slopes?").
 *
 * The readings used to lose their heights and a case's own wave on the way
 * into main, so the AI's check judged the frequencies alone and called done
 * a scene Publish then held back. Each case stands beside its control.
 */

import readGridReadings from '../../../main/studioAgent/gridAnswer';
import { gridText } from '../../../main/studioAgent/gridTool';
import {
  GRID_CHECK_TONES,
  judgeGrid,
  spectrumU,
  type IGridCaseReading,
  type TGridRect,
} from '../../../common/sceneGridCheck';
import {
  BAND_DEPTH_DB,
  GRID_CHECK_LEVELS,
} from '../../../common/sceneGridHeights';
import type { IScenePack } from '../../../common/scenePacks';

const RECT: TGridRect = [0.1, 0.9, 0.1, 0.9];

const PACK = {
  id: 'edges',
  version: 1,
  graph: true,
  params: [],
} as unknown as IScenePack;

/** A case on every line and every height, its strips and slope as given. */
const caseOf = (
  part: Partial<IGridCaseReading> = {},
  litAt: (hz: number) => number = (hz) => spectrumU(hz),
): IGridCaseReading => ({
  shape: 'graph',
  range: [10, 20000],
  spectrumRect: RECT,
  tones: GRID_CHECK_TONES.map((hz) => ({
    hz,
    lit: { x: RECT[0] + (RECT[1] - RECT[0]) * litAt(hz), width: 0.004 },
  })),
  levels: GRID_CHECK_LEVELS.map((db) => ({
    db,
    reach: RECT[2] + (RECT[3] - RECT[2]) * (1 + db / BAND_DEPTH_DB),
  })),
  edges: [{ side: 'low', covered: 1 }],
  ...part,
});

describe('the readings as main takes them from the window', () => {
  it("keeps the heights, the strips, a case's wave and its slope", () => {
    const sent = [
      caseOf({ wave: { height: 0.5, position: 0 } }),
      { ...caseOf({ edges: undefined }), slope: 4.5, levels: undefined },
    ];
    const read = readGridReadings(JSON.parse(JSON.stringify(sent)));
    expect(read).toEqual(
      sent.map((reading) => JSON.parse(JSON.stringify(reading))),
    );
    expect(read?.[0].levels).toHaveLength(GRID_CHECK_LEVELS.length);
    expect(read?.[0].edges).toEqual([{ side: 'low', covered: 1 }]);
    expect(read?.[1].slope).toBe(4.5);
  });

  it('refuses a case whose new parts are malformed, as it refuses a bad tone', () => {
    const bad = (part: Record<string, unknown>) =>
      readGridReadings([{ ...caseOf(), ...part }]);
    expect(bad({ edges: [{ side: 'middle', covered: 1 }] })).toBeUndefined();
    expect(bad({ edges: [{ side: 'low', covered: 1.5 }] })).toBeUndefined();
    expect(bad({ levels: [{ db: 'loud' }] })).toBeUndefined();
    expect(bad({ wave: { height: 'full' } })).toBeUndefined();
    expect(bad({ slope: 'steep' })).toBeUndefined();
    // The control: the same case whole is read.
    expect(bad({})).toHaveLength(1);
  });

  it('judges what Publish judges: a scene off its heights fails in main too', () => {
    const low = caseOf({
      levels: GRID_CHECK_LEVELS.map((db) => ({
        db,
        reach: RECT[2] + (RECT[3] - RECT[2]) * (1 + (db - 6) / BAND_DEPTH_DB),
      })),
    });
    const read = readGridReadings(JSON.parse(JSON.stringify([low])));
    expect(read && judgeGrid(read).ok).toBe(false);
    expect(judgeGrid([caseOf()]).ok).toBe(true);
  });
});

describe('what check_grid tells the AI', () => {
  it('names a scene that stops at 20 Hz, where, and how to carry it on', () => {
    const text = gridText(
      judgeGrid([caseOf({ edges: [{ side: 'low', covered: 0.06 }] })]),
      PACK,
    );
    expect(text).toContain('check_grid FAILS in 1 of 1 places');
    expect(text).toContain(
      'STOPS AT 20 Hz - only 6% of the 10 Hz-20 Hz strip left of the band moves with the music (50% needed)',
    );
    // The real music out there, never the edge carried on.
    expect(text).toContain('read uSpectrumFull there');
    expect(text).not.toContain('u clamped into 0..1');
    expect(text).not.toContain('Right with the analyser slope off');
  });

  it('says the slope is to blame only when the flat places pass', () => {
    // Every tone under the slope lit a third of an octave right.
    const tipped = caseOf(
      { slope: 4.5, levels: undefined, edges: undefined },
      (hz) => spectrumU(hz) + 1 / 30,
    );
    const text = gridText(judgeGrid([caseOf(), tipped]), PACK);
    expect(text).toContain('with the analyser slope at 4.5 dB an octave');
    expect(text).toContain(
      'Right with the analyser slope off and wrong with it on',
    );
    // The control: off everywhere, the slope is not singled out.
    const both = gridText(
      judgeGrid([caseOf({}, (hz) => spectrumU(hz) + 1 / 30), tipped]),
      PACK,
    );
    expect(both).not.toContain('Right with the analyser slope off');
  });

  it("says a pass reached the plot's ends and held with the slope on", () => {
    const text = gridText(
      judgeGrid([
        caseOf(),
        caseOf({ slope: 4.5, levels: undefined, edges: undefined }),
      ]),
      PACK,
    );
    expect(text).toContain('check_grid PASSES');
    expect(text).toContain('with the analyser slope on');
    expect(text).toContain(
      "carried on past 20 Hz and 20 kHz to the plot's ends",
    );
  });
});
