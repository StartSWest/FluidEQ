/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A preset names every filter it runs, on its tile and in its notes. Which
 * filters there are is read off the rack's defaults, not off the list under
 * test: Dialogue, the Knob EQ and Dynamics each joined the rack without
 * joining that list, and Movie kept quiet about the first. A filter added
 * later and left out fails here.
 */

import { DSP_DEFAULTS, clampDspSettings } from 'common/dsp/chain';
import { DSP_PRESETS } from 'common/dsp/presets';
import { translate } from 'common/i18n';
import type { TranslationKey } from 'common/i18n/en';
import {
  dspPresetCatalog,
  dspPresetHint,
  dspPresetStages,
} from 'renderer/dsp/dspPresetCatalog';
import { presetStageRows } from 'renderer/dsp/presetStageRows';
import { DSP_SECTIONS, PRESET_RUN_STAGES } from 'renderer/dsp/sections';
import { rackStageNames } from 'renderer/eq/ownPresets/share/presetShareText';

const t = (key: TranslationKey, vars?: Record<string, string | number>) =>
  translate('en', key, vars);

/** Shape no sound of their own: a transition, and which channels are run. */
const NO_FILTER = ['crossfade', 'surround'];

const STAGES = Object.entries(DSP_DEFAULTS)
  .filter(
    ([name, stage]) =>
      typeof stage === 'object' && stage !== null && !NO_FILTER.includes(name),
  )
  .map(([name]) => name);

const switched = (name: string, on: boolean) =>
  name === 'normalizer'
    ? { ...DSP_DEFAULTS.normalizer, mode: on ? 'truePeak' : 'off' }
    : { ...Reflect.get(DSP_DEFAULTS, name), enabled: on };

/** A rack running the named stages and no other. */
const rackOf = (...running: string[]) =>
  clampDspSettings({
    ...DSP_DEFAULTS,
    enabled: true,
    ...Object.fromEntries(
      STAGES.map((name) => [name, switched(name, running.includes(name))]),
    ),
  });

const ownPreset = (...running: string[]) => ({
  id: 'user-chain:mine',
  name: 'Mine',
  settings: rackOf(...running),
});

const factory = (id: string) => {
  const found = dspPresetCatalog(t).find((preset) => preset.id === id);
  if (!found) {
    throw new Error(`No preset ${id}`);
  }
  return found;
};

it('lists every stage the rack holds, once', () => {
  expect(PRESET_RUN_STAGES.map(({ id }) => id).sort()).toEqual(
    [...STAGES].sort(),
  );
  expect(STAGES).toEqual(
    expect.arrayContaining(['dialogue', 'knobEq', 'dynamics']),
  );
});

it.each(STAGES)('names %s, and it alone, when a preset runs it', (stage) => {
  const names = dspPresetStages(ownPreset(stage), t);
  expect(names).toHaveLength(1);
  const rows = presetStageRows(ownPreset(stage), t);
  expect(rows.map(({ key }) => key)).toEqual([stage]);
  expect(rows.map(({ title }) => title)).toEqual(names);
  // The control: with nothing running there is nothing to name.
  expect(dspPresetStages(ownPreset(), t)).toEqual([]);
});

it('keeps the order of the DSP page’s rail', () => {
  const rail = DSP_SECTIONS.map(({ labelKey }) => t(labelKey));
  const named = dspPresetStages(ownPreset(...STAGES), t);
  expect(named.filter((name) => rail.includes(name))).toEqual(
    rail.filter((name) => named.includes(name)),
  );
  expect(named).toHaveLength(STAGES.length);
});

it('says that Movie and its Room copy bring the voices forward', () => {
  expect(dspPresetHint(factory('movie'), t)).toBe(
    'Dialogue · Equaliser · Dimension · Maximizer',
  );
  expect(dspPresetHint(factory('movie-room'), t)).toBe(
    'Dialogue · Equaliser · Room · Maximizer',
  );
  // The control: Music leaves the voices as they were mixed.
  expect(dspPresetHint(factory('music'), t)).not.toContain('Dialogue');
});

it('gives the three their figures in the notes, as their pickers do', () => {
  const rows = presetStageRows(ownPreset('dialogue', 'knobEq', 'dynamics'), t);
  expect(rows.map(({ title }) => title)).toEqual([
    t('dsp.dialogue.title'),
    t('dsp.knobEq.title'),
    t('dsp.dynamics.title'),
  ]);
  rows.forEach(({ figures }) => expect(figures).toMatch(/\d/));
});

it('rounds what a dial turned by hand left on a filter', () => {
  const settings = rackOf('knobEq', 'dynamics');
  settings.knobEq.bass.gainDb = 2.34567;
  settings.knobEq.mid.gainDb = -0.04;
  settings.dynamics.attackMs = 12.3456;
  const figures = presetStageRows({ ...ownPreset(), settings }, t).map(
    (row) => row.figures,
  );
  expect(figures[0]).toMatch(/^\+2\.3 \/ 0 \/ /);
  expect(figures[1]).toContain('12.3/');
});

it('names them in what a preset is shared with, too', () => {
  expect(rackStageNames(rackOf('dialogue', 'eq', 'dynamics'), t)).toEqual([
    t('dsp.dialogue.title'),
    t('dsp.dynamics.title'),
  ]);
});

it('says what every factory preset’s notes say', () => {
  const catalog = dspPresetCatalog(t);
  expect(catalog.length).toBeGreaterThanOrEqual(DSP_PRESETS.length);
  catalog.forEach((preset) =>
    expect(presetStageRows(preset, t).map(({ title }) => title)).toEqual(
      dspPresetStages(preset, t),
    ),
  );
});
