/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A top wave and a meter as Store looks (Ivan, 2026-12-14: "put the meter
 * and top wave in the store"): one of the instrument's own forms in the
 * pack's inks, read as data, so a pack published later draws in an
 * installed app or is kept and named, never drawn wrong. Each rule has a
 * case that passes and one that is refused.
 */

import { lookPackParts, readLookPack } from 'common/lookPack';
import { INSTRUMENT_SCHEMA, MAX_INSTRUMENT_GLOW } from 'common/instrumentPack';

const WAVE_INKS = {
  stops: [
    { colour: '#FF3FD0', at: 1 },
    { colour: '#3fd8ff', at: 0 },
  ],
  light: '#fff2fb',
  unlit: '#2a1030',
  body: 0.3,
};

const METER_INKS = {
  safe: '#3cf07a',
  hot: '#ffc23a',
  over: '#ff9d4a',
  clip: '#ff4b3a',
  well: '#0b1a12',
  unlit: '#16301f',
};

const file = (
  kind: string,
  change: (file: Record<string, unknown>) => void = () => {},
) => {
  const value: Record<string, unknown> = {
    format: 'fluideq-look-pack',
    schema: 1,
    id: `${kind}-neon`,
    kind,
    version: 1,
    names: { en: 'Neon', es: 'Neón' },
    pictures: {},
    wave: {
      schema: INSTRUMENT_SCHEMA,
      style: 'ribbon',
      dark: WAVE_INKS,
      light: { ...WAVE_INKS, light: '#7a0f5c' },
      glow: 14,
    },
    meter: {
      schema: INSTRUMENT_SCHEMA,
      style: 'leds',
      dark: METER_INKS,
      light: { ...METER_INKS, well: '#dfe6e2' },
      glow: 6,
    },
  };
  change(value);
  return JSON.stringify(value);
};

const read = (text: string) => {
  const result = readLookPack(text);
  if (!result.ok) {
    throw new Error(`refused: ${result.reason}`);
  }
  return result.pack;
};

const refusal = (text: string) => {
  const result = readLookPack(text);
  return result.ok ? 'read' : result.reason;
};

describe('a top wave pack', () => {
  it('reads its form, both sides inks with the stops in order, and its glow', () => {
    const pack = read(file('wave'));
    expect(pack.wave).toEqual({
      style: 'ribbon',
      dark: {
        stops: [
          { colour: '#3fd8ff', at: 0 },
          { colour: '#ff3fd0', at: 1 },
        ],
        light: '#fff2fb',
        unlit: '#2a1030',
        body: 0.3,
      },
      light: {
        stops: [
          { colour: '#3fd8ff', at: 0 },
          { colour: '#ff3fd0', at: 1 },
        ],
        light: '#7a0f5c',
        unlit: '#2a1030',
        body: 0.3,
      },
      glow: 14,
    });
    // A wave pack is a wave, and brings nothing else.
    expect(pack.meter).toBeUndefined();
    expect(lookPackParts(pack)).toEqual(['wave']);
  });

  it('is too new for a form the wave does not draw, and keeps its id', () => {
    const result = readLookPack(
      file('wave', (value) => {
        (value.wave as Record<string, unknown>).style = 'hologram';
      }),
    );
    expect(result).toEqual({ ok: false, reason: 'too-new', id: 'wave-neon' });
  });

  it('is too new for a newer recipe', () => {
    expect(
      refusal(
        file('wave', (value) => {
          (value.wave as Record<string, unknown>).schema =
            INSTRUMENT_SCHEMA + 1;
        }),
      ),
    ).toBe('too-new');
  });

  it('is refused without inks for both sides, or with a colour that is not one', () => {
    expect(
      refusal(
        file('wave', (value) => {
          delete (value.wave as Record<string, unknown>).light;
        }),
      ),
    ).toBe('wave');
    expect(
      refusal(
        file('wave', (value) => {
          (value.wave as Record<string, unknown>).dark = {
            ...WAVE_INKS,
            light: 'red; background: url(x)',
          };
        }),
      ),
    ).toBe('wave');
    expect(
      refusal(
        file('wave', (value) => {
          (value.wave as Record<string, unknown>).dark = {
            ...WAVE_INKS,
            stops: [{ colour: '#ffffff', at: 0 }],
          };
        }),
      ),
    ).toBe('wave');
  });

  it('draws flat with no glow, and no further than the widest with a wild one', () => {
    expect(
      read(
        file('wave', (value) => {
          delete (value.wave as Record<string, unknown>).glow;
        }),
      ).wave?.glow,
    ).toBe(0);
    expect(
      read(
        file('wave', (value) => {
          (value.wave as Record<string, unknown>).glow = 900;
        }),
      ).wave?.glow,
    ).toBe(MAX_INSTRUMENT_GLOW);
  });
});

describe('a meter pack', () => {
  it('reads its form, its six inks on each side and its glow', () => {
    const pack = read(file('meter'));
    expect(pack.meter).toEqual({
      style: 'leds',
      dark: METER_INKS,
      light: { ...METER_INKS, well: '#dfe6e2' },
      glow: 6,
    });
    expect(pack.wave).toBeUndefined();
    expect(lookPackParts(pack)).toEqual(['meter']);
  });

  it('is refused with an ink missing, and too new for a form it does not draw', () => {
    const { clip: _clip, ...noClip } = METER_INKS;
    expect(
      refusal(
        file('meter', (value) => {
          (value.meter as Record<string, unknown>).dark = noClip;
        }),
      ),
    ).toBe('meter');
    expect(
      refusal(
        file('meter', (value) => {
          (value.meter as Record<string, unknown>).style = 'spiral';
        }),
      ),
    ).toBe('too-new');
  });
});

describe('a window theme', () => {
  const themeFile = (change: (file: Record<string, unknown>) => void) =>
    file('theme', (value) => {
      value.id = 'synthwave';
      value.theme = { shade: 20 };
      change(value);
    });

  it('brings its own wave and meter, named among its parts', () => {
    const pack = read(themeFile(() => {}));
    expect(pack.wave?.style).toBe('ribbon');
    expect(pack.meter?.style).toBe('leds');
    expect(lookPackParts(pack)).toEqual(['colours', 'wave', 'meter']);
  });

  // The control: a theme whose wave this app cannot read still wears its
  // colours and its meter; the wave alone is dropped.
  it('drops a wave it cannot read and keeps the rest', () => {
    const pack = read(
      themeFile((value) => {
        (value.wave as Record<string, unknown>).style = 'hologram';
      }),
    );
    expect(pack.theme?.shade).toBe(20);
    expect(pack.wave).toBeUndefined();
    expect(pack.meter?.style).toBe('leds');
  });
});
