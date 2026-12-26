/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  PANEL_SIDES,
  type IControlLayer,
  type IControlsRecipe,
  type IKnobStroke,
  type IPanelLegend,
  type ISliderPanel,
  type ISliderRecipe,
  type TAcross,
  type TControlColour,
  type TPanelSide,
} from '../../common/controlsPack';
import { lookColourCss, type TLookColour } from '../../common/lookPackColour';
import { surfaceLines } from './lookPackCss';

/**
 * A KNOBS-AND-SLIDERS PACK'S CSS, written by the app from the pack's
 * checked recipe (`controlsPack.ts`): colours the app spells itself, numbers
 * in bounds, pictures by the addresses the app made for the data the
 * reader let through (`data:image/(webp|png);base64,…`,
 * `packPictureUrls.ts`). Nothing of the pack reaches the
 * stylesheet as text of its own, and its id is the Store's checked
 * `[a-z][a-z0-9-]` one.
 *
 * Each layer of a control is a class of its own (`layerClass`) on an element
 * the drawer puts in the control's box (`ControlLayers`): where it stands,
 * how opaque, and its picture drawn as it is or as a stencil filled with a
 * colour. When it shows, whether it turns or lights, and for which window,
 * are said on the element and drawn by the app's own sheet
 * (`_controlsPack.scss`). A handle's rail, fill and scale are the figures
 * the app's sliders already read (`SliderCaps.scss`, `_rangeScale.scss`).
 */

/** Three decimals at most, so a number is never written as `1e-7`. */
const num = (value: number) => String(Math.round(value * 1000) / 1000);
const pct = (share: number) => `${num(share * 100)}%`;
const px = (value: number) => `${num(value)}px`;

/** A picture is quoted as the app writes it: its own address for data the parser let through. */
const url = (data: string) => `url("${data}")`;

/** Where a control's own colours come from on each kind of host. */
const ROLE_CSS = {
  accent: 'var(--accent)',
  // The band's colour: the cap's own, else the rail's, else the accent on a
  // knob or a switch, which have no band.
  band: 'var(--cap-c, var(--rail-c, var(--accent)))',
  // The window's second colour, the far end of its rainbow; the accent in a
  // window with one colour.
  second: 'var(--rainbow-7, var(--accent))',
} as const;

/** The CSS the app writes for a control's colour. */
export const controlColourCss = (
  colour: TControlColour | 'transparent',
): string => {
  if (colour === 'accent' || colour === 'band' || colour === 'second') {
    return ROLE_CSS[colour];
  }
  if (typeof colour === 'object' && 'from' in colour) {
    if (
      colour.from === 'accent' ||
      colour.from === 'band' ||
      colour.from === 'second'
    ) {
      const lightness = `clamp(${num(colour.min)}, calc(l + ${num(colour.l)}), ${num(colour.max)})`;
      return `oklch(from ${ROLE_CSS[colour.from]} ${lightness} calc(c * ${num(colour.c)}) h)`;
    }
    return lookColourCss(colour as TLookColour);
  }
  if (typeof colour === 'object' && 'mix' in colour) {
    return `color-mix(in srgb, ${controlColourCss(colour.mix)} ${num(colour.share * 100)}%, ${controlColourCss(colour.over)})`;
  }
  return lookColourCss(colour);
};

/** The class a pack's layer is drawn by: its pack, its part and its place in it. */
export const layerClass = (id: string, part: 'k' | 'c' | 'p', index: number) =>
  `ctl-${id}-${part}${index}`;

