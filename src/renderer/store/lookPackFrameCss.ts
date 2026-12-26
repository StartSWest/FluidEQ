/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  RAIL_MATERIAL_STRENGTH,
  RAIL_STRENGTH_WITHOUT_INK,
  type IFrameSkin,
  type IRailSkin,
  type TLitFace,
  type IThemeFrame,
  type TPagePaint,
} from '../../common/lookPackFrame';
import type { TSurfaceLayer } from '../../common/lookPack';
import type { TCornerShape } from '../../common/lookPackRim';
import { lookColourCss, type TLookColour } from '../../common/lookPackColour';
import { surfaceLayerCss } from './surfaceLayerCss';
import { luminance, parseCssColour, rgbToLab, toLinear } from '../utils/oklab';

/**
 * A worn theme's frame as the variables `ThemeRails.scss` reads
 * (`--frame-*`), written by the app from the pack's checked recipe
 * (`common/lookPackFrame.ts`): colours the app spells itself, numbers in
 * bounds, pictures by the addresses the app made for the data the reader
 * let through (`packPictureUrls.ts`). Nothing of the pack
 * reaches the sheet as text of its own.
 *
 * The shapes are written once; the colours for a dark window, and under
 * `data-window-ink='dark'` for a light one. A colour the dark window's dress
 * names and the light one's does not is taken back there (`initial`), so a
 * light window never wears an ink made for a dark one: what it leaves out
 * falls to the window's own.
 */

const px = (value: number) => `${Math.round(value * 100) / 100}px`;
const pct = (value: number) => `${Math.round(value * 1000) / 10}%`;

type TLine = [name: string, value: string];

const colourLine = (name: string, colour: TLookColour | undefined): TLine[] =>
  colour === undefined ? [] : [[name, lookColourCss(colour)]];

/** A page band's part: its colour, or the plate's own (`stage`). */
//
// The stage's band is laid over the plate's own colour, as it stands over
// the plate on the EQ page's head: on another page a see-through band
// (Bauhaus' two lines) showed that page's grey where the EQ page's head shows
// the plate's cream (Ivan, 2026-12-18: "el mismo colorcito amarillito que
// está en el main EQ, en el header, en todas las páginas").
const pageLine = (
  name: string,
  paint: TPagePaint | undefined,
  plateVar: string,
  under?: string,
): TLine[] => {
  if (paint !== 'stage') {
    return colourLine(name, paint);
  }
  return [
    [
      name,
      under === undefined
        ? `var(${plateVar})`
        : `var(${plateVar}), var(${under}, transparent)`,
    ],
  ];
};

/**
 * A page band of a colour of the theme's own, in the window's tint while the
 * sliders stand in the app's texture rather than the theme's (Ivan,
 * 2026-12-18, Blued Steel with a pink tint: "the bars are not changing with
 * the color tint of the app", "but only when use select texture of the app,
 * otherwise keeps the blue so it matches the texture of the slider"). Its
 * lightness, chroma and alpha are kept and its hue is the accent's, which
 * the tint sets. A band of the plate's own (`stage`) is the theme's material,
 * which no tint moves, and stays.
 */
const tintedPageBand = (paint: TPagePaint | undefined): TLine[] => {
  if (typeof paint !== 'string' || paint === 'stage') {
    return [];
  }
  const parsed = parseCssColour(paint);
  if (!parsed) {
    return [];
  }
  const lab = rgbToLab(parsed.rgb);
  const chroma = Math.hypot(lab.a, lab.b);
  const fixed = (value: number) => Number(value.toFixed(4)).toString();
  return [
    [
      '--frame-page-band',
      `oklch(from var(--accent) ${fixed(lab.l)} ${fixed(chroma)} h / ${fixed(parsed.alpha)})`,
    ],
  ];
};

/**
 * The tallest a strip along a rail may stand in the compact player, whose title
 * is a third lower than the window's: a garland or a row of keys drawn for the
 * window came up over the name there. px.
 */
const MAX_AMP_TRIM = 8;

/** A picture that runs along the rail once, as a moulding does. */
const isTrim = (layer: TSurfaceLayer) =>
  'picture' in layer &&
  layer.repeat === 'repeat-x' &&
  layer.height > MAX_AMP_TRIM;

const lowTrim = (layer: TSurfaceLayer): TSurfaceLayer => {
  if (!('picture' in layer) || !isTrim(layer)) {
    return layer;
  }
  const share = MAX_AMP_TRIM / layer.height;
  return { ...layer, width: layer.width * share, height: MAX_AMP_TRIM };
};

