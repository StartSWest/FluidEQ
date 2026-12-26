/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A DSP skin's own device (Ivan, 2026-12-16: "DSP skins need to be more
 * flexible", "the label can be center or left depending on the theme"): how
 * its sections are headed and edged, where their names stand, how its
 * screens are set, its meters housed, its dials collared and its controls
 * marked. Read like the rest of a pack, a choice the app does not know is
 * dropped and the skin kept; drawn as the root's `data-rack-*` and the
 * card's `--rack-*`. Each rule has a case kept and one dropped.
 */

import { readLookPack, type ILookPack } from 'common/lookPack';
import { rackSkinCss } from 'renderer/store/lookPackCss';
import { stageShapeAttributes } from 'renderer/store/lookPackStageCss';

const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

const plate = (base: string, stage?: Record<string, unknown>) => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: '#808080',
  skin: [{ picture: 'grain', width: 64, height: 64 }],
  ...(stage ? { stage } : {}),
});

const packOf = (rack: Record<string, unknown>): ILookPack => {
  const read = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'device-skin',
      kind: 'rack',
      version: 1,
      names: { en: 'Device skin' },
      pictures: { grain: TILE },
      rack,
    }),
  );
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack;
};

const shapeOf = (stage: Record<string, unknown>) =>
  packOf({ dark: plate('#101010'), light: plate('#f0f0f0'), stage }).rack
    ?.stage;

const DEVICE = {
  sectionHead: 'tab',
  sectionLabel: 'centre',
  sectionEdge: 'sunk',
  sectionPad: 14,
  sectionGap: 16,
  screen: 'screws',
  meters: 'windows',
  dialCollar: 'deep',
  controls: 'capsule',
};

describe("a DSP skin's device, read", () => {
  it('reads every choice of its sections, screens, meters, dials and controls', () => {
    expect(shapeOf(DEVICE)).toEqual(DEVICE);
  });

  it('drops a word it does not know and a size out of bounds, and keeps the rest', () => {
    expect(
      shapeOf({
        sectionHead: 'ribbon',
        sectionLabel: 'right',
        sectionEdge: 'glowing',
        sectionPad: 60,
        sectionGap: 1,
        screen: 'hologram',
        meters: 'floating',
        dialCollar: 'gold',
        controls: 'slider',
        mainDial: 1.2,
      }),
    ).toEqual({ mainDial: 1.2 });
  });

  it("reads a head's fill and ink, a screw's and a collar's colour for each window ink", () => {
    const pack = packOf({
      dark: plate('#101010', {
        headFill: { colour: '#2a1a10' },
        headInk: '#ffd8bc',
        screw: '#b0b4b8',
        collar: '#00000066',
      }),
      light: plate('#f0f0f0', { headInk: 'ink', screw: '#5a5e62' }),
    });
    expect(pack.rack?.dark.stage).toEqual({
      headFill: { colour: '#2a1a10' },
      headInk: '#ffd8bc',
      screw: '#b0b4b8',
      collar: '#00000066',
    });
    expect(pack.rack?.light.stage).toEqual({ screw: '#5a5e62' });
  });
});

describe("a DSP skin's device, drawn", () => {
  it('names each choice on the root, and none it leaves out or leaves to the theme', () => {
    const recipe = packOf({
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      stage: DEVICE,
    }).rack;
    if (!recipe) {
      throw new Error('no rack');
    }
    expect(stageShapeAttributes(recipe)).toEqual({
      rackHead: 'tab',
      rackLabel: 'centre',
      rackEdge: 'sunk',
      rackScreen: 'screws',
      rackMeters: 'windows',
      rackCollar: 'deep',
      rackControls: 'capsule',
      rackSpaced: '',
    });
    const plain = packOf({
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      stage: { dialCollar: 'none', controls: 'theme', mainDial: 1.2 },
    }).rack;
    if (!plain) {
      throw new Error('no rack');
    }
    expect(stageShapeAttributes(plain)).toEqual({});
  });

  it('heads open groups with their brackets whatever head and edge are named', () => {
    const recipe = packOf({
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      stage: { sections: 'open', sectionHead: 'band', sectionEdge: 'raised' },
    }).rack;
    if (!recipe) {
      throw new Error('no rack');
    }
    expect(stageShapeAttributes(recipe)).toEqual({ rackHead: 'open' });
  });

  it("writes a section's room, a head's fill and ink, a screw and a collar as the card's variables", () => {
    const pack = packOf({
      dark: plate('#101010', {
        headFill: { colour: '#2a1a10' },
        headInk: '#ffd8bc',
        screw: '#b0b4b8',
        collar: '#00000066',
      }),
      light: plate('#f0f0f0'),
      stage: { sectionPad: 14, sectionGap: 16 },
    });
    if (!pack.rack) {
      throw new Error('no rack');
    }
    const css = rackSkinCss(pack.rack, {});
    expect(css).toContain(
      '--rack-head-fill: linear-gradient(#2a1a10, #2a1a10);',
    );
    expect(css).toContain('--rack-head-ink: #ffd8bc;');
    expect(css).toContain('--rack-screw: #b0b4b8;');
    expect(css).toContain('--rack-collar: #00000066;');
    expect(css).toContain('--rack-section-pad: 14px;');
    expect(css).toContain('--rack-section-gap: 16px;');
  });

  // Six skins drawn before the themes had devices still say how a stage's
  // parts stand on its card, which this app draws no longer.
  it('reads a skin that still arranges its stages as the same skin without it', () => {
    const skin = {
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      stage: DEVICE,
    };
    const layout = { plan: 'strips', lead: { as: 'fader', size: 1.4 } };
    const read = packOf({ ...skin, layout });
    expect(read).toEqual(packOf(skin));
    expect(read.rack?.stage).toEqual(shapeOf(DEVICE));
    expect(read.rack?.stage).toMatchObject({ sectionHead: 'tab' });
  });
});