const layerCss = (
  id: string,
  part: 'k' | 'c' | 'p',
  index: number,
  layer: IControlLayer<string>,
  pictures: Record<string, string>,
): string | undefined => {
  const data = pictures[layer.picture];
  if (data === undefined) {
    return undefined;
  }
  const place = [
    `left: ${pct(layer.x - layer.w / 2)};`,
    `top: ${pct(layer.y - layer.h / 2)};`,
    `width: ${pct(layer.w)};`,
    `height: ${pct(layer.h)};`,
    `--ctl-op: ${num(layer.opacity)};`,
    // A knob's layer turns about the knob's centre, wherever it stands.
    ...(part === 'k'
      ? [
          `transform-origin: ${pct((0.5 - layer.x + layer.w / 2) / layer.w)} ${pct((0.5 - layer.y + layer.h / 2) / layer.h)};`,
        ]
      : []),
  ].join(' ');
  const shade =
    'shade' in layer && typeof layer.shade === 'string'
      ? pictures[layer.shade]
      : undefined;
  if (shade !== undefined) {
    // The shape cuts the light, which its own sheet holds still
    // (`ControlsPack.scss`, `[data-shade]`).
    return [
      `.${layerClass(id, part, index)} { ${place} -webkit-mask-image: ${url(data)}; mask-image: ${url(data)}; }`,
      `.${layerClass(id, part, index)}::before { background-image: ${url(shade)}; }`,
    ].join('\n');
  }
  const look =
    layer.paint === undefined
      ? `background-image: ${url(data)};`
      : [
          `-webkit-mask-image: ${url(data)};`,
          `mask-image: ${url(data)};`,
          `background-color: ${controlColourCss(layer.paint)};`,
        ].join(' ');
  return `.${layerClass(id, part, index)} { ${place} ${look} }`;
};

const acrossCss = (face: TAcross) =>
  face.length === 1
    ? `${controlColourCss(face[0][0])}, ${controlColourCss(face[0][0])}`
    : face
        .map(([colour, at]) => `${controlColourCss(colour)} ${num(at)}%`)
        .join(', ');

/** A handle's figures: the hand's reach, its rail, its fill and its scale, in the names the sliders read. */
const sliderFigures = (slider: ISliderRecipe): string => {
  const figures: string[] = [`--cap-reach: ${num(slider.reach)};`];
  const { rail, fill, scale } = slider;
  if (rail) {
    figures.push(
      `--rail-w: ${px(rail.width)};`,
      `--rail-bg: linear-gradient(90deg, ${acrossCss(rail.face)});`,
      `--rail-edge: ${
        rail.edge
          ? `inset 0 0 0 ${px(rail.edge.width)} ${controlColourCss(rail.edge.colour)}`
          : 'none'
      };`,
    );
  }
  if (fill) {
    figures.push(
      `--rail-fill-w: ${px(fill.width)};`,
      `--rail-fill-stops: ${acrossCss(fill.face)};`,
    );
  }
  if (scale?.reach) {
    figures.push(
      `--rail-tick-long: ${px(scale.reach.long)};`,
      `--rail-tick-mid: ${px(scale.reach.mid)};`,
      `--rail-tick-short: ${px(scale.reach.short)};`,
    );
  }
  if (scale?.reachRight) {
    figures.push(
      `--rail-tick-long-r: ${px(scale.reachRight.long)};`,
      `--rail-tick-mid-r: ${px(scale.reachRight.mid)};`,
      `--rail-tick-short-r: ${px(scale.reachRight.short)};`,
    );
  }
  if (scale?.clear !== undefined) {
    figures.push(`--rail-tick-clear: ${px(scale.clear)};`);
  }
  if (scale?.thick !== undefined) {
    figures.push(`--rail-tick-thick: ${px(scale.thick)};`);
  }
  if (scale?.colour !== undefined) {
    figures.push(`--rail-tick-ink: ${controlColourCss(scale.colour)};`);
  }
  if (scale?.strength) {
    figures.push(
      `--range-tick-long: ${pct(scale.strength.long)};`,
      `--range-tick-mid: ${pct(scale.strength.mid)};`,
      `--range-tick-short: ${pct(scale.strength.short)};`,
    );
  }
  if (scale?.zero) {
    figures.push(
      `--rail-zero-w: ${px(scale.zero.width)};`,
      `--rail-zero-h: ${px(scale.zero.height)};`,
      `--rail-zero-clear: ${px(scale.zero.clear)};`,
    );
    if (scale.zero.colour !== undefined) {
      figures.push(`--rail-zero-ink: ${controlColourCss(scale.zero.colour)};`);
    }
  }
  return figures.join(' ');
};

/** The hosts a pack's handle is worn on: the EQ page's sliders, the amp's faders, and its own pictures. */
const sliderHosts = (id: string) =>
  [
    // Doubled, to outrank the app's own defaults for these figures wherever
    // the window's sheets stand: a pack's sheet is not always the last.
    `:root[data-slider-cap='pk-${id}'][data-slider-cap] .range`,
    `:root[data-slider-cap='pk-${id}'][data-slider-cap] .player-band`,
    `.slider-art.slider-art--pk-${id}`,
  ].join(', ');