/** A rail's ground, edge and words. */
const railLines = (
  name: 'header' | 'bar',
  rail: IRailSkin,
  pictures: Record<string, string>,
): TLine[] => {
  const prefix = `--frame-${name}`;
  const drawn = (rail.layers ?? []).flatMap((layer) => {
    const css = surfaceLayerCss(layer, pictures);
    return css === undefined ? [] : [{ css, blend: layer.blend ?? 'normal' }];
  });
  // The theme's plate, as the plate itself is laid (`plate-ground`): its
  // skin over its base. Its own layers lie over the plate.
  const material = rail.material
    ? [
        {
          css: 'var(--plate-skin, linear-gradient(transparent 0 0))',
          blend: 'normal',
        },
        {
          css: 'linear-gradient(var(--plate-base, transparent) 0 0)',
          blend: 'normal',
        },
      ]
    : [];
  const layers = [...drawn, ...material];
  const lines: TLine[] = [];
  if (name === 'header' && rail.layers?.some(isTrim)) {
    const low = rail.layers.flatMap(
      (layer) => surfaceLayerCss(lowTrim(layer), pictures) ?? [],
    );
    lines.push([
      `${prefix}-amp-layers`,
      [...low, ...material.map(({ css }) => css)].join(', '),
    ]);
  }
  if (layers.length > 0) {
    const cap =
      rail.ink === undefined && !rail.material ? RAIL_STRENGTH_WITHOUT_INK : 1;
    const strength =
      rail.strength ?? (rail.material ? RAIL_MATERIAL_STRENGTH : cap);
    lines.push(
      [`${prefix}-layers`, layers.map(({ css }) => css).join(', ')],
      [`${prefix}-blend`, layers.map(({ blend }) => blend).join(', ')],
      [`${prefix}-veil`, pct(1 - Math.min(strength, cap))],
    );
  }
  lines.push(
    ...colourLine(`${prefix}-edge`, rail.edge),
    ...colourLine(`${prefix}-relief`, rail.relief),
    ...colourLine(`${prefix}-ink`, rail.ink),
    ...colourLine(`${prefix}-ink-muted`, rail.inkMuted),
    ...colourLine(`${prefix}-screen`, rail.screen),
  );
  // On the theme's plate with no words of its own, the rail's quiet words
  // are the plate's, which it was made to be read in; its first ink is the
  // window's, as it is on the plate.
  if (rail.material && rail.inkMuted === undefined) {
    lines.push([`${prefix}-ink-muted`, 'var(--plate-ink-muted)']);
  }
  return lines;
};

/**
 * The open tab's fill as the face of every key that is lit, too, unless the
 * theme asks for its accent there or the fill is a see-through wash. Christmas
 * lights its tab with a little white over the red bar; as the face of Play,
 * Update and Surprise me that wash was a grey key with dark words, which read
 * as one that cannot be pressed (Ivan, 2026-12-22: "the primary button looking
 * disabled").
 *
 * And its words with it: the window's label on a filled key was solved for the
 * accent, which this is not. White on Bauhaus's coral stood 3:1.
 */
const LIT_INKS = ['#ffffff', '#141414'] as const;

const litInkOn = (fill: string): string => {
  const ground = parseCssColour(fill);
  if (!ground) {
    return LIT_INKS[0];
  }
  const under = luminance(ground.rgb.map(toLinear));
  const [white, black] = LIT_INKS;
  return 1.05 / (under + 0.05) >= 4.5 ? white : black;
};

const litFillLine = (
  fill: TLookColour | undefined,
  lit: TLitFace | undefined,
): TLine[] =>
  lit === 'accent' ||
  (typeof fill === 'string' &&
    /^#[0-9a-f]{8}$/i.test(fill) &&
    !/ff$/i.test(fill))
    ? []
    : [
        ...colourLine('--frame-lit-fill', fill),
        ...(typeof fill === 'string'
          ? [['--frame-lit-ink', litInkOn(fill)] satisfies TLine]
          : []),
      ];

const skinLines = (
  skin: IFrameSkin | undefined,
  pictures: Record<string, string>,
  lit: TLitFace | undefined,
): TLine[] => {
  if (!skin) {
    return [];
  }
  return [
    ...(skin.header ? railLines('header', skin.header, pictures) : []),
    ...(skin.bar ? railLines('bar', skin.bar, pictures) : []),
    ...colourLine('--frame-tabs-lamp', skin.tabs?.lamp),
    ...colourLine('--frame-tabs-fill', skin.tabs?.fill),
    ...litFillLine(skin.tabs?.fill, lit),
    ...colourLine('--frame-tabs-ink', skin.tabs?.ink),
    ...colourLine('--frame-tabs-ink-active', skin.tabs?.inkActive),
    ...colourLine('--frame-name-light', skin.name?.light),
    ...colourLine('--frame-name-dark', skin.name?.dark),
    ...colourLine('--frame-name-version', skin.name?.version),
    ...colourLine('--frame-rim-edge', skin.rim?.edge),
    ...colourLine('--frame-rim-inner', skin.rim?.inner),
    ...pageLine(
      '--frame-page-band',
      skin.page?.band,
      '--plate-band',
      '--plate-base',
    ),
    ...pageLine('--frame-page-rule', skin.page?.rule, '--plate-rule'),
  ];
};

