/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  lookItem,
  readSaleFrom,
  readStoreStep,
  SALE_PLACES,
  sceneItem,
} from '../../../common/storeSteps';

const AUTHOR = '9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f';

describe('what the Store counts, and where a sale started', () => {
  it('names a look, one of FluidEQ’s scenes and a member’s as the server does', () => {
    expect(lookItem('walnut')).toBe('look:walnut');
    const scene = { authorId: AUTHOR, sceneId: 'glow' };
    expect(sceneItem(scene)).toBe(`scene:${AUTHOR}:glow`);
    expect(sceneItem({ ...scene, official: true })).toBe('scene:glow');
  });

  it('names every place in the server’s own alphabet, once', () => {
    SALE_PLACES.forEach((place) =>
      expect(place).toMatch(/^[a-z][a-z0-9-]{0,31}$/),
    );
    expect(new Set(SALE_PLACES).size).toBe(SALE_PLACES.length);
  });

  it('reads a step it knows, and nothing else', () => {
    const step = { item: 'look:walnut', step: 'opened' };
    expect(readStoreStep({ ...step, extra: 1 })).toEqual(step);
    expect(readStoreStep({ ...step, step: 'played' })).toBeUndefined();
    expect(readStoreStep({ ...step, item: 'song:walnut' })).toBeUndefined();
    expect(readStoreStep({ ...step, item: 'look:W x' })).toBeUndefined();
    expect(readStoreStep(null)).toBeUndefined();
  });

  it('reads where a sale started, and drops an item that does not read', () => {
    const from = { place: 'look-page', item: 'look:walnut' };
    expect(readSaleFrom(from)).toEqual(from);
    expect(readSaleFrom({ ...from, item: 'nonsense' })).toEqual({
      place: 'look-page',
    });
    expect(readSaleFrom({ ...from, place: 'elsewhere' })).toBeUndefined();
    expect(readSaleFrom(undefined)).toBeUndefined();
  });
});