/**
 * THE CAP AS A SWITCH'S BLOCK: under a worn theme whose mark is a key, a
 * switch's block is the cap of the faders worn (`ThemeControls.scss`, Ivan,
 * 2026-12-16), so the two are one piece of hardware. The cap's own picture
 * at rest, and the one it lights to under the pointer (the rest one again
 * when it has none of its own), for the window it is drawn on.
 *
 * Only a layer drawn as it is: a stencil filled with a colour (`paint`), a
 * light added over the rest (`blend`) or a part shown faint is a piece of a
 * cap, not the cap.
 */
const capFaceLines = (
  cap: readonly IControlLayer<string>[],
  pictures: Record<string, string>,
  window: 'dark' | 'light',
): string[] => {
  const whole = (layer: IControlLayer<string>) =>
    layer.paint === undefined &&
    layer.blend === undefined &&
    layer.opacity >= 1 &&
    (layer.window === undefined || layer.window === window) &&
    pictures[layer.picture] !== undefined;
  const rest =
    cap.find((layer) => whole(layer) && layer.when === 'rest') ??
    cap.find((layer) => whole(layer) && layer.when === 'always');
  if (!rest) {
    return [];
  }
  const lit =
    cap.find(
      (layer) =>
        whole(layer) &&
        layer.when === 'hover' &&
        layer.picture !== rest.picture,
    ) ?? rest;
  return [
    `--cap-face-rest: ${url(pictures[rest.picture])};`,
    `--cap-face-lit: ${url(pictures[lit.picture])};`,
  ];
};

/**
 * The cap's faces on the root while the pack's handle is worn, for a dark
 * window and a light one. A window the cap has no whole picture for takes
 * the other's back (`initial`), and the switch keeps the window's own block.
 */
const capFaceRules = (
  id: string,
  cap: readonly IControlLayer<string>[],
  pictures: Record<string, string>,
): string[] => {
  const worn = `:root[data-slider-cap='pk-${id}'][data-slider-cap]`;
  const dark = capFaceLines(cap, pictures, 'dark');
  const light = capFaceLines(cap, pictures, 'light');
  if (dark.length === 0 && light.length === 0) {
    return [];
  }
  const lightLines =
    light.length > 0
      ? light
      : ['--cap-face-rest: initial;', '--cap-face-lit: initial;'];
  return [
    ...(dark.length > 0 ? [`${worn} { ${dark.join(' ')} }`] : []),
    `${worn}[data-window-ink='dark'] { ${lightLines.join(' ')} }`,
  ];
};

/**
 * The lines between the bands, as the one background the divider draws and
 * its width: two lines a line apart, or a dark line with its lit side.
 */
const dividerFigures = (
  dividers: NonNullable<ISliderPanel['dividers']>,
): string[] => {
  if (dividers.style === 'none') {
    return ['--eq-divider-bg: transparent;'];
  }
  const width = dividers.width ?? 1;
  const ink =
    dividers.colour === undefined
      ? 'var(--eq-divider-ink)'
      : controlColourCss(dividers.colour);
  if (dividers.style === 'line') {
    return [`--eq-divider-w: ${px(width)};`, `--eq-divider-bg: ${ink};`];
  }
  if (dividers.style === 'double') {
    return [
      `--eq-divider-w: ${px(width * 3)};`,
      `--eq-divider-bg: linear-gradient(90deg, ${ink} 0 ${px(width)}, transparent ${px(width)} ${px(width * 2)}, ${ink} ${px(width * 2)});`,
    ];
  }
  const light =
    dividers.light === undefined
      ? 'color-mix(in srgb, #ffffff 14%, transparent)'
      : controlColourCss(dividers.light);
  return [
    `--eq-divider-w: ${px(width * 2)};`,
    `--eq-divider-bg: linear-gradient(90deg, ${ink} 0 ${px(width)}, ${light} ${px(width)});`,
  ];
};

/** A printed legend's figures, by the name its sheet reads them under. */
const legendFigures = (name: string, legend: IPanelLegend): string[] => [
  ...(legend.colour === undefined
    ? []
    : [`--eq-${name}-ink: ${controlColourCss(legend.colour)};`]),
  ...(legend.type === 'mono' ? [`--eq-${name}-font: var(--panel-mono);`] : []),
  ...(legend.caps === undefined
    ? []
    : [`--eq-${name}-case: ${legend.caps ? 'uppercase' : 'none'};`]),
];

