/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  ORNAMENT_CORNERS,
  ORNAMENT_EDGES,
  ORNAMENT_MAX_HEIGHT,
  UPRIGHT_EDGES,
  parseOrnaments,
} from 'common/lookPackOrnaments';
import {
  outsideOrnamentsCss,
  sideOf,
  stripBounds,
} from 'main/outsideOrnamentsCss';

/** The places a theme may hang something, and the edges that run down a side. */

const PICTURES = { vine: 'data:image/png;base64,iVBORw0KGgo=' };
const vine = (place: string, width: number, height: number) =>
  parseOrnaments([{ place, picture: 'vine', width, height }], PICTURES);

describe('the places', () => {
  it.each([...ORNAMENT_EDGES, ...ORNAMENT_CORNERS])(
    '%s takes a picture as large as it allows, and none larger',
    (place) => {
      const most = ORNAMENT_MAX_HEIGHT[place];
      expect(vine(place, most, most)).toHaveLength(1);
      expect(vine(place, most + 1, most + 1)).toBeUndefined();
    },
  );

  it.each(UPRIGHT_EDGES)('%s is as long as it likes downwards', (place) => {
    const most = ORNAMENT_MAX_HEIGHT[place];
    expect(vine(place, most, 600)).toHaveLength(1);
    expect(vine(place, 600, most)).toBeUndefined();
  });
});

describe('outside the window, down its sides', () => {
  const WINDOW = { x: 100, y: 50, width: 1200, height: 800 };

  it.each([
    ['left', { x: 36, y: -14, width: 96, height: 928 }],
    ['right', { x: 1268, y: -14, width: 96, height: 928 }],
  ] as const)('a strip stands along its %s', (side, bounds) => {
    expect(stripBounds(side, WINDOW, 1)).toEqual(bounds);
  });

  it('a corner belongs to the strip over it or under it, never to a side', () => {
    ORNAMENT_CORNERS.filter((place) => place.startsWith('outside-')).forEach(
      (place) => expect(['top', 'foot']).toContain(sideOf({ place })),
    );
  });

  it('a tile is repeated downwards, standing out from the window’s edge', () => {
    const css = outsideOrnamentsCss(
      vine('outside-left', 40, 200) ?? [],
      PICTURES,
      'left',
      1,
    );
    expect(css).toContain('no-repeat round');
    expect(css).toContain('right: 32px');
    expect(css).toContain('width: 40px');
  });
});
