/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IFitting,
  IPlate,
  IRackRecipe,
  TSkinLayer,
} from '../../common/lookPack';
import { lookColourCss } from '../../common/lookPackColour';

/**
 * A rack skin's CSS, written by the app from a pack's checked recipe
 * (`lookPack.ts`): colours the app spells itself, numbers in bounds, and
 * pictures as data URLs that matched `data:image/(webp|png);base64,…`. Nothing
 * of the pack reaches the stylesheet as text of its own.
 *
 * It sets the variables every card of dials reads (`_rackSkin.scss`, through
 * `dsp-knob-card`), on the document's root while `data-rack-skin` is there,
 * for a dark window and, under `data-window-ink='dark'`, for a light one: a
 * plate never turns the window's ink round, so a material of its own colour
 * comes as two plates.
 */

const px = (value: number) => `${Math.round(value * 100) / 100}px`;

/** A picture is quoted as the app writes it; the parser let only base64 data through. */
const url = (data: string) => `url("${data}")`;

const layerCss = (
  layer: TSkinLayer,
  plate: IPlate,
  pictures: Record<string, string>,
): string | undefined => {
  if ('picture' in layer) {
    const data = pictures[layer.picture];
    if (data === undefined) {
      return undefined;
    }
    const [x, y] = layer.at ?? [0, 0];
    return `${url(data)} ${x}% ${y}% / ${px(layer.width)} ${px(layer.height)} ${layer.repeat ?? 'repeat'}`;
  }
  if ('gradient' in layer) {
    const stops = layer.gradient.stops
      .map(([colour, at]) => `${lookColourCss(colour)} ${at}%`)
      .join(', ');
    return `linear-gradient(${layer.gradient.angle}deg, ${stops})`;
  }
  // The plate's own colour laid back over its grain, for a pressed grain on a pale plate.
  const wash = lookColourCss({
    mix: plate.base,
    share: layer.veil,
    over: 'transparent',
  });
  return `linear-gradient(${wash}, ${wash})`;
};

const plateCss = (plate: IPlate, pictures: Record<string, string>): string => {
  const skin = plate.skin
    .map((layer) => layerCss(layer, plate, pictures))
    .filter((layer): layer is string => layer !== undefined);
  return [
    `--rack-base: ${lookColourCss(plate.base)};`,
    `--rack-panel: ${lookColourCss(plate.panel)};`,
    `--rack-ink-muted: ${lookColourCss(plate.inkMuted)};`,
    `--rack-ink-faint: ${lookColourCss(plate.inkFaint)};`,
    `--rack-edge: ${lookColourCss(plate.edge)};`,
    `--rack-skin: ${skin.length > 0 ? skin.join(', ') : 'none'};`,
  ].join(' ');
};

const fittingCss = (
  fitting: IFitting,
  pictures: Record<string, string>,
): string | undefined => {
  const data = pictures[fitting.picture];
  if (data === undefined) {
    return undefined;
  }
  // `center` takes no offset in a background position: it is the middle.
  const x =
    fitting.x === 'center' ? 'center' : `${fitting.x} ${px(fitting.dx)}`;
  let y = `${fitting.y} ${px(fitting.dy)}`;
  if (fitting.y === 'stretch') {
    y = `top ${px(fitting.dy)}`;
  } else if (fitting.y === 'center') {
    y = 'center';
  }
  const height =
    fitting.y === 'stretch'
      ? `calc(100% - ${px(fitting.dy * 2)})`
      : px(fitting.height);
  return `${url(data)} ${x} ${y} / ${px(fitting.width)} ${height} no-repeat`;
};

/** The whole sheet for one worn rack skin. */
export const rackSkinCss = (
  recipe: IRackRecipe,
  pictures: Record<string, string>,
): string => {
  const rules = [
    `:root[data-rack-skin] { ${plateCss(recipe.dark, pictures)} }`,
    `:root[data-rack-skin][data-window-ink='dark'] { ${plateCss(recipe.light, pictures)} }`,
  ];
  const { frame } = recipe;
  if (frame) {
    const fittings = frame.fittings
      .map((fitting) => fittingCss(fitting, pictures))
      .filter((fitting): fitting is string => fitting !== undefined);
    rules.push(
      `:root[data-rack-skin] { --rack-radius: ${px(frame.radius)}; --rack-side: ${px(frame.side)};` +
        ` --rack-frame: ${fittings.length > 0 ? fittings.join(', ') : 'none'}; }`,
    );
  }
  return rules.join('\n');
};