/** The panel's dividers, numbers, labels and readouts, as the EQ page's sheets read them. */
const panelFigures = (panel: ISliderPanel | undefined): string[] => {
  if (!panel) {
    return [];
  }
  const { dividers, numbers, labels, readouts } = panel;
  return [
    ...(dividers ? dividerFigures(dividers) : []),
    ...(numbers ? legendFigures('num', numbers) : []),
    ...(numbers?.zero === undefined
      ? []
      : [`--eq-num-zero: ${controlColourCss(numbers.zero)};`]),
    ...(labels ? legendFigures('label', labels) : []),
    ...(labels?.plate === undefined
      ? []
      : [`--eq-label-plate: ${controlColourCss(labels.plate)};`]),
    ...(readouts ? legendFigures('readout', readouts) : []),
    ...(readouts?.window === undefined
      ? []
      : [
          `--eq-readout-window: ${controlColourCss(readouts.window)};`,
          '--eq-readout-pad: 4px;',
        ]),
    ...(readouts?.edge === undefined
      ? []
      : [`--eq-readout-edge: ${controlColourCss(readouts.edge)};`]),
  ];
};

/** The window each side of a panel is drawn on: a light one wears dark ink. */
const SIDE_WINDOW: Record<TPanelSide, string> = {
  dark: ":not([data-window-ink='dark'])",
  light: "[data-window-ink='dark']",
};

/**
 * The pane a pack's handle stands in, on the boxes the sliders stand in,
 * while that handle is worn and the window keeps the pack's pane
 * (`sliderPane.ts`): the variables those boxes read (`_sliderPane.scss`,
 * `_miniPlayerTheme.scss`), and the ground they lay the texture on, each
 * box's own (`--slider-pane-under`). Written on the boxes and not the root,
 * so that ground is the box's colour, not the root's. A panel's side is a
 * second rule on the same boxes for its window, which outranks the first by
 * that one condition, so a part it leaves out stays the panel's own.
 */
const sliderPaneRule = (
  id: string,
  slider: ISliderRecipe,
  pictures: Record<string, string>,
): string | undefined => {
  // A panel's face is the device's own and takes the pane's place: drawn
  // whole, its strength read up to 1 (`lookPack.ts`), so no veil is left.
  const lines = [
    ...surfaceLines(
      'slider',
      ['pane'],
      { pane: slider.panel?.face ?? slider.pane },
      pictures,
    ),
    ...panelFigures(slider.panel),
  ];
  const sides = PANEL_SIDES.flatMap((name) => {
    const side = slider.panel?.[name];
    const sideLines = side
      ? [
          ...surfaceLines('slider', ['pane'], { pane: side.face }, pictures),
          ...panelFigures(side),
        ]
      : [];
    return sideLines.length === 0 ? [] : [{ name, sideLines }];
  });
  if (lines.length === 0 && sides.length === 0) {
    return undefined;
  }
  const worn = `:root[data-slider-cap='pk-${id}'][data-slider-cap]:not([data-slider-pane='app'])`;
  // The boxes the face may be laid on: the bands' own box and the compact
  // player's, and the whole section the bands stand in under their tabs, on
  // the EQ page and in the graph's card, which wears it on the plate so one
  // ground fills the section (`DevicePlate.scss`). Only the box whose
  // stylesheet lays the face draws it; on the others these are words
  // nothing reads.
  const boxes = (root: string) =>
    [
      '.main-content',
      '.player-bands',
      '.workspace-tab-panel--eq > .workspace-tab-panel__scroll',
      '.graph-card-panel__scroll',
    ]
      .map((box) => `${root} ${box}`)
      .join(', ');
  return [
    `${boxes(worn)} { ${[...lines, '--slider-pane-ground: var(--slider-pane-under);'].join(' ')} }`,
    ...sides.map(
      ({ name, sideLines }) =>
        `${boxes(worn + SIDE_WINDOW[name])} { ${sideLines.join(' ')} }`,
    ),
  ].join(' ');
};

/** The class a ring stroke's lamp pictures are cut by: its pack, track or value, and its place. */
export const lampShapeClass = (id: string, run: 't' | 'v', index: number) =>
  `ctl-${id}-ks${run}${index}`;

