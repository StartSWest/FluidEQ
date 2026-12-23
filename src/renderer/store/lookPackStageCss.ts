/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IPlate,
  IRackRecipe,
  IRadialLayer,
  TSkinLayer,
} from '../../common/lookPack';
import { lookColourCss } from '../../common/lookPackColour';
import type { ILayoutDials, IRackLayout } from '../../common/lookPackLayout';
import type {
  IGraticule,
  TStageDials,
  TStageFill,
} from '../../common/lookPackStage';

/** Draws one layer of a fill as CSS, or nothing when its picture is missing. */
export type TStageLayerCss = (
  layer: TSkinLayer | IRadialLayer,
  plate: IPlate,
) => string | undefined;

/**
 * A DSP skin's stage card as the variables `_dspStageCard.scss` reads: the
 * colours of a plate for its window ink, and the card's shape. Written by the
 * app from the checked recipe (`common/lookPackStage.ts`), like the plate's
 * own variables beside them (`lookPackCss.ts`); a field the skin leaves out
 * writes nothing, and the card keeps the window's colour there.
 */

/** A fill as one background layer, or none when its picture is missing. */
const fillCss = (
  fill: TStageFill,
  plate: IPlate,
  layerCss: TStageLayerCss,
): string | undefined => {
  if ('colour' in fill) {
    const colour = lookColourCss(fill.colour);
    return `linear-gradient(${colour}, ${colour})`;
  }
  return layerCss(fill, plate);
};

const graticuleCss = ({ colour, x, y }: IGraticule): string => {
  const ink = lookColourCss(colour);
  const line = (angle: number, every: number) =>
    `repeating-linear-gradient(${angle}deg, ${ink} 0 1px, transparent 1px ${every}px)`;
  return [x === undefined ? '' : line(90, x), y === undefined ? '' : line(0, y)]
    .filter((layer) => layer !== '')
    .join(', ');
};

const COLOUR_VARS = {
  nameInk: 'name-ink',
  nameEdge: 'name-edge',
  lamp: 'lamp',
  lampOff: 'lamp-off',
  silk: 'silk',
  screenInk: 'screen-ink',
  rule: 'rule',
  ruleRelief: 'rule-relief',
  sectionInk: 'section-ink',
  stitch: 'stitch',
  headInk: 'head-ink',
  screw: 'screw',
  collar: 'collar',
} as const;

const FILL_VARS = {
  band: 'band',
  nameFill: 'name-fill',
  screen: 'screen',
  bezel: 'bezel',
  glare: 'glare',
  sectionFill: 'section-fill',
  headFill: 'head-fill',
} as const;

type TStageColour = keyof typeof COLOUR_VARS;
type TStageFillName = keyof typeof FILL_VARS;

/**
 * Whose variables a plate is written as, and which of its stage parts.
 *
 * A DSP skin is a stage's own: the stage's card reads every part as
 * `--rack-*`. The plate under the equaliser's and the rack's pages
 * (`DevicePlate.scss`) is the worn window theme's, written as `--plate-*`,
 * and has only what a plate has: its rules, its bands, its screen and its
 * seam. A name's plate, a lamp and a group of dials belong to a stage, so
 * the theme's plate never writes them (Ivan, 2026-12-14: "those skins are
 * from the window's theme; what I want with DSP is the UI format and
 * possibly a skin inside the DSP's own card").
 */
export interface IPlateVars {
  prefix: 'rack' | 'plate';
  colours: readonly TStageColour[];
  fills: readonly TStageFillName[];
  graticule: boolean;
}

export const STAGE_VARS: IPlateVars = {
  prefix: 'rack',
  colours: Object.keys(COLOUR_VARS) as TStageColour[],
  fills: Object.keys(FILL_VARS) as TStageFillName[],
  graticule: true,
};

export const PLATE_VARS: IPlateVars = {
  prefix: 'plate',
  colours: ['rule', 'ruleRelief', 'stitch'],
  fills: ['band', 'screen', 'bezel'],
  graticule: false,
};

/** The stage colours a plate itself says, as declarations. */
const ownStageCss = (
  plate: IPlate,
  layerCss: TStageLayerCss,
  vars: IPlateVars,
): string[] => {
  const { stage } = plate;
  if (!stage) {
    return [];
  }
  const lines: string[] = [];
  vars.colours.forEach((name) => {
    const colour = stage[name];
    if (colour !== undefined) {
      lines.push(
        `--${vars.prefix}-${COLOUR_VARS[name]}: ${lookColourCss(colour)};`,
      );
    }
  });
  vars.fills.forEach((name) => {
    const fill = stage[name];
    const css = fill === undefined ? undefined : fillCss(fill, plate, layerCss);
    if (css !== undefined) {
      lines.push(`--${vars.prefix}-${FILL_VARS[name]}: ${css};`);
    }
  });
  if (vars.graticule && stage.graticule) {
    lines.push(`--${vars.prefix}-graticule: ${graticuleCss(stage.graticule)};`);
  }
  return lines;
};

