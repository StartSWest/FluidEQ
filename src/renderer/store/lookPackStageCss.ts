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
import type { IGraticule, TStageFill } from '../../common/lookPackStage';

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
  nameInk: '--rack-name-ink',
  nameEdge: '--rack-name-edge',
  lamp: '--rack-lamp',
  lampOff: '--rack-lamp-off',
  silk: '--rack-silk',
  rule: '--rack-rule',
  sectionInk: '--rack-section-ink',
  stitch: '--rack-stitch',
} as const;

const FILL_VARS = {
  band: '--rack-band',
  nameFill: '--rack-name-fill',
  screen: '--rack-screen',
  bezel: '--rack-bezel',
  glare: '--rack-glare',
  sectionFill: '--rack-section-fill',
} as const;

/** The stage colours a plate itself says, as declarations. */
const ownStageCss = (plate: IPlate, layerCss: TStageLayerCss): string[] => {
  const { stage } = plate;
  if (!stage) {
    return [];
  }
  const lines: string[] = [];
  (Object.keys(COLOUR_VARS) as (keyof typeof COLOUR_VARS)[]).forEach((name) => {
    const colour = stage[name];
    if (colour !== undefined) {
      lines.push(`${COLOUR_VARS[name]}: ${lookColourCss(colour)};`);
    }
  });
  (Object.keys(FILL_VARS) as (keyof typeof FILL_VARS)[]).forEach((name) => {
    const fill = stage[name];
    const css = fill === undefined ? undefined : fillCss(fill, plate, layerCss);
    if (css !== undefined) {
      lines.push(`${FILL_VARS[name]}: ${css};`);
    }
  });
  if (stage.graticule) {
    lines.push(`--rack-graticule: ${graticuleCss(stage.graticule)};`);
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
  under?: IPlate,
): string[] => {
  const lines = ownStageCss(plate, layerCss);
  if (!under) {
    return lines;
  }
  const written = new Set(
    lines.map((line) => line.slice(0, line.indexOf(':'))),
  );
  ownStageCss(under, layerCss)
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
  // Open groups have no edge or fill, and stand between brackets with their
  // sentence centred under them; modules are the card's own default.
  if (stage.sections === 'open') {
    lines.push(
      '--rack-section-edge: 0px;',
      '--rack-section-fill: transparent;',
      '--rack-bracket: block;',
      '--rack-section-text: center;',
    );
  }
  return lines;
};
