/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A knob whose body turns under a light that stays (Ivan, 2026-12-22:
 * "arregla los botones: el cuerpo gira, no la luz"): one picture holds the
 * body at even steps through one of its flutes, and the dial's angle chooses
 * the step. Its first layer, which an app from before this draws, gives it
 * its box and never turns itself.
 */

import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { readLookPack } from 'common/lookPack';
import lookPackRefusals from 'common/lookPackRefusals';
import { controlsPackCss } from 'renderer/store/controlsPackCss';
import PackDial, { turnedStep } from 'renderer/widgets/PackDial';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;
const TURNED = { picture: 'steps', frames: 12, period: 36 };
const LAYERS = [
  { picture: 'body', x: 0.5, y: 0.5, w: 1.2, h: 1.2 },
  { picture: 'mark', x: 0.5, y: 0.5, w: 1, h: 1, turn: 'value' },
];

const fileOf = (turned?: unknown, layers: unknown = LAYERS) =>
  JSON.stringify({
    format: 'fluideq-look-pack',
    schema: 1,
    id: 'bakelite',
    kind: 'knob',
    version: 1,
    names: { en: 'Bakelite' },
    pictures: { body: TILE, mark: TILE, steps: TILE },
    controls: { schema: 1, knob: { layers, turned } },
  });

const packOf = (turned?: unknown, layers?: unknown) => {
  const read = readLookPack(fileOf(turned, layers));
  const knob = read.ok ? read.pack.controls?.knob : undefined;
  if (!read.ok || !knob) {
    throw new Error('The pack was refused');
  }
  return { pack: read.pack, knob };
};

describe('A turned body, read from a pack', () => {
  it('is kept as written, and none for a knob that says none', () => {
    expect(packOf(TURNED).knob.turned).toEqual(TURNED);
    expect(packOf().knob).not.toHaveProperty('turned');
    expect(lookPackRefusals(fileOf(TURNED))).toEqual([]);
  });

  it.each([
    ['a picture the pack has not got', { picture: 'gone' }, 'picture'],
    ['too many steps', { frames: 25 }, 'frames'],
    ['half a step', { frames: 4.5 }, 'frames'],
    ['a flute out of its bounds', { period: 2 }, 'period'],
  ])('leaves out %s, says so, and keeps the knob', (_, wrong, field) => {
    const { knob } = packOf({ ...TURNED, ...wrong });
    expect(knob.turned).toBeUndefined();
    expect(knob.layers).toHaveLength(2);
    expect(
      lookPackRefusals(fileOf({ ...TURNED, ...wrong })).map(({ at }) => at),
    ).toEqual([`controls.knob.turned.${field}`]);
  });

  it('never takes the place of the mark when its body could not be read', () => {
    const { knob } = packOf(TURNED, [{ picture: 'gone' }, LAYERS[1]]);
    expect(knob.layers).toHaveLength(1);
    expect(knob.turned).toBeUndefined();
  });
});

describe('The step for an angle of the dial', () => {
  it('goes through the picture once a flute, either way round', () => {
    expect(turnedStep(TURNED, 0)).toBe('0%');
    expect(turnedStep(TURNED, 3)).toBe(turnedStep(TURNED, 39));
    expect(turnedStep(TURNED, -3)).toBe('100%');
    expect(turnedStep(TURNED, 36)).toBe('0%');
  });

  it('is the nearest one, and past the last is the first again', () => {
    expect(turnedStep(TURNED, 4.4)).toBe(turnedStep(TURNED, 3));
    expect(turnedStep(TURNED, 35)).toBe('0%');
  });
});

describe('A turned body, drawn', () => {
  const draw = (turned: unknown, progress: number) => {
    const { pack, knob } = packOf(turned);
    const { container } = render(
      <PackDial
        pack={pack}
        knob={knob}
        progress={progress}
        arcStart={0}
        arcLength={progress}
        showsArc
        detents={[]}
      />,
    );
    return [...container.querySelectorAll<HTMLElement>('.ctl-layer')];
  };

  it('shows its steps on the first layer, which stands still while the mark turns', () => {
    const [body, mark] = draw(TURNED, 70);
    expect(body).toHaveAttribute('data-turned');
    expect(body).not.toHaveAttribute('data-turn');
    expect(mark).toHaveAttribute('data-turn', 'value');
    expect(mark).not.toHaveAttribute('data-turned');
    expect(body.parentElement?.style.getPropertyValue('--ctl-step')).toMatch(
      /^[\d.]+%$/,
    );
  });

  it('is not cut or painted by what its layer is for an older app', () => {
    const { pack, knob } = packOf(TURNED, [
      { ...LAYERS[0], shade: 'mark' },
      LAYERS[1],
    ]);
    const { container } = render(
      <PackDial
        pack={pack}
        knob={knob}
        progress={70}
        arcStart={0}
        arcLength={70}
        showsArc
        detents={[]}
      />,
    );
    expect(container.querySelector('[data-turned]')).not.toHaveAttribute(
      'data-shade',
    );
    expect(
      controlsPackCss('bakelite', pack.controls ?? {}, pack.pictures),
    ).toMatch(
      /\[data-turned\] \{[^}]*mask-image: none; background-color: transparent;/,
    );
  });

  it('leaves a knob that has none as it was', () => {
    const [body] = draw(undefined, 70);
    expect(body).toHaveAttribute('data-turn', 'still');
    expect(body).not.toHaveAttribute('data-turned');
    expect(body.parentElement?.style.getPropertyValue('--ctl-step')).toBe('');
  });

  it('is painted from its own picture, as wide as all its steps', () => {
    const sheet = (turned?: unknown) => {
      const { pack } = packOf(turned);
      return controlsPackCss('bakelite', pack.controls ?? {}, {
        body: 'blob:body',
        mark: 'blob:mark',
        steps: 'blob:steps',
      });
    };
    expect(sheet(TURNED)).toContain('blob:steps');
    expect(sheet(TURNED)).toContain('background-size: 1200% 100%');
    expect(sheet()).not.toContain('data-turned');
  });
});
