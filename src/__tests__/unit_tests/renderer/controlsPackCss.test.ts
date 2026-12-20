/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A knobs-and-sliders pack's stylesheet, as the app writes it
 * (`controlsPackCss.ts`): only what the app spells itself, from the pack's
 * checked numbers, colours and pictures.
 */

import {
  controlColourCss,
  controlsPackCss,
  layerClass,
} from 'renderer/store/controlsPackCss';
import {
  PIXEL,
  controlsPack,
  sliderWithPane,
} from '../../utils/controlsPackKit';

const sheetOf = (overrides: Record<string, unknown> = {}) => {
  const pack = controlsPack('test-brass', overrides);
  if (!pack.controls) {
    throw new Error('no controls');
  }
  return controlsPackCss(pack.id, pack.controls, pack.pictures);
};

describe('a knobs-and-sliders pack’s sheet', () => {
  it('draws each layer by a class of its own: placed, and painted or pictured', () => {
    const sheet = sheetOf();
    // The knob's pointer: a stencil filled with the accent, turned about the knob's centre.
    expect(sheet).toContain(
      `.${layerClass('test-brass', 'k', 1)} { left: 17%; top: 17%; width: 66%; height: 66%; --ctl-op: 1; transform-origin: 50% 50%; -webkit-mask-image: url("${PIXEL}"); mask-image: url("${PIXEL}"); background-color: var(--accent); }`,
    );
    // The handle's cap, drawn as it is.
    expect(sheet).toContain(
      `.${layerClass('test-brass', 'c', 0)} { left: 0%; top: 0%; width: 100%; height: 100%; --ctl-op: 1; background-image: url("${PIXEL}"); }`,
    );
  });

  it('turns an off-centre layer about the knob’s centre', () => {
    const sheet = sheetOf({
      knob: {
        layers: [
          {
            picture: 'pointer',
            x: 0.5,
            y: 0.25,
            w: 0.1,
            h: 0.3,
            turn: 'value',
          },
        ],
      },
    });
    // Its own box runs from 0.1 to 0.4 down the knob; the knob's centre is
    // 0.4 below its top, which is 133.333% of its height.
    expect(sheet).toContain('transform-origin: 50% 133.333%;');
  });

  it('cuts a shape’s light by the shape, the light drawn under it to be held still', () => {
    const sheet = sheetOf({
      knob: { layers: [{ picture: 'pointer', turn: 'value', shade: 'body' }] },
    });
    const name = layerClass('test-brass', 'k', 0);
    expect(sheet).toContain(
      `.${name} { left: 0%; top: 0%; width: 100%; height: 100%; --ctl-op: 1; transform-origin: 50% 50%; -webkit-mask-image: url("${PIXEL}"); mask-image: url("${PIXEL}"); }`,
    );
    expect(sheet).toContain(
      `.${name}::before { background-image: url("${PIXEL}"); }`,
    );
    // The shape is never drawn as its own picture.
    expect(sheet).not.toContain(
      `.${name} { left: 0%; top: 0%; width: 100%; height: 100%; --ctl-op: 1; transform-origin: 50% 50%; background-image`,
    );
  });

  it('says where a lamp stroke’s colours run to: its own, or the window’s second', () => {
    const lamps = (to?: string) =>
      sheetOf({
        knob: {
          layers: [{ picture: 'body' }],
          ring: {
            r: 30,
            track: [],
            value: [
              {
                width: 2,
                colour: 'accent',
                lamps: { count: 3, fill: 0.5, ...(to ? { to } : {}) },
              },
            ],
          },
        },
      });
    expect(lamps('second')).toContain(
      '--ctl-v0-to: var(--rainbow-7, var(--accent));',
    );
    expect(lamps()).toContain('--ctl-v0-to: var(--accent);');
  });

  it('cuts a ring’s lamp pictures by a class for each stroke that draws them', () => {
    const sheet = sheetOf({
      knob: {
        layers: [{ picture: 'body' }],
        ring: {
          r: 30,
          track: [
            { width: 2, colour: 'accent' },
            {
              width: 2,
              colour: 'accent',
              lamps: {
                count: 5,
                fill: 0.3,
                shape: { picture: 'pointer', size: 3 },
              },
            },
          ],
          value: [
            {
              width: 2,
              colour: 'accent',
              lamps: {
                count: 5,
                fill: 0.3,
                shape: { picture: 'pointer', size: 3 },
              },
            },
          ],
        },
      },
    });
    expect(sheet).toMatch(
      /\.ctl-test-brass-kst1 \{ -webkit-mask-image: url\("[^"]+"\); mask-image: url\("[^"]+"\); \}/,
    );
    expect(sheet).toContain('.ctl-test-brass-ksv0 {');
    // A stroke drawn as a line has no picture to cut.
    expect(sheet).not.toContain('ctl-test-brass-kst0');
  });

  it('says the handle’s rail, fill and scale in the names the sliders read, on its three hosts', () => {
    const sheet = sheetOf();
    expect(sheet).toContain(
      ":root[data-slider-cap='pk-test-brass'][data-slider-cap] .range, :root[data-slider-cap='pk-test-brass'][data-slider-cap] .player-band, .slider-art.slider-art--pk-test-brass {",
    );
    expect(sheet).toContain('--cap-reach: 1.2;');
    expect(sheet).toContain(
      '--rail-bg: linear-gradient(90deg, var(--surface-block) 0%, var(--border-panel) 100%);',
    );
    // One colour across the fill is a fill of that colour.
    expect(sheet).toContain(
      '--rail-fill-stops: var(--cap-c, var(--rail-c, var(--accent))), var(--cap-c, var(--rail-c, var(--accent)));',
    );
    expect(sheet).toContain('--rail-tick-thick: 2px;');
  });

  it('gives the knob its ring’s colours and the switch its ring’s and sign’s', () => {
    const sheet = sheetOf();
    expect(sheet).toContain(
      '.knob--pk-test-brass { --ctl-t0: var(--border-panel); --ctl-v0: var(--accent); --ctl-m: var(--text-faint); }',
    );
    expect(sheet).toContain(
      '.power-key--pk-test-brass { --ctl-ring-w: 2px; --ctl-ring-off: var(--border-panel); --ctl-ring-on: var(--accent); }',
    );
  });

  it('writes nothing for a part the pack does not bring', () => {
    const sheet = sheetOf({ slider: undefined, power: undefined });
    expect(sheet).not.toContain('data-slider-cap');
    expect(sheet).not.toContain('power-key');
    expect(sheet).toContain('.knob--pk-test-brass');
  });
});

