/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILookRefusal } from 'common/lookPackRefuse';
import { parseCornerShape, parseDrawnFrame } from 'common/lookPackRim';
import { themeFrameCss } from 'renderer/store/lookPackFrameCss';

/** A theme's drawn frame, and the shape of its panes' corners. */

const PICTURES = { gilded: 'blob:gilded', pale: 'blob:pale' };
const FRAME = {
  picture: 'gilded',
  slice: 48,
  width: 14,
  reach: 40,
  repeat: 'round',
} as const;

const read = (value: unknown) => {
  const said: ILookRefusal[] = [];
  return {
    frame: parseDrawnFrame(value, PICTURES, (refusal) => said.push(refusal)),
    said,
  };
};

describe('a drawn frame', () => {
  it('is read whole', () => {
    expect(read(FRAME)).toEqual({ frame: FRAME, said: [] });
  });

  it('is stretched, and its corners as wide as its band, unless it says', () => {
    const { frame } = read({ picture: 'gilded', slice: 48, width: 14 });
    expect(frame).toMatchObject({ repeat: 'stretch', reach: 14 });
  });

  it.each([
    ['a picture it does not have', { picture: 'nothing' }, 'no-such-picture'],
    ['a band too wide', { width: 60, reach: undefined }, 'out-of-range'],
    ['no slice', { slice: undefined }, 'out-of-range'],
  ])('is dropped for %s, and says so', (_, wrong, code) => {
    const { frame, said } = read({ ...FRAME, ...wrong });
    expect(frame).toBeUndefined();
    expect(said.map((refusal) => refusal.wrong)).toEqual([code]);
  });

  it('keeps its corners to its band when they come in less than it, or too far', () => {
    [6, 90].forEach((reach) => {
      const { frame, said } = read({ ...FRAME, reach });
      expect(frame?.reach).toBe(14);
      expect(said[0]).toMatchObject({ range: [14, 48], read: 14 });
    });
  });

  it('is kept without a light twin it does not have', () => {
    const { frame, said } = read({ ...FRAME, light: 'nothing' });
    expect(frame).toEqual(FRAME);
    expect(said).toHaveLength(1);
  });
});

describe('the panes with a drawn frame', () => {
  const css = themeFrameCss(
    { rim: { frame: { ...FRAME, light: 'pale' } } },
    PICTURES,
  );
  const [dark = '', light = ''] = css
    .split('\n')
    .filter((rule) => rule.includes('--pane-frame:'));

  it('draw it in the line’s place, each window its own picture', () => {
    expect(dark).toContain(
      '--pane-frame: url("blob:gilded") 48 / 40px / 0 round',
    );
    expect(dark).toContain(":not([data-window-ink='dark'])");
    expect(light).toContain('blob:pale');
  });

  it('keep what stands on them clear of its band, at the least share they keep', () => {
    const room = Number(/--plate-seam-room: (\d+)px/.exec(dark)?.[1]);
    expect(2 + 0.7 * room).toBeGreaterThan(14 + 2);
  });

  it('draw no seam along it and no screw under it', () => {
    expect(dark).toContain('--plate-stitch: transparent');
    expect(dark).toContain('--pane-fitting: none');
  });

  it('write none of it for a theme without one', () => {
    expect(themeFrameCss({ rim: { style: 'line' } }, PICTURES)).not.toContain(
      '--pane-frame',
    );
  });
});

describe('the panes’ corners', () => {
  it('are round where nothing is said', () => {
    expect(parseCornerShape(undefined)).toBeUndefined();
    expect(parseCornerShape('round')).toBeUndefined();
  });

  it('say so when the word is not known', () => {
    const said: ILookRefusal[] = [];
    expect(
      parseCornerShape('wavy', (refusal) => said.push(refusal)),
    ).toBeUndefined();
    expect(said).toEqual([
      { at: 'theme.frame.layout.corner', wrong: 'not-a-choice' },
    ]);
  });

  it('are cut on panes that stand apart, and never on joined ones', () => {
    const cornerOf = (gap: number) =>
      themeFrameCss({ layout: { gap, radius: 20, corner: 'cut' } }, PICTURES);
    expect(cornerOf(8)).toContain('--frame-corner: bevel');
    expect(cornerOf(0)).not.toContain('--frame-corner');
  });
});