/** The pictures a knob's lamps are cut out of, one class for each stroke that has one. */
const lampShapeRules = (
  id: string,
  recipe: IControlsRecipe,
  pictures: Record<string, string>,
): string[] => {
  const ring = recipe.knob?.ring;
  if (!ring) {
    return [];
  }
  const runs: ['t' | 'v', IKnobStroke[]][] = [
    ['t', ring.track],
    ['v', ring.value],
  ];
  return runs.flatMap(([run, strokes]) =>
    strokes.flatMap((stroke, index) => {
      const shape = stroke.lamps?.shape;
      const data = shape === undefined ? undefined : pictures[shape.picture];
      return data === undefined
        ? []
        : [
            `.${lampShapeClass(id, run, index)} { -webkit-mask-image: ${url(data)}; mask-image: ${url(data)}; }`,
          ];
    }),
  );
};

/** The colours a knob's ring and marks are stroked in, by their place in the recipe. */
const knobColours = (recipe: IControlsRecipe): string[] => {
  const { knob } = recipe;
  if (!knob) {
    return [];
  }
  const colours: string[] = [];
  knob.ring?.track.forEach((stroke, index) =>
    colours.push(`--ctl-t${index}: ${controlColourCss(stroke.colour)};`),
  );
  knob.ring?.value.forEach((stroke, index) =>
    colours.push(
      `--ctl-v${index}: ${controlColourCss(stroke.colour)};`,
      // Where its lamps run to: their own colour, unless the pack says another.
      ...(stroke.lamps
        ? [
            `--ctl-v${index}-to: ${controlColourCss(stroke.lamps.to ?? stroke.colour)};`,
          ]
        : []),
    ),
  );
  if (knob.marks) {
    colours.push(`--ctl-m: ${controlColourCss(knob.marks.colour)};`);
  }
  return colours;
};

/** The whole sheet for one pack: every part it brings, wherever it is worn or shown. */
export const controlsPackCss = (
  id: string,
  recipe: IControlsRecipe,
  pictures: Record<string, string>,
): string => {
  const rules: string[] = [];
  const add = (
    part: 'k' | 'c' | 'p',
    layers: readonly IControlLayer<string>[],
  ) =>
    layers.forEach((layer, index) => {
      const rule = layerCss(id, part, index, layer, pictures);
      if (rule !== undefined) {
        rules.push(rule);
      }
    });
  if (recipe.knob) {
    add('k', recipe.knob.layers);
    const { turned } = recipe.knob;
    if (turned && pictures[turned.picture] !== undefined) {
      // After the first layer's own rule and in its box: its steps side by
      // side, the one for the dial's angle shown (`PackDial`). The mask and
      // the paint of that layer, if it has them, are the older app's drawing.
      rules.push(
        `.${layerClass(id, 'k', 0)}[data-turned] { background-image: var(--dial-cap, none), ${url(pictures[turned.picture])}; background-size: 100% 100%, ${turned.frames * 100}% 100%; -webkit-mask-image: none; mask-image: none; background-color: transparent; }`,
      );
    }
    const colours = knobColours(recipe);
    if (colours.length > 0) {
      rules.push(`.knob--pk-${id} { ${colours.join(' ')} }`);
    }
    rules.push(...lampShapeRules(id, recipe, pictures));
  }
  if (recipe.power) {
    add('p', recipe.power.layers);
    const { ring, glyph } = recipe.power;
    const switchFigures = [
      ring &&
        `--ctl-ring-w: ${px(ring.width)}; --ctl-ring-off: ${controlColourCss(ring.off)}; --ctl-ring-on: ${controlColourCss(ring.on)};`,
      glyph &&
        `--ctl-glyph-off: ${controlColourCss(glyph.off)}; --ctl-glyph-on: ${controlColourCss(glyph.on)};`,
    ].filter((figures): figures is string => typeof figures === 'string');
    if (switchFigures.length > 0) {
      rules.push(`.power-key--pk-${id} { ${switchFigures.join(' ')} }`);
    }
  }
  if (recipe.slider) {
    add('c', recipe.slider.cap);
    rules.push(`${sliderHosts(id)} { ${sliderFigures(recipe.slider)} }`);
    rules.push(...capFaceRules(id, recipe.slider.cap, pictures));
    const pane = sliderPaneRule(id, recipe.slider, pictures);
    if (pane !== undefined) {
      rules.push(pane);
    }
  }
  return rules.join('\n');
};
