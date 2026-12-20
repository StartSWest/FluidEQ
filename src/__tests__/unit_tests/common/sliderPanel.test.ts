/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The whole panel a slider pack brings (Ivan, 2026-12-14: "the slider theme
 * really change including the dividers so they can match real devices"):
 * its face, the lines between the bands, the dB numbers, the frequency
 * labels and the readouts. Read part by part as the rest of a pack is: one
 * this app cannot read is dropped and the app's own drawn in its place,
 * never the whole panel or the slider lost for it.
 */

import { readLookPack } from 'common/lookPack';
import { controlsPackCss } from 'renderer/store/controlsPackCss';
import { SLIDER_PANE, controlsPackFile } from '../../utils/controlsPackKit';

/** A walnut console's panel, every part given. */
const PANEL = {
  face: {
    strength: 0.9,
    layers: [{ picture: 'cap', width: 64, height: 64 }],
  },
  dividers: { style: 'groove', colour: '#1c1208', light: '#6a4a28', width: 1 },
  numbers: { colour: '#e8d8b8', type: 'mono', caps: false, zero: '#ff5a3c' },
  labels: { colour: '#f0e4c8', caps: true, plate: '#2a1a0c' },
  readouts: {
    colour: '#ff6a3a',
    type: 'mono',
    window: '#120804',
    edge: '#3a2818',
  },
};

const sliderOf = (panel: unknown, pane: unknown = SLIDER_PANE) => {
  const file = controlsPackFile('test-brass');
  const read = readLookPack(
    JSON.stringify({
      ...file,
      controls: {
        ...file.controls,
        slider: { ...file.controls.slider, pane, panel },
      },
    }),
  );
  if (!read.ok) {
    throw new Error(read.reason);
  }
  const { slider } = read.pack.controls ?? {};
  if (!slider) {
    throw new Error('no slider');
  }
  return { slider, pack: read.pack };
};

describe("a slider pack's panel", () => {
  it('reads every part, its face drawn whole where a pane is held at the cap', () => {
    const { slider } = sliderOf(PANEL);
    expect(slider.panel?.face?.strength).toBe(0.9);
    expect(slider.pane?.strength).toBe(0.35);
    expect(slider.panel?.dividers).toEqual({
      style: 'groove',
      colour: '#1c1208',
      light: '#6a4a28',
      width: 1,
    });
    expect(slider.panel?.numbers).toEqual({
      colour: '#e8d8b8',
      type: 'mono',
      caps: false,
      zero: '#ff5a3c',
    });
    expect(slider.panel?.labels).toEqual({
      colour: '#f0e4c8',
      caps: true,
      plate: '#2a1a0c',
    });
    expect(slider.panel?.readouts).toEqual(PANEL.readouts);
  });

  it('drops a part it cannot read and keeps the others', () => {
    const { slider } = sliderOf({
      ...PANEL,
      dividers: { style: 'zigzag', colour: '#1c1208' },
      numbers: { colour: 'not a colour', type: 'gothic', caps: 'yes' },
      labels: { ...PANEL.labels, plate: 42 },
    });
    expect(slider.panel).not.toHaveProperty('dividers');
    expect(slider.panel).not.toHaveProperty('numbers');
    expect(slider.panel?.labels).toEqual({ colour: '#f0e4c8', caps: true });
    expect(slider.panel?.readouts).toEqual(PANEL.readouts);
    expect(slider.panel?.face?.strength).toBe(0.9);
  });

  it('keeps a divider’s style when its width is out of reach, and leaves the width the app’s', () => {
    const { slider } = sliderOf({
      dividers: { style: 'double', width: 40 },
    });
    expect(slider.panel?.dividers).toEqual({ style: 'double' });
  });

  it('leaves the slider and its pane whole when the panel reads as nothing', () => {
    [
      'walnut',
      { dividers: 'groove', face: { strength: 1, layers: [] } },
    ].forEach((panel) => {
      const { slider } = sliderOf(panel);
      expect(slider.panel).toBeUndefined();
      expect(slider.cap).toHaveLength(2);
      expect(slider.pane?.strength).toBe(0.35);
    });
  });

  it('is drawn as the EQ page’s own variables, the face in the pane’s place with no veil', () => {
    const { pack } = sliderOf(PANEL);
    const css = controlsPackCss(pack.id, pack.controls ?? {}, pack.pictures);
    expect(css).toContain('--slider-pane-veil: 10%;');
    expect(css).toContain(
      '--eq-divider-bg: linear-gradient(90deg, #1c1208 0 1px, #6a4a28 1px);',
    );
    expect(css).toContain('--eq-divider-w: 2px;');
    expect(css).toContain('--eq-num-font: var(--panel-mono);');
    expect(css).toContain('--eq-num-zero: #ff5a3c;');
    expect(css).toContain('--eq-label-case: uppercase;');
    expect(css).toContain('--eq-label-plate: #2a1a0c;');
    expect(css).toContain('--eq-readout-window: #120804;');
    expect(css).toContain('--eq-readout-edge: #3a2818;');

    // With no panel, the pane is the pane, veiled as it always was, and no
    // figure of the panel is written: the app's own stand.
    const { pack: plain } = sliderOf(undefined);
    const plainCss = controlsPackCss(
      plain.id,
      plain.controls ?? {},
      plain.pictures,
    );
    expect(plainCss).toContain('--slider-pane-veil: 65%;');
    expect(plainCss).not.toContain('--eq-');
  });

  it('turns its dividers off with none, and draws one line or two a line apart', () => {
    const sheetWith = (dividers: unknown) => {
      const { pack } = sliderOf({ dividers });
      return controlsPackCss(pack.id, pack.controls ?? {}, pack.pictures);
    };
    expect(sheetWith({ style: 'none' })).toContain(
      '--eq-divider-bg: transparent;',
    );
    expect(sheetWith({ style: 'line', colour: '#1c1208', width: 2 })).toContain(
      '--eq-divider-bg: #1c1208;',
    );
    expect(sheetWith({ style: 'double', colour: '#1c1208' })).toContain(
      '--eq-divider-bg: linear-gradient(90deg, #1c1208 0 1px, transparent 1px 2px, #1c1208 2px);',
    );
  });
});
