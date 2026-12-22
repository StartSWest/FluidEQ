/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A look's finish (Ivan, 2026-12-16: "more options for standard viz"): the
 * body's cut and light, the beat's flare and the particles, carried in a
 * look's tuning and a pack's. Every look and pack made before them must read
 * as off, and every value a hand or a newer FluidEQ could write must land in
 * range.
 */

import {
  getDefaultTuning,
  isOriginalLook,
  normalizeCustomLook,
  normalizeTuning,
} from 'common/customLooks';
import {
  BODY_CUTS,
  BODY_FINISHES,
  DEFAULT_GRAPH_FINISH,
  GRAPH_PARTICLES,
  MAX_CUT_SIZE,
  MIN_CUT_SIZE,
  MIN_PARTICLE_AMOUNT,
  hasBodyFinish,
  hasGraphFinish,
  readGraphFinish,
} from 'common/graphFinish';
import { readGraphRecipe } from 'common/graphPack';
import { lookSettingsOf } from 'common/lookSettings';

describe('a look made before the finish', () => {
  it('reads every setting as off', () => {
    // A look saved on 2026-12-15: no finish field at all.
    const saved = normalizeTuning({ glow: 0.4, filled: true }, 'blocks');
    expect(
      readGraphFinish(saved as unknown as Record<string, unknown>),
    ).toEqual(DEFAULT_GRAPH_FINISH);
    expect(hasGraphFinish(saved)).toBe(false);
  });

  it('is still an original look when it never touched them', () => {
    expect(
      isOriginalLook({
        id: 'custom:x',
        name: 'Blocks',
        style: 'blocks',
        palette: 'auto',
        colours: [],
        tuning: getDefaultTuning('blocks'),
      }),
    ).toBe(true);
  });

  it('starts every form with all of them off', () => {
    (['blocks', 'line', 'canyon', 'analyzer', 'ledbars'] as const).forEach(
      (style) => {
        expect(hasGraphFinish(getDefaultTuning(style))).toBe(false);
      },
    );
  });
});

describe('reading the finish', () => {
  it('keeps every choice it knows', () => {
    BODY_CUTS.forEach((cut) => {
      expect(readGraphFinish({ cut }).cut).toBe(cut);
    });
    BODY_FINISHES.forEach((finish) => {
      expect(readGraphFinish({ finish }).finish).toBe(finish);
    });
    GRAPH_PARTICLES.forEach((particles) => {
      expect(readGraphFinish({ particles }).particles).toBe(particles);
    });
  });

  it('drops a word from a newer FluidEQ and keeps the rest', () => {
    const read = readGraphFinish({
      cut: 'hexagons',
      finish: 'chrome',
      particles: 'bees',
      pulse: 0.6,
    });
    expect(read.cut).toBe('none');
    expect(read.finish).toBe('flat');
    expect(read.particles).toBe('none');
    expect(read.pulse).toBe(0.6);
  });

  it('holds every number in its range and rounds the cell to a pixel', () => {
    const wild = readGraphFinish({
      cutSize: 900,
      pulse: -3,
      particleAmount: 0,
    });
    expect(wild.cutSize).toBe(MAX_CUT_SIZE);
    expect(wild.pulse).toBe(0);
    expect(wild.particleAmount).toBe(MIN_PARTICLE_AMOUNT);
    expect(readGraphFinish({ cutSize: 1 }).cutSize).toBe(MIN_CUT_SIZE);
    expect(readGraphFinish({ cutSize: 7.6 }).cutSize).toBe(8);
    expect(readGraphFinish({ pulse: Number.NaN }).pulse).toBe(0);
    expect(readGraphFinish({ cutSize: '12' }).cutSize).toBe(
      DEFAULT_GRAPH_FINISH.cutSize,
    );
  });

  it('tells a body finish from a finish of the music', () => {
    expect(hasBodyFinish({ ...DEFAULT_GRAPH_FINISH, cut: 'lamps' })).toBe(true);
    expect(hasBodyFinish({ ...DEFAULT_GRAPH_FINISH, finish: 'sheen' })).toBe(
      true,
    );
    expect(hasBodyFinish({ ...DEFAULT_GRAPH_FINISH, pulse: 0.5 })).toBe(false);
    expect(hasGraphFinish({ ...DEFAULT_GRAPH_FINISH, pulse: 0.5 })).toBe(true);
    expect(
      hasGraphFinish({ ...DEFAULT_GRAPH_FINISH, particles: 'flakes' }),
    ).toBe(true);
  });
});

describe('a graph pack wearing a finish', () => {
  it('travels in the recipe and is read into the look', () => {
    const recipe = readGraphRecipe(
      {
        schema: 1,
        style: 'blocks',
        palette: 'level',
        stops: [
          { colour: '#4a2a06', at: 0 },
          { colour: '#f0b030', at: 1 },
        ],
        tuning: {
          glow: 0.6,
          cut: 'pixels',
          cutSize: 7,
          finish: 'glass',
          pulse: 0.5,
          particles: 'sparks',
          particleAmount: 0.7,
        },
      },
      {},
    );
    expect(recipe.ok).toBe(true);
    if (!recipe.ok || !('recipe' in recipe)) {
      return;
    }
    const tuning = normalizeTuning(recipe.recipe.tuning, 'blocks');
    expect(tuning).toMatchObject({
      glow: 0.6,
      cut: 'pixels',
      cutSize: 7,
      finish: 'glass',
      pulse: 0.5,
      particles: 'sparks',
      particleAmount: 0.7,
    });
  });

  it('keeps the same pack whole in a look file read back', () => {
    const look = normalizeCustomLook({
      id: 'custom:honey',
      name: 'Honey',
      style: 'canyon',
      palette: 'level',
      colours: ['#4a2a06', '#f0b030'],
      tuning: { cut: 'lamps', finish: 'sheen', particles: 'motes' },
    });
    expect(look?.tuning.cut).toBe('lamps');
    expect(look?.tuning.finish).toBe('sheen');
    expect(look?.tuning.particles).toBe('motes');
  });
});

describe('which forms offer it', () => {
  it('offers body and music on a form the page paints', () => {
    expect(lookSettingsOf('blocks')).toMatchObject({
      finishBody: true,
      finishMusic: true,
    });
    expect(lookSettingsOf('canyon')).toMatchObject({
      finishBody: true,
      finishMusic: true,
    });
  });

  it('offers only the music on a form of marks, which has no body', () => {
    expect(lookSettingsOf('hatch')).toMatchObject({
      finishBody: false,
      finishMusic: true,
    });
  });

  it('offers none on a measuring view or a scene the engine paints', () => {
    (
      ['analyzer', 'spectrogram', 'ledbars', 'glitchbars', 'halo'] as const
    ).forEach((style) => {
      expect(lookSettingsOf(style)).toMatchObject({
        finishBody: false,
        finishMusic: false,
      });
    });
  });
});
