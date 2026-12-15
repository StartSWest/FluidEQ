/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' microphone for apps and calls, as the Mic tab weighs it (Ivan,
 * 2026-12-15: "the mic fx are not getting recorded in whatsapp" — the tab
 * showed the laptop's mic, Windows gave apps the Kraken USB and calls another
 * Kraken without the engine).
 */

import {
  clampWindowsMic,
  windowsMicPlace,
  windowsMicToFollow,
} from '../../../common/windowsMic';

const KRAKEN = '{68C4C60D-B79B-4787-99F5-4C5A20173247}';
const CHAT = '{525704FC-ACD0-4329-854F-807514ED518B}';
const LAPTOP = '{2DCC2082-0413-4F5B-AC1A-3718A64BE917}';

describe('clampWindowsMic', () => {
  it('keeps two endpoint ids, upper-cased', () => {
    expect(
      clampWindowsMic({ apps: KRAKEN.toLowerCase(), calls: CHAT, ok: true }),
    ).toEqual({ apps: KRAKEN, calls: CHAT });
  });

  it('drops anything that is not an endpoint id', () => {
    expect(clampWindowsMic({ apps: 'x', calls: 7 })).toEqual({
      apps: undefined,
      calls: undefined,
    });
    expect(clampWindowsMic(null)).toEqual({});
    expect(clampWindowsMic([KRAKEN])).toEqual({});
  });
});

describe('windowsMicPlace', () => {
  it('names each place the shown mic holds', () => {
    expect(windowsMicPlace(KRAKEN, { apps: KRAKEN, calls: KRAKEN })).toBe(
      'both',
    );
    // Ivan's PC: apps on the Kraken USB, calls on the other Kraken.
    expect(windowsMicPlace(KRAKEN, { apps: KRAKEN, calls: CHAT })).toBe('apps');
    expect(windowsMicPlace(CHAT, { apps: KRAKEN, calls: CHAT })).toBe('calls');
    // The tab on the laptop's mic: no app recorded what he heard.
    expect(windowsMicPlace(LAPTOP, { apps: KRAKEN, calls: CHAT })).toBe(
      'none',
    );
  });

  it('matches a lower-case guid from the helper', () => {
    expect(
      windowsMicPlace(KRAKEN.toLowerCase(), { apps: KRAKEN, calls: KRAKEN }),
    ).toBe('both');
  });

  it('claims nothing before Windows answers, or where it has no mic', () => {
    expect(windowsMicPlace(KRAKEN, undefined)).toBe('unknown');
    expect(windowsMicPlace(KRAKEN, null)).toBe('unknown');
    expect(windowsMicPlace(KRAKEN, {})).toBe('unknown');
    expect(windowsMicPlace(undefined, { apps: KRAKEN })).toBe('unknown');
  });
});

describe('windowsMicToFollow', () => {
  const listed = [KRAKEN.toLowerCase(), CHAT, LAPTOP];

  it('moves the tab to Windows’ mic on the first answer', () => {
    expect(
      windowsMicToFollow(undefined, { apps: KRAKEN }, LAPTOP, listed),
    ).toBe(KRAKEN);
  });

  it('moves the tab when the mic is changed in Windows', () => {
    expect(
      windowsMicToFollow({ apps: KRAKEN }, { apps: CHAT }, KRAKEN, listed),
    ).toBe(CHAT);
  });

  it('stays on a pick Windows refused: the answer did not change', () => {
    // Positive control above: the same shown mic does move on a change.
    expect(
      windowsMicToFollow({ apps: KRAKEN }, { apps: KRAKEN }, LAPTOP, listed),
    ).toBeUndefined();
  });

  it('stays where it already is', () => {
    expect(
      windowsMicToFollow(undefined, { apps: KRAKEN }, KRAKEN, listed),
    ).toBeUndefined();
  });

  it('never moves to a mic the helper does not list', () => {
    expect(
      windowsMicToFollow(undefined, { apps: KRAKEN }, LAPTOP, [LAPTOP]),
    ).toBeUndefined();
  });

  it('never moves on an answer with no apps mic', () => {
    expect(
      windowsMicToFollow({ apps: KRAKEN }, null, LAPTOP, listed),
    ).toBeUndefined();
    expect(
      windowsMicToFollow({ apps: KRAKEN }, { calls: CHAT }, LAPTOP, listed),
    ).toBeUndefined();
  });
});
