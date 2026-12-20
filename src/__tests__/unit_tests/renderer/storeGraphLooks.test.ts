/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A graph style pack worn as a look (`storeGraphLooks.ts`): read the way a
 * look the member made is read, so its settings stay in range and its
 * picture is printed in the figure; a form this app does not draw is left
 * for a newer FluidEQ; and its id is the Store's, never a member's, so it
 * is not theirs to edit or export.
 */

import { isCustomLookId } from 'common/customLooks';
import type { ILookPack } from 'common/lookPack';
import {
  isStoreLookId,
  storeGraphLookOf,
  storeLookId,
} from 'renderer/utils/storeGraphLooks';

const PICTURE = `data:image/webp;base64,${'UklGR'.padEnd(64, 'A')}`;

const pack = (
  graph: Partial<NonNullable<ILookPack['graph']>> = {},
): ILookPack => ({
  id: 'liquid-gold',
  kind: 'graph',
  version: 1,
  names: { en: 'Liquid gold', es: 'Oro líquido' },
  pictures: { gold: PICTURE },
  graph: {
    style: 'mirrorbars',
    palette: 'level',
    stops: [
      { colour: '#5a3500', at: 0 },
      { colour: '#ffe08a', at: 1 },
    ],
    tuning: { glow: 0.55, textureMotion: true },
    picture: 'gold',
    ...graph,
  },
});

describe('a graph style pack as a look', () => {
  it('is the form with its gradient, its settings and its picture printed over the plot', () => {
    const look = storeGraphLookOf(pack(), 'es');
    expect(look).toMatchObject({
      id: 'store-look:liquid-gold',
      name: 'Oro líquido',
      style: 'mirrorbars',
      palette: 'level',
    });
    expect(look?.stops?.map((stop) => stop.colour)).toEqual([
      '#5a3500',
      '#ffe08a',
    ]);
    expect(look?.tuning).toMatchObject({
      glow: 0.55,
      textureMotion: true,
      texture: 'image',
      textureImage: PICTURE,
      textureFit: 'cover',
    });
  });

  it('keeps every setting in the range a look allows', () => {
    const look = storeGraphLookOf(
      pack({ tuning: { glow: 9, columns: 100000 } }),
      'en',
    );
    expect(look?.tuning.glow).toBeLessThanOrEqual(1);
    expect(look?.tuning.columns).toBeLessThan(100000);
  });

  it('is left for a newer FluidEQ when its form is not one this app draws', () => {
    expect(
      storeGraphLookOf(pack({ style: 'starlight-orbit' }), 'en'),
    ).toBeUndefined();
  });

  it('is left out, never drawn as another form, when its form was taken out of the app', () => {
    // A member’s own look on a removed form draws as the Analyzer; a pack
    // somebody paid for is not quietly something else.
    expect(storeGraphLookOf(pack({ style: 'tide' }), 'en')).toBeUndefined();
  });

  it('is drawn without a picture when it brings none', () => {
    const look = storeGraphLookOf(pack({ picture: undefined }), 'en');
    expect(look?.tuning.texture).not.toBe('image');
    expect(look?.tuning.textureImage).toBeUndefined();
  });

  it('carries the Store’s id, never a member’s', () => {
    const id = storeLookId('liquid-gold');
    expect(isStoreLookId(id)).toBe(true);
    expect(isCustomLookId(id)).toBe(false);
  });

  it('is no look at all for a pack that is not a graph style', () => {
    const { graph: _gone, ...rest } = pack();
    expect(storeGraphLookOf({ ...rest, kind: 'rack' }, 'en')).toBeUndefined();
  });
});