const shapeLines = (
  frame: IThemeFrame,
  pictures: Record<string, string>,
): TLine[] => {
  const lines: TLine[] = [];
  if (frame.tabs?.thickness !== undefined) {
    lines.push(['--frame-tabs-thickness', px(frame.tabs.thickness)]);
  }
  if (frame.tabs?.radius !== undefined) {
    lines.push(['--frame-tabs-radius', px(frame.tabs.radius)]);
  }
  if (frame.name?.depth !== undefined) {
    lines.push(['--frame-name-depth', px(frame.name.depth)]);
  }
  const fitting = frame.rim?.fitting;
  const data = fitting ? pictures[fitting.picture] : undefined;
  if (fitting && data !== undefined) {
    lines.push(
      ['--frame-fitting', `url("${data}")`],
      ['--frame-fitting-size', px(fitting.size)],
      ['--frame-fitting-inset', px(fitting.inset)],
    );
  }
  return lines;
};

/** A pack's corner as CSS names it (`corner-shape`). */
const CORNER_CSS: Record<Exclude<TCornerShape, 'round'>, string> = {
  cut: 'bevel',
  notch: 'notch',
  scoop: 'scoop',
};

/**
 * How the panes stand: the gap the frame's sheets read (`ThemeFrame.scss`,
 * the side panes' places, the centre's, the bars made panes, the panes'
 * feet and heads, `_framePanes.scss`) and the panes' corners. Joined (no
 * gap) the panes meet at square corners, a rounded corner at a seam would
 * cut a notch into its neighbour, and they run to the bars themselves.
 */
const layoutLines = (frame: IThemeFrame): TLine[] => {
  const { layout } = frame;
  if (!layout) {
    return [];
  }
  const lines: TLine[] = [];
  if (layout.gap !== undefined) {
    lines.push(
      ['--frame-gap', px(layout.gap)],
      ['--frame-half', px(layout.gap / 2)],
    );
  }
  // A joined theme's panes are square, and have no corner to cut.
  if (layout.corner !== undefined && layout.gap !== 0) {
    lines.push(['--frame-corner', CORNER_CSS[layout.corner]]);
  }
  if (layout.gap === 0) {
    lines.push(
      ['--frame-radius', '0px'],
      ['--frame-top', '0px'],
      ['--frame-foot', '0px'],
      ['--frame-rail-gap', '0px'],
    );
  } else if (layout.radius !== undefined) {
    // The corner the theme names, on its panes, is every corner's ceiling
    // in the window (`theme-corner`, `_themeTokens.scss`): its buttons,
    // fields, cards and pills are never rounder than its panes. Not a
    // joined theme's: its square panes are its layout's, not a corner it
    // chose, and the radius it names is dropped with them.
    lines.push(
      ['--frame-radius', px(layout.radius)],
      ['--theme-corner', px(layout.radius)],
    );
  }
  return lines;
};

const block = (selector: string, lines: TLine[]): string[] =>
  lines.length === 0
    ? []
    : [
        `${selector} { ${lines.map(([name, value]) => `${name}: ${value};`).join(' ')} }`,
      ];

/** What a pane's own padding leaves between its edge and what stands on it. */
const RIM_ROOM = 2;
/** The least clear space between a drawn frame's band and a word. */
const FRAME_CLEAR = 3;
/** The least share of the seam's room any pane keeps (`ThemeFrame.scss`). */
const LEAST_SEAM_SHARE = 0.7;

/**
 * The frame drawn round every pane (`IDrawnFrame`), for each window ink: the
 * border image the rim draws (`pane-rim`, `_framePanes.scss`), and its room.
 *
 * Its room is the seam's. Everything on a pane already keeps clear of a
 * stitched seam (`--plate-seam-room`), in every page, so a frame asks for the
 * same room and as much of it as its band is wide; the seam itself, which
 * would be stitched along the band, is not drawn. Its sides past the band are
 * see-through and its corners come in as far as the pane's own corner leaves
 * room.
 */
