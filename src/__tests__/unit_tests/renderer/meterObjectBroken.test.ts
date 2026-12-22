/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A meter made of pictures, one of them damaged: the bar goes back to the
 * drawing the pack has beside it, and never stands empty.
 */

import { act } from '@testing-library/react';
import type { IMeterRecipe } from 'common/instrumentPack';
import type { IMeterObject } from 'common/meterObject';
import { drawableObject } from 'renderer/graph/meter/meterObjectSheets';
import { artImage, watchArtImages } from 'renderer/store/artImages';
import type { IWornInstrument } from 'renderer/store/wornInstruments';

const DAMAGED = 'data:image/webp;base64,BBBB';
const sprite = (picture: string) => ({ picture, width: 8, height: 8 });
const OBJECT = {
  case: { picture: 'case', height: 200, top: 40, foot: 40 },
  column: { pieces: { safe: ['chip'], hot: ['chip'], over: ['chip'] } },
  scale: { labels: [{ picture: 'figures' }] },
  peak: sprite('peak'),
  lamp: sprite('lamp'),
} as unknown as IMeterObject;
const worn = (
  pack: string,
  damaged?: string,
): IWornInstrument<IMeterRecipe> => ({
  pack,
  names: { en: pack },
  recipe: { object: OBJECT } as IMeterRecipe,
  pictures: Object.fromEntries(
    ['case', 'chip', 'figures', 'peak'].map((name) => [
      name,
      name === damaged ? DAMAGED : 'data:image/webp;base64,AAAA',
    ]),
  ),
});
/** As a frame does: every picture asked for, and decoded or not. */
const ask = (meter: IWornInstrument<IMeterRecipe>) =>
  act(async () => {
    Object.entries(meter.pictures).forEach(([name, data]) =>
      artImage(meter.pack, name, data),
    );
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
});

it.each(['case', 'chip', 'figures'])(
  'goes back to the older drawing when its %s does not decode',
  async (name) => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const heard = jest.fn();
    const stop = watchArtImages(heard);
    const meter = worn(`broken-${name}@1`, name);
    // Not known until it is asked for: the first frames wait.
    expect(drawableObject(meter)).toBe(OBJECT);
    await ask(meter);
    expect(drawableObject(meter)).toBeUndefined();
    // The one that failed asks for a frame too, or the last stays on the bar.
    expect(heard).toHaveBeenCalledTimes(4);
    stop();
    error.mockRestore();
  },
);

it('stays, whole or without a picture that only dresses it', async () => {
  const whole = worn('whole@1');
  await ask(whole);
  expect(drawableObject(whole)).toBe(OBJECT);
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const bare = worn('bare@1', 'peak');
  await ask(bare);
  expect(drawableObject(bare)).toBe(OBJECT);
  error.mockRestore();
  expect(drawableObject(undefined)).toBeUndefined();
});