describe('the cap a theme’s switch wears', () => {
  // Each picture its own address, so which one a line names can be told.
  const pictures = {
    body: 'blob:body',
    pointer: 'blob:pointer',
    cap: 'blob:cap',
    key: 'blob:key',
  };
  const capSheet = (cap: unknown[]) => {
    const pack = controlsPack('test-brass', {
      slider: { ...controlsPack().controls?.slider, cap },
    });
    if (!pack.controls) {
      throw new Error('no controls');
    }
    return controlsPackCss(pack.id, pack.controls, pictures);
  };
  const worn = ":root[data-slider-cap='pk-test-brass'][data-slider-cap]";

  it('is the cap’s own picture at rest, and the one it lights to under the pointer', () => {
    const sheet = capSheet([
      { picture: 'cap', when: 'rest' },
      // A stencil, a light added over it and a faint part are pieces of a
      // cap, not the cap.
      { picture: 'key', when: 'hover', paint: 'accent' },
      { picture: 'pointer', when: 'hover', blend: 'add' },
      { picture: 'pointer', when: 'hover', opacity: 0.5 },
      { picture: 'body', when: 'hover' },
    ]);
    expect(sheet).toContain(
      `${worn} { --cap-face-rest: url("blob:cap"); --cap-face-lit: url("blob:body"); }`,
    );
    expect(sheet).toContain(
      `${worn}[data-window-ink='dark'] { --cap-face-rest: url("blob:cap"); --cap-face-lit: url("blob:body"); }`,
    );
  });

  it('lights to its rest picture when it has none of its own, and reads an always layer as its rest', () => {
    const sheet = capSheet([
      { picture: 'cap', when: 'always' },
      { picture: 'key', when: 'hover', paint: 'accent' },
    ]);
    expect(sheet).toContain(
      `${worn} { --cap-face-rest: url("blob:cap"); --cap-face-lit: url("blob:cap"); }`,
    );
  });

  it('takes each window’s own picture, and gives a window with none back to the switch’s own block', () => {
    const both = capSheet([
      { picture: 'cap', when: 'rest', window: 'dark' },
      { picture: 'body', when: 'rest', window: 'light' },
    ]);
    expect(both).toContain(`${worn} { --cap-face-rest: url("blob:cap");`);
    expect(both).toContain(
      `${worn}[data-window-ink='dark'] { --cap-face-rest: url("blob:body");`,
    );
    const darkOnly = capSheet([
      { picture: 'cap', when: 'rest', window: 'dark' },
    ]);
    expect(darkOnly).toContain(
      `${worn}[data-window-ink='dark'] { --cap-face-rest: initial; --cap-face-lit: initial; }`,
    );
  });

  it('writes no cap for a cap made only of stencils (the control)', () => {
    const sheet = capSheet([
      { picture: 'cap', when: 'rest', paint: 'band' },
      { picture: 'cap', when: 'hover', paint: 'accent' },
    ]);
    expect(sheet).not.toContain('--cap-face');
    // The sheet itself is still written.
    expect(sheet).toContain('--cap-reach: 1.2;');
  });
});