const drawnFrameLines = (
  frame: IThemeFrame,
  pictures: Record<string, string>,
  side: 'dark' | 'light',
): TLine[] => {
  const drawn = frame.rim?.frame;
  const name =
    side === 'light' ? (drawn?.light ?? drawn?.picture) : drawn?.picture;
  const data = name === undefined ? undefined : pictures[name];
  if (!drawn || data === undefined) {
    return [];
  }
  const room = Math.max(
    Math.ceil((drawn.width - RIM_ROOM + FRAME_CLEAR) / LEAST_SEAM_SHARE),
    // The side bar shares it between its two sides.
    2 * drawn.width,
  );
  return [
    [
      '--pane-frame',
      `url("${data}") ${drawn.slice} / ${px(drawn.reach)} / 0 ${drawn.repeat}`,
    ],
    ['--pane-frame-width', px(drawn.width)],
    ['--pane-frame-reach', px(drawn.reach)],
    ['--pane-fitting', 'none'],
    ['--plate-seam-room', px(room)],
    ['--plate-stitch', 'transparent'],
  ];
};

/** The whole sheet for one worn theme's frame. */
export const themeFrameCss = (
  frame: IThemeFrame,
  pictures: Record<string, string>,
): string => {
  const dark = skinLines(frame.dark, pictures, frame.tabs?.lit);
  const light = skinLines(frame.light, pictures, frame.tabs?.lit);
  const named = new Set(light.map(([name]) => name));
  const takenBack: TLine[] = dark
    .filter(([name]) => !named.has(name))
    .map(([name]) => [name, 'initial']);
  return [
    ...block(':root[data-theme-frame]', [
      ...shapeLines(frame, pictures),
      ...dark,
    ]),
    ...block(":root[data-theme-frame][data-window-ink='dark']", [
      ...light,
      ...takenBack,
    ]),
    // Over the frame's own defaults, which stand on the same root
    // (`ThemeFrame.scss`), whatever order the sheets come in.
    ...block(':root[data-theme-frame][data-theme-plate]', layoutLines(frame)),
    // Over the plate's own seam, which its sheet writes for each window ink.
    ...block(
      ":root[data-theme-frame][data-theme-plate]:not([data-window-ink='dark'])",
      drawnFrameLines(frame, pictures, 'dark'),
    ),
    ...block(
      ":root[data-theme-frame][data-theme-plate][data-window-ink='dark']",
      drawnFrameLines(frame, pictures, 'light'),
    ),
    // The band in the tint while the sliders wear the app's texture
    // (`tintedPageBand`), each window ink its own side's, a step more
    // particular than the sides above.
    ...block(
      ":root[data-theme-frame][data-slider-pane='app']:not([data-window-ink='dark'])",
      tintedPageBand(frame.dark?.page?.band),
    ),
    ...block(
      ":root[data-theme-frame][data-slider-pane='app'][data-window-ink='dark']",
      tintedPageBand(frame.light?.page?.band),
    ),
  ].join('\n');
};

/**
 * The root's attributes for the frame's shapes, which `ThemeRails.scss`
 * keys its rules on: only the parts the theme names, so one it leaves out
 * keeps the window's own.
 */
export const themeFrameAttributes = (
  frame: IThemeFrame,
): Record<string, string> => {
  const attributes: Record<string, string> = {};
  if (frame.header || frame.dark?.header || frame.light?.header) {
    attributes.frameHeader = frame.header?.form ?? 'rail';
    if (frame.header?.screens) {
      attributes.frameHeaderScreens = '';
    }
  }
  if (frame.bar || frame.dark?.bar || frame.light?.bar) {
    attributes.frameBar = frame.bar?.form ?? 'rail';
    if (frame.bar?.screen) {
      attributes.frameBarScreen = '';
    }
  }
  if (frame.tabs || frame.dark?.tabs || frame.light?.tabs) {
    attributes.frameTabs = frame.tabs?.mark ?? 'line';
  }
  // The accent is the window's own: only a theme that names another face
  // for what is lit says so on the root (`ThemeLit.scss`).
  if (frame.tabs?.lit === 'plate') {
    attributes.frameLit = 'plate';
  }
  if (frame.name || frame.dark?.name || frame.light?.name) {
    attributes.frameName = frame.name?.relief ?? 'flat';
  }
  if (frame.layout?.gap === 0) {
    attributes.frameJoined = '';
  }
  if (frame.layout?.sides === 'ground' || frame.layout?.sides === 'flat') {
    attributes.frameSides = frame.layout.sides;
  }
  // A page band of its own (`_themePageBand.scss`): the rail's line then
  // starts under it, as it does under the band's line with no theme.
  if (
    frame.dark?.page?.band !== undefined ||
    frame.light?.page?.band !== undefined
  ) {
    attributes.framePageBand = '';
  }
  if (frame.rim || frame.dark?.rim || frame.light?.rim) {
    attributes.frameRim = frame.rim?.style ?? 'line';
    if (frame.rim?.frame) {
      attributes.frameDrawn = '';
    }
    if (frame.rim?.fitting) {
      attributes.frameFitting = '';
    }
  }
  return attributes;
};
