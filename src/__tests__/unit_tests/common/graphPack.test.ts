/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A graph style pack (Ivan, 2026-12-13: "packs que luzcan profesionales
 * para las escenas estándar"): one of the graph's forms worn as a look,
 * read as data, so a pack published later draws in an installed app or is
 * kept and named, never drawn wrong. Each rule has a case that passes and
 * one that is refused.
 */

import { lookPackParts, readLookPack } from 'common/lookPack';
import { GRAPH_SCHEMA, MAX_GRAPH_PICTURE_CHARS } from 'common/graphPack';

const PICTURE = `data:image/webp;base64,${'UklGR'.padEnd(64, 'A')}`;

const graphFile = (
  change: (file: Record<string, unknown>) => void = () => {},
) => {
  const file: Record<string, unknown> = {
    format: 'fluideq-look-pack',
    schema: 1,
    id: 'liquid-gold',
    kind: 'graph',
    version: 1,
    names: { en: 'Liquid gold', es: 'Oro líquido' },
    pictures: { gold: PICTURE },
    graph: {
      schema: GRAPH_SCHEMA,
      style: 'mirrorbars',
      palette: 'level',
      stops: [
        { colour: '#5a3500', at: 0 },
        { colour: '#FFE08A', at: 1 },
      ],
      tuning: {
        glow: 0.55,
        accents: true,
        textureMotion: true,
        accentStyle: 'bead',
      },
      picture: 'gold',
    },
  };
  change(file);
  return JSON.stringify(file);
};

const graphOf = (text: string) => {
  const read = readLookPack(text);
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack.graph;
};

describe('a graph style pack', () => {
  it('reads its form, palette, gradient, settings and picture', () => {
    expect(graphOf(graphFile())).toEqual({
      style: 'mirrorbars',
      palette: 'level',
      stops: [
        { colour: '#5a3500', at: 0 },
        { colour: '#ffe08a', at: 1 },
      ],
      tuning: {
        glow: 0.55,
        accents: true,
        textureMotion: true,
        accentStyle: 'bead',
      },
      picture: 'gold',
    });
  });

  it('says it brings a graph style, and nothing else', () => {
    const read = readLookPack(graphFile());
    expect(read.ok && lookPackParts(read.pack)).toEqual(['graph']);
  });

  it('is kept for a newer FluidEQ when its recipe is newer than this app reads', () => {
    expect(
      readLookPack(
        graphFile((file) => {
          (file.graph as Record<string, unknown>).schema = GRAPH_SCHEMA + 1;
        }),
      ),
    ).toEqual({ ok: false, reason: 'too-new', id: 'liquid-gold' });
  });

  it('is refused with no recipe, a broken form, or a gradient it cannot draw', () => {
    expect(
      readLookPack(
        graphFile((file) => {
          delete file.graph;
        }),
      ),
    ).toEqual({ ok: false, reason: 'graph' });
    expect(
      readLookPack(
        graphFile((file) => {
          (file.graph as Record<string, unknown>).style = 'Mirror Bars';
        }),
      ),
    ).toEqual({ ok: false, reason: 'style' });
    expect(
      readLookPack(
        graphFile((file) => {
          (file.graph as Record<string, unknown>).stops = [
            { colour: '#ffffff', at: 0 },
          ];
        }),
      ),
    ).toEqual({ ok: false, reason: 'stops' });
    expect(
      readLookPack(
        graphFile((file) => {
          (file.graph as Record<string, unknown>).stops = [
            { colour: 'gold', at: 0 },
            { colour: '#ffffff', at: 1 },
          ];
        }),
      ),
    ).toEqual({ ok: false, reason: 'stops' });
    expect(
      readLookPack(
        graphFile((file) => {
          (file.graph as Record<string, unknown>).stops = [
            { colour: '#000000', at: -0.1 },
            { colour: '#ffffff', at: 1 },
          ];
        }),
      ),
    ).toEqual({ ok: false, reason: 'stops' });
  });

  it('refuses a picture it does not carry, or one too long to be a look’s picture', () => {
    expect(
      readLookPack(
        graphFile((file) => {
          (file.graph as Record<string, unknown>).picture = 'silver';
        }),
      ),
    ).toEqual({ ok: false, reason: 'picture' });
    const long = `data:image/webp;base64,${'A'.repeat(MAX_GRAPH_PICTURE_CHARS)}`;
    expect(
      readLookPack(
        graphFile((file) => {
          file.pictures = { gold: long };
        }),
      ),
    ).toEqual({ ok: false, reason: 'picture' });
  });

  it('keeps plain settings only, and a missing palette reads as the form’s own', () => {
    const graph = graphOf(
      graphFile((file) => {
        const recipe = file.graph as Record<string, unknown>;
        recipe.tuning = {
          glow: 0.5,
          texture: { nested: true },
          accentStyle: 'Not A Word',
          columns: 48,
        };
        delete recipe.palette;
      }),
    );
    expect(graph?.tuning).toEqual({ glow: 0.5, columns: 48 });
    expect(graph?.palette).toBe('auto');
  });

  it('is drawn without a picture too', () => {
    const graph = graphOf(
      graphFile((file) => {
        delete (file.graph as Record<string, unknown>).picture;
      }),
    );
    expect(graph?.picture).toBeUndefined();
  });
});

/**
 * A window theme brings the graph's look too (Ivan, 2026-12-13: "windows
 * theme needs to bring also standard viz with them so the entire look comes
 * with them"), in the graph packs' own recipe: one of the free forms in the
 * theme's colours.
 */
describe('a window theme that brings the graph', () => {
  const themeFile = (graph: unknown) =>
    graphFile((file) => {
      Object.assign(file, {
        id: 'walnut-study',
        kind: 'theme',
        theme: { shade: 30, tint: '#c0803c' },
        graph,
      });
    });
  const RECIPE = {
    schema: GRAPH_SCHEMA,
    style: 'afterglow',
    palette: 'level',
    stops: [
      { colour: '#5a3410', at: 0 },
      { colour: '#ffd9a0', at: 1 },
    ],
    tuning: { glow: 0.5 },
  };
  const themeOf = (text: string) => {
    const read = readLookPack(text);
    if (!read.ok) {
      throw new Error(`refused: ${read.reason}`);
    }
    return read.pack;
  };

  it('reads its graph look and says it brings one', () => {
    const pack = themeOf(themeFile(RECIPE));
    expect(pack.graph).toEqual({
      style: 'afterglow',
      palette: 'level',
      stops: RECIPE.stops,
      tuning: { glow: 0.5 },
    });
    expect(lookPackParts(pack)).toEqual(['colours', 'graph']);
  });

  it('drops a graph it cannot read, or too new for it, and keeps the theme', () => {
    [
      { ...RECIPE, schema: GRAPH_SCHEMA + 1 },
      { ...RECIPE, stops: [RECIPE.stops[0]] },
      { ...RECIPE, style: 'Not a form' },
      'afterglow',
    ].forEach((broken) => {
      const pack = themeOf(themeFile(broken));
      expect(pack.theme?.shade).toBe(30);
      expect(pack.graph).toBeUndefined();
      expect(lookPackParts(pack)).toEqual(['colours']);
    });
  });

  it('brings none when its file names none', () => {
    const pack = themeOf(themeFile(undefined));
    expect(pack.graph).toBeUndefined();
  });
});