/**
 * A plate's stage colours, as declarations for the plate's rule. The light
 * plate's rule lies over the dark one's, so every variable the dark plate
 * (`under`) writes and this one does not is set back to `initial`: a dark
 * screen kept on a light window drew the screen's dark-window inks on white.
 */
export const stagePlateCss = (
  plate: IPlate,
  layerCss: TStageLayerCss,
  vars: IPlateVars,
  under?: IPlate,
): string[] => {
  const lines = ownStageCss(plate, layerCss, vars);
  if (!under) {
    return lines;
  }
  const written = new Set(
    lines.map((line) => line.slice(0, line.indexOf(':'))),
  );
  ownStageCss(under, layerCss, vars)
    .map((line) => line.slice(0, line.indexOf(':')))
    .filter((name) => !written.has(name))
    .forEach((name) => lines.push(`${name}: initial;`));
  return lines;
};

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * A name plate's own lettering and room, where the skin draws a plate and
 * says nothing else of it: small spaced capitals, the plate's sides clear of
 * them. The card with no plate names the stage as the page always did, large
 * and as written, so these cannot be the card's own defaults (Ivan,
 * 2026-12-14: "the Curve pill sucks for default").
 */
const PLATE = { size: 1, case: 'upper', tracking: 0.14, pad: 11 } as const;

/** Where a group's dials stand, as the row's own `justify-content`. */
const DIALS_CSS: Record<TStageDials, string> = {
  centre: 'center',
  start: 'start',
  spread: 'space-evenly',
};

const hasNamePlate = ({ dark, light }: IRackRecipe): boolean =>
  [dark, light].some(
    ({ stage }) =>
      stage?.nameFill !== undefined || stage?.nameEdge !== undefined,
  );

/** The card's shape, as declarations for the skin's root rule. */
export const stageShapeCss = (recipe: IRackRecipe): string[] => {
  const stage = recipe.stage ?? {};
  const plate = hasNamePlate(recipe) ? PLATE : undefined;
  const lines: string[] = [];
  if (stage.nameRadius !== undefined) {
    lines.push(`--rack-name-radius: ${round(stage.nameRadius)}px;`);
  }
  const size = stage.nameSize ?? plate?.size;
  if (size !== undefined) {
    lines.push(`--rack-name-size: ${round(size)}rem;`);
  }
  const letterCase = stage.nameCase ?? plate?.case;
  if (letterCase !== undefined) {
    lines.push(
      `--rack-name-case: ${letterCase === 'upper' ? 'uppercase' : 'none'};`,
    );
  }
  const tracking = stage.nameTracking ?? plate?.tracking;
  if (tracking !== undefined) {
    lines.push(`--rack-name-tracking: ${round(tracking)}em;`);
  }
  if (plate) {
    lines.push(`--rack-name-pad: ${plate.pad}px;`);
  }
  if (stage.bezelWidth !== undefined) {
    lines.push(`--rack-bezel-width: ${round(stage.bezelWidth)}px;`);
  }
  if (stage.screenRadius !== undefined) {
    lines.push(`--rack-screen-radius: ${round(stage.screenRadius)}px;`);
  }
  if (stage.sectionRadius !== undefined) {
    lines.push(`--rack-section-radius: ${round(stage.sectionRadius)}px;`);
  }
  if (stage.mainDial !== undefined) {
    lines.push(`--rack-main-dial: ${round(stage.mainDial)};`);
  }
  if (stage.dials !== undefined) {
    lines.push(`--rack-dials: ${DIALS_CSS[stage.dials]};`);
  }
  if (stage.dialGap !== undefined) {
    lines.push(`--rack-dial-gap: ${round(stage.dialGap)}px;`);
  }
  if (stage.sectionPad !== undefined) {
    lines.push(`--rack-section-pad: ${round(stage.sectionPad)}px;`);
  }
  if (stage.sectionGap !== undefined) {
    lines.push(`--rack-section-gap: ${round(stage.sectionGap)}px;`);
  }
  if (stage.dialRules) {
    lines.push('--rack-dial-rule: 1px;');
  }
  // Open groups have no edge, and stand between brackets with their
  // sentence centred under them; modules are the card's own default.
  //
  // Their ground is the skin's own colour laid thin over its material: on
  // nothing at all, the words and dials of a group stood on the raw picture,
  // and a strong grain ran through every letter (Ivan, 2026-12-16, Paper
  // studio's De-esser on its pale wood: "make sure that some themes material
  // text to be visible"). Two thirds of the base: the material still shows
  // through every group and round them, with no edge, so the groups stay
  // open. A skin whose material is stronger than that says its own fill, and
  // this is what stands where it says none.
  if (stage.sections === 'open') {
    lines.push(
      '--rack-section-edge: 0px;',
      '--rack-section-ground: color-mix(in srgb, var(--rack-base) 66%, transparent);',
      '--rack-bracket: block;',
      '--rack-section-text: center;',
    );
  }
  return lines;
};

/**
 * The pictures of a skin's arrangement (`lookPackLayout.ts`), as declarations
 * for the skin's root rule: what the hand holds of a fader or a rule, a
 * switch's two ways, a unit's ears. The arrangement itself is on each card
 * (`dsp/stageLayout.tsx`). A picture the pack has not got writes nothing, and
 * the app's own drawing stands there.
 */