describe('a control’s colour, as CSS', () => {
  it('is the accent, the band’s own, or the pack’s colour as the app spells it', () => {
    expect(controlColourCss('accent')).toBe('var(--accent)');
    expect(controlColourCss('band')).toBe(
      'var(--cap-c, var(--rail-c, var(--accent)))',
    );
    expect(controlColourCss('#A0B0C0')).toBe('#a0b0c0');
    expect(
      controlColourCss({ from: 'band', l: 0.2, c: 0.5, min: 0, max: 0.9 }),
    ).toBe(
      'oklch(from var(--cap-c, var(--rail-c, var(--accent))) clamp(0, calc(l + 0.2), 0.9) calc(c * 0.5) h)',
    );
    expect(
      controlColourCss({ mix: 'band', share: 0.25, over: 'transparent' }),
    ).toBe(
      'color-mix(in srgb, var(--cap-c, var(--rail-c, var(--accent))) 25%, transparent)',
    );
  });

  it('writes a slider’s pane for the two boxes the sliders stand in and the two sections that wear it on the plate, while it is worn and its pane kept', () => {
    const sheet = sheetOf(sliderWithPane());
    const worn =
      ":root[data-slider-cap='pk-test-brass'][data-slider-cap]:not([data-slider-pane='app'])";
    expect(sheet).toContain(
      `${worn} .main-content, ${worn} .player-bands, ${worn} .workspace-tab-panel--eq > .workspace-tab-panel__scroll, ${worn} .graph-card-panel__scroll { `,
    );
    expect(sheet).toContain(
      `--slider-pane-layers: url("${PIXEL}") 0% 0% / 64px 64px repeat, linear-gradient(180deg, `,
    );
    // The strength held at the cap: the box's own colour laid back at 65%.
    expect(sheet).toContain('--slider-pane-veil: 65%;');
    expect(sheet).toContain('--slider-pane-blend: multiply, normal;');
    expect(sheet).toContain(
      '--slider-pane-ground: var(--slider-pane-under); }',
    );
    // A handle with no pane writes none.
    expect(sheetOf()).not.toContain('--slider-pane');
  });
});
