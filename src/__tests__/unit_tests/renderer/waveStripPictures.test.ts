/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A strip's pictures (`waveStripPictures.ts`): brought to the pane's size
 * once, whatever else is on the page, and again after a loss of the GPU; and
 * the pack's older drawing in the place of one that cannot be drawn whole.
 */

import { act } from '@testing-library/react';
import type { IWaveRecipe } from 'common/instrumentPack';
import type { IStripBars, IStripPlate } from 'common/waveStrip';
import readWaveStrip from 'common/waveStripReader';
import { artImage } from 'renderer/store/artImages';
import type { IWornInstrument } from 'renderer/store/wornInstruments';
import paintWaveStrip from 'renderer/waveformStrip';
import { drawableStrip, stripPicture } from 'renderer/waveStripPictures';
import { createStripState } from 'renderer/waveStripReading';

const DAMAGED = 'data:image/webp;base64,BBBB';
const PICTURES = { ice: 'data:image/webp;base64,AAAA' };
const plate = { kind: 'plate', picture: 'ice', width: 60, height: 28 };
const worn = (
  pack: string,
  layers: unknown[],
  pictures: Record<string, string> = PICTURES,
): IWornInstrument<IWaveRecipe> => ({
  pack,
  names: { en: pack },
  recipe: { strip: readWaveStrip({ layers }, pictures) } as IWaveRecipe,
  pictures,
});
const decoded = (wave: IWornInstrument<IWaveRecipe>) =>
  act(async () => {
    Object.entries(wave.pictures).forEach(([name, data]) =>
      artImage(wave.pack, name, data),
    );
  });
const at = (wave: IWornInstrument<IWaveRecipe>, scale: number) =>
  stripPicture({ worn: wave, isLight: false, scale }, 'ice', 60, 28);

const drawImage = jest.fn();
const context = new Proxy({} as Record<string, unknown>, {
  get: (kept, name: string) => {
    if (name === 'drawImage') {
      return drawImage;
    }
    return name in kept ? kept[name] : () => undefined;
  },
});

beforeAll(() => {
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    value(this: HTMLImageElement) {
      return this.src === DAMAGED
        ? Promise.reject(new Error('damaged'))
        : Promise.resolve();
    },
  });
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as never);
});
beforeEach(() => drawImage.mockClear());

it('are made once for each of two panes on the page', async () => {
  const wave = worn('two@1', [plate]);
  await decoded(wave);
  const [bar, help] = [at(wave, 1), at(wave, 1.5)];
  expect(bar).toBeDefined();
  expect(at(wave, 1)).toBe(bar);
  expect(at(wave, 1.5)).toBe(help);
  // A window drawn wider and wider keeps none of the sizes it went through.
  at(wave, 2);
  expect(at(wave, 1)).not.toBe(bar);
});

it('are made again after a loss of the GPU', async () => {
  const wave = worn('lost@1', [plate]);
  await decoded(wave);
  const made = at(wave, 1);
  expect(at(wave, 1)).toBe(made);
  made?.dispatchEvent(new Event('contextrestored'));
  const again = at(wave, 1);
  expect(again).toBeDefined();
  expect(again).not.toBe(made);
});

it('never take more than a picture needs', async () => {
  const wave = worn('large@1', [plate]);
  await decoded(wave);
  const pictures = { worn: wave, isLight: false, scale: 6 };
  const large = stripPicture(pictures, 'ice', 60 * 32, 240);
  expect((large?.width ?? 0) * (large?.height ?? 0)).toBeLessThan(4_100_000);
  // The control: one of an ordinary size is as sharp as the pane.
  expect(stripPicture(pictures, 'ice', 60, 28)?.width).toBe(360);
});

it('leave the wave to the older drawing when one does not decode', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const whole = worn('whole@1', [plate]);
  await decoded(whole);
  expect(drawableStrip(whole)).toBe(whole.recipe.strip);
  const broken = worn('broken@1', [plate, { ...plate, picture: 'snow' }], {
    ...PICTURES,
    snow: DAMAGED,
  });
  expect(drawableStrip(broken)).toBeDefined();
  await decoded(broken);
  expect(drawableStrip(broken)).toBeUndefined();
  error.mockRestore();
});

describe('on the widest pane, at the reader’s own ends', () => {
  const copies = async (name: string, layer: unknown) => {
    const wave = worn(`${name}@1`, [layer]);
    await decoded(wave);
    const { strip } = wave.recipe;
    if (!strip) {
      return undefined;
    }
    paintWaveStrip({
      context: context as unknown as CanvasRenderingContext2D,
      worn: wave,
      strip: { ...strip, height: 80 },
      state: createStripState(),
      isLight: false,
      ratio: 1,
      box: { x: 0, y: 0, width: 2000, height: 24 },
    });
    return drawImage.mock.calls.length;
  };

  it('a plate’s middle repeats, and is no sliver', async () => {
    const thin: Partial<IStripPlate> = { width: 2, left: 0, right: 0 };
    const most = await copies('thin', { ...plate, ...thin, repeats: true });
    expect(most).toBeGreaterThan(100);
    expect(most).toBeLessThan(4000);
    drawImage.mockClear();
    const sliver = { ...plate, width: 1, left: 0.5, right: 0.4999 };
    expect(await copies('sliver', { ...sliver, repeats: true })).toBe(
      undefined,
    );
  });

  it('bars stand no closer than two pixels', async () => {
    const bars: Partial<IStripBars> = { pitch: 1.5, width: 1, least: 10 };
    const most = await copies('bars', {
      kind: 'bars',
      picture: 'ice',
      ...bars,
    });
    expect(most).toBeGreaterThan(500);
    expect(most).toBeLessThanOrEqual(1100);
  });
});
