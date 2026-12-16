/** @jest-environment jsdom */

import * as editLook from '../../../renderer/components/featureTour/live27/EditLookLive';
import * as pages from '../../../renderer/components/featureTour/live27/EveryPageLive';
import * as favourites from '../../../renderer/components/featureTour/live27/FavouritesLive';
import * as gaming from '../../../renderer/components/featureTour/live27/GamingShareLive';
import * as grid from '../../../renderer/components/featureTour/live27/GridLive';
import * as ideas from '../../../renderer/components/featureTour/live27/IdeasLive';
import * as knobEq from '../../../renderer/components/featureTour/live27/KnobEqLive';
import * as library from '../../../renderer/components/featureTour/live27/LibraryMenusLive';
import * as mic from '../../../renderer/components/featureTour/live27/MicAroundLive';
import * as output from '../../../renderer/components/featureTour/live27/OutputLive';
import * as record from '../../../renderer/components/featureTour/live27/RecordLive';
import * as saturation from '../../../renderer/components/featureTour/live27/SaturationLive';
import * as smart from '../../../renderer/components/featureTour/live27/SmartEqLive';
import * as studio from '../../../renderer/components/featureTour/live27/StudioLive';
import * as tune from '../../../renderer/components/featureTour/live27/TuneLive';
import {
  pointRange,
  pointSeconds,
  walkClock,
  type IWalkShot,
} from '../../../renderer/components/featureTour/walk/walkShots';

const WALKS: readonly (readonly [string, readonly IWalkShot[], number])[] = [
  ['tune', tune.TUNE_SHOTS, tune.TUNE_STILL],
  ['record', record.RECORD_SHOTS, record.RECORD_STILL],
  ['smart', smart.SMART_SHOTS, smart.SMART_STILL],
  ['pages', pages.PAGES_SHOTS, pages.PAGES_STILL],
  ['knobEq', knobEq.KNOB_EQ_SHOTS, knobEq.KNOB_EQ_STILL],
  ['saturation', saturation.SATURATION_SHOTS, saturation.SATURATION_STILL],
  ['gaming', gaming.GAMING_SHOTS, gaming.GAMING_STILL],
  ['output', output.OUTPUT_SHOTS, output.OUTPUT_STILL],
  ['mic', mic.MIC_SHOTS, mic.MIC_STILL],
  ['library', library.LIBRARY_SHOTS, library.LIBRARY_STILL],
  ['grid', grid.GRID_SHOTS, grid.GRID_STILL],
  ['editLook', editLook.EDIT_LOOK_SHOTS, editLook.EDIT_LOOK_STILL],
  ['ideas', ideas.IDEAS_SHOTS, ideas.IDEAS_STILL],
  ['favourites', favourites.FAVOURITES_SHOTS, favourites.FAVOURITES_STILL],
  ['studio', studio.STUDIO_SHOTS, studio.STUDIO_STILL],
];

describe('2.7’s walks', () => {
  it.each(WALKS)('%s tells its three steps in order', (_name, shots) => {
    const points = shots.map(({ point }) => point);
    expect([...new Set(points)]).toEqual([1, 2, 3]);
    expect([...points].sort((a, b) => a - b)).toEqual(points);
    // Each long enough to be read, and the last thing seen is not the first.
    shots.forEach(({ seconds }) => expect(seconds).toBeGreaterThan(1));
  });

  it.each(WALKS)(
    '%s stands still on one of its moments',
    (_n, shots, still) => {
      expect(shots[still]).toBeDefined();
    },
  );

  it('counts a point’s moments together, and where each begins', () => {
    const shots: IWalkShot[] = [
      { point: 1, seconds: 2 },
      { point: 2, seconds: 3 },
      { point: 2, seconds: 1 },
      { point: 3, seconds: 4 },
    ];
    expect(walkClock(shots)).toEqual({ starts: [0, 2, 5, 6], total: 10 });
    expect(pointSeconds(shots, 2)).toBe(4);
    expect(pointRange(shots, 2)).toEqual([1, 2]);
  });
});