export const stageLayoutCss = (
  layout: IRackLayout,
  pictures: Record<string, string>,
): string[] => {
  const grip = (name: string, dials: ILayoutDials | undefined) => {
    const url = dials?.grip && pictures[dials.grip.picture];
    return dials?.grip && url
      ? [
          `--rack-${name}-grip: url("${url}");`,
          // The app's own cap has a line across it and an edge; the pack's
          // picture is the whole of its own.
          `--rack-${name}-grip-line: none;`,
          `--rack-${name}-grip-edge: transparent;`,
          `--rack-${name}-grip-width: ${round(dials.grip.width)}px;`,
          `--rack-${name}-grip-height: ${round(dials.grip.height)}px;`,
        ]
      : [];
  };
  const lines = [...grip('lead', layout.lead), ...grip('trim', layout.trims)];
  const own = layout.switch;
  if (own && pictures[own.on] && pictures[own.off]) {
    lines.push(
      '--rack-switch-bat: none;',
      '--rack-switch-clip: none;',
      `--rack-switch-on: url("${pictures[own.on]}");`,
      `--rack-switch-off: url("${pictures[own.off]}");`,
      `--rack-switch-width: ${round(own.width)}px;`,
      `--rack-switch-height: ${round(own.height)}px;`,
    );
  }
  layout.groupInks?.forEach((ink, index) => {
    lines.push(`--rack-group-ink-${index}: ${ink};`);
  });
  layout.trimInks?.forEach((ink, index) => {
    lines.push(`--rack-trim-ink-${index}: ${ink};`);
  });
  layout.trimCaps?.forEach((name, index) => {
    if (pictures[name]) {
      lines.push(`--rack-trim-cap-${index}: url("${pictures[name]}");`);
    }
  });
  const { ears, wheelFace, aside, window: read } = layout;
  (['glass', 'case', 'rail', 'handles'] as const).forEach((name) => {
    const part = layout[name];
    const url = part && pictures[part.picture];
    if (part && url) {
      lines.push(
        `--rack-${name}: url("${url}");`,
        `--rack-${name}-width: ${round(part.width)}px;`,
        `--rack-${name}-height: ${round(part.height)}px;`,
      );
    }
  });
  if (aside && pictures[aside.picture]) {
    lines.push(
      `--rack-aside: url("${pictures[aside.picture]}");`,
      `--rack-aside-ink: ${aside.ink};`,
    );
  }
  if (read) {
    lines.push(
      `--rack-window: ${read.fill};`,
      `--rack-window-ink: ${read.ink};`,
    );
  }
  if (wheelFace && pictures[wheelFace]) {
    lines.push(
      `--rack-wheel-face: url("${pictures[wheelFace]}");`,
      '--rack-wheel-rim: transparent;',
    );
  }
  if (ears && pictures[ears.picture]) {
    lines.push(
      `--rack-ear: url("${pictures[ears.picture]}");`,
      `--rack-ear-width: ${round(ears.width)}px;`,
      `--rack-ear-height: ${round(ears.height)}px;`,
    );
  }
  return lines;
};

/**
 * What a skin chooses among shapes rather than measures (`lookPackStage.ts`):
 * its groups' heads, edges and label, its screens, meters, dial collars and
 * controls, written on the root as `data-rack-*` while the skin is worn,
 * since a rule, not a value, draws each (`_dspStageParts.scss`). A choice
 * the skin leaves out writes nothing, and the card keeps its own.
 */
export const stageShapeAttributes = (
  recipe: IRackRecipe,
): Record<string, string> => {
  const stage = recipe.stage ?? {};
  const attributes: Record<string, string> = {};
  // Open groups stand between their brackets whatever head is named.
  if (stage.sections === 'open') {
    attributes.rackHead = 'open';
  } else if (stage.sectionHead !== undefined) {
    attributes.rackHead = stage.sectionHead;
  }
  if (stage.sectionLabel !== undefined) {
    attributes.rackLabel = stage.sectionLabel;
  }
  if (stage.sectionEdge !== undefined && stage.sections !== 'open') {
    attributes.rackEdge = stage.sectionEdge;
  }
  if (stage.screen !== undefined) {
    attributes.rackScreen = stage.screen;
  }
  if (stage.meters !== undefined) {
    attributes.rackMeters = stage.meters;
  }
  if (stage.dialCollar !== undefined && stage.dialCollar !== 'none') {
    attributes.rackCollar = stage.dialCollar;
  }
  if (stage.controls !== undefined && stage.controls !== 'theme') {
    attributes.rackControls = stage.controls;
  }
  // Its own room between groups; the card's own otherwise (`--rack-section-gap`).
  if (stage.sectionGap !== undefined) {
    attributes.rackSpaced = '';
  }
  return attributes;
};

/** Every attribute `stageShapeAttributes` can write, to clear them all. */
export const STAGE_SHAPE_ATTRIBUTES = [
  'rackHead',
  'rackLabel',
  'rackEdge',
  'rackScreen',
  'rackMeters',
  'rackCollar',
  'rackControls',
  'rackSpaced',
] as const;
