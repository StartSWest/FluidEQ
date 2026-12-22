/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  AMP_SURFACE_NAMES,
  SIDE_NAMES,
  SURFACE_NAMES,
  type IFitting,
  type IPlate,
  type IRackRecipe,
  type ISurface,
  type IThemeRecipe,
  type TSkinLayer,
} from '../../common/lookPack';
import { HEX_COLOUR, lookColourCss } from '../../common/lookPackColour';
import type { TStageSide } from '../../common/lookPackStage';
import {
  luminance,
  parseCssColour,
  rgbToLab,
  toGamma,
  toLinear,
} from '../utils/oklab';
import {
  PLATE_VARS,
  STAGE_VARS,
  stagePlateCss,
  stageLayoutCss,
  stageShapeCss,
  type IPlateVars,
} from './lookPackStageCss';
import {
  cardGroundCss,
  giveCss,
  givingVeilCss,
  leastLightGive,
  lightnessAt,
  strengthAfter,
} from './themeSurfaceGive';
import { rgbOf } from '../utils/themeInk';
import { DARK_END_SHADE } from '../utils/themeShade';
import { drawnLayers, px, radialCss, url } from './surfaceLayerCss';
import {
  fillsWindow,
  groundLayers,
  sectionsCss,
  throughCss,
} from './themeGroundCss';
import themeWordsCss from './themeWordsCss';

/**
 * A rack skin's CSS, written by the app from a pack's checked recipe
 * (`lookPack.ts`): colours the app spells itself, numbers in bounds, and
 * pictures by the addresses the app made for the data the reader let
 * through (`data:image/(webp|png);base64,…`, `packPictureUrls.ts`). Nothing
 * of the pack reaches the stylesheet as text of its own.
 *
 * It sets the variables every card of dials reads (`_rackSkin.scss`, through
 * `dsp-knob-card`), on the document's root while `data-rack-skin` is there,
 * for a dark window and, under `data-window-ink='dark'`, for a light one: a
 * plate never turns the window's ink round, so a material of its own colour
 * comes as two plates.
 */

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

const plateCss = (
  plate: IPlate,
  pictures: Record<string, string>,
  vars: IPlateVars,
  under?: IPlate,
): string => {
  const { prefix } = vars;
  const skin = plate.skin
    .map((layer) => layerCss(layer, plate, pictures))
    .filter((layer): layer is string => layer !== undefined);
  return [
    `--${prefix}-base: ${lookColourCss(plate.base)};`,
    `--${prefix}-panel: ${lookColourCss(plate.panel)};`,
    `--${prefix}-ink-muted: ${lookColourCss(plate.inkMuted)};`,
    `--${prefix}-ink-faint: ${lookColourCss(plate.inkFaint)};`,
    `--${prefix}-edge: ${lookColourCss(plate.edge)};`,
    `--${prefix}-skin: ${skin.length > 0 ? skin.join(', ') : 'none'};`,
    ...stagePlateCss(
      plate,
      (layer, onPlate) =>
        'radial' in layer
          ? radialCss(layer)
          : layerCss(layer, onPlate, pictures),
      vars,
      under,
    ),
  ].join(' ');
};

/**
 * How light a colour may be and still be read as words on a light plate, as
 * an OKLCH lightness (`--rack-ink-ceiling`, `--plate-ink-ceiling`).
 *
 * A light window deepens its accent until it stands 4.5:1 on the WINDOW's
 * ground, near white (`windowLight.ts`). A plate's words stand on the plate:
 * the sold skins' light plates measure 0.57 to 0.78 of white's luminance,
 * where that same ink stood 2.7 to 3.7:1 and a warm tint's "Peak hold" sank
 * into the wood (Ivan, 2026-12-14). The ceiling is the lightness of the grey
 * that stands `PLATE_INK_CONTRAST` on the plate's base, a step past AA
 * because a grain's dark streaks are under the words too; a grey's OKLab
 * lightness is the cube root of its luminance. Never above the light
 * window's own ceiling.
 *
 * A base made from one of the window's surfaces with its lightness held
 * under a `max` is, on a light window, as light as that `max` lets it be (a
 * light surface is past every sold skin's 0.86 to 0.9): a brushed plate at
 * 0.9 stood its teal figures 3.4:1. A base that is the window's surface as
 * it is, or a mix of them, takes no ceiling: there the window's ink reads.
 */
const PLATE_INK_CONTRAST = 5.5;
const LIGHT_WINDOW_INK_CEILING = 0.5;

/** A light plate's luminance, where the pack's recipe says it. */
const lightGroundOf = (base: IPlate['base']): number | undefined => {
  if (typeof base === 'string') {
    const colour = HEX_COLOUR.test(base) ? parseCssColour(base) : undefined;
    return colour ? luminance(colour.rgb.map(toLinear)) : undefined;
  }
  return 'from' in base && base.max < 1 ? base.max ** 3 : undefined;
};

const inkCeilingCss = (
  plate: IPlate,
  prefix: IPlateVars['prefix'],
  window: TStageSide,
): string => {
  // Whose plate is light, in whichever window (`stageSides.ts`).
  if ((plate.stage?.side ?? window) !== 'light') {
    return '';
  }
  const ground = lightGroundOf(plate.base);
  if (ground === undefined) {
    return '';
  }
  const ink = (ground + 0.05) / PLATE_INK_CONTRAST - 0.05;
  const ceiling = Math.min(
    LIGHT_WINDOW_INK_CEILING,
    Math.cbrt(Math.max(0, ink)),
  );
  return ` --${prefix}-ink-ceiling: ${Math.round(ceiling * 1000) / 1000};`;
};

/**
 * How light a word in the accent may be on a themed surface of a light
 * window (`--theme-ink-ceiling`, `ThemeSurfaceInk.scss`), as the plates'
 * ceilings above.
 *
 * A theme lays its layers under each surface at up to its strength, and the
 * surface's own colour back over them at the rest. On a dark window that
 * can only lift the ground under light words by a third. On a light window
 * it darkens the ground under words the window deepened to stand 4.5:1 on
 * near white, and nothing took them further: a navy side pane at 0.3 is a
 * mid grey, and the level readout, the site's link, the transport bar's
 * source and the titlebar's lit glyph measured 1.7 to 2.3:1 on it in
 * eighteen of the Store's themes (Ivan, 2026-12-14: "some themes don't look
 * good, text vs bg").
 *
 * The ceiling is what stands `SURFACE_INK_CONTRAST` on the darkest ground
 * the theme's strongest surface can make: its layers black, mixed into the
 * light ground in sRGB as `color-mix` lays the veil. A pack's pictures are
 * not read for it, so it holds whatever they are; on a pale texture the
 * accent's words are a little deeper than they had to be, and read.
 *
 * A surface that says which colour in it is the hardest (`hardest`,
 * `lookPackWords.ts`) is taken at its word in place of black, in the window
 * its theme is made for: a pale oak standing whole is no black, and the
 * ceiling of black at full strength is black words. In the other window the
 * hardest colour is another one, which nobody measured.
 *
 * The light ground is the panes' at the Brightness's light end, measured in
 * the window: rgb 236, a luminance of 0.84. At 0.9 the ceiling came out a
 * step too light and the list of stages still stood 3.7:1.
 */
const LIGHT_WINDOW_GROUND = 0.84;
const SURFACE_INK_CONTRAST = 4.5;

const BLACK = '#000000';

const surfaceInkCeiling = (strength: number, hardest = BLACK): number => {
  const light = toGamma(LIGHT_WINDOW_GROUND) * (1 - strength);
  const ground = luminance(
    rgbOf(hardest).map((channel) => toLinear(light + channel * strength)),
  );
  const ink = (ground + 0.05) / SURFACE_INK_CONTRAST - 0.05;
  return Math.min(LIGHT_WINDOW_INK_CEILING, Math.cbrt(Math.max(0, ink)));
};

/**
 * The room a plate's seam takes inside every pane that carries it
 * (`--plate-seam-room`, `ThemeFrame.scss`): the seam is stitched 7px inside a
 * pane's edge and a pixel wide, and what is written or drawn on the pane
 * keeps 5px clear of it. With nothing reserved, the graph's scale, the page
 * bar's chips and the side bar's names ran over the stitching (Ivan,
 * 2026-12-14: "we need a way to make sure the UI doesn't go over it, and
 * also in the graphs"). A plate with no seam takes none, and says so on a
 * light window when only its dark plate is stitched.
 */
const SEAM_ROOM = 13;

const seamRoomCss = (plate: IPlate, under?: IPlate): string => {
  if (plate.stage?.stitch !== undefined) {
    return ` --plate-seam-room: ${px(SEAM_ROOM)};`;
  }
  return under?.stage?.stitch !== undefined ? ' --plate-seam-room: 0px;' : '';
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

const fixedVeil = (strength: number) =>
  `${Math.round((1 - strength) * 1000) / 10}%`;

/**
 * One set of surfaces as the variables named `--<prefix>-<surface>-*`: each
 * surface's layers, its veil (its own colour laid back over them, at what is
 * left of the strength; a theme's rises as its surfaces give,
 * `themeSurfaceGive.ts`) and how each layer blends.
 */
export const surfaceLines = <TName extends string>(
  prefix: string,
  names: readonly TName[],
  surfaces: Partial<Record<TName, ISurface>> | undefined,
  pictures: Record<string, string>,
  veilOf: (strength: number) => string = fixedVeil,
): string[] =>
  names.flatMap((name) => {
    const surface = surfaces?.[name];
    if (!surface) {
      return [];
    }
    const drawn = drawnLayers(surface, pictures);
    if (drawn.length === 0) {
      return [];
    }
    return [
      `--${prefix}-${name}-layers: ${drawn.map(({ css }) => css).join(', ')};`,
      `--${prefix}-${name}-veil: ${veilOf(surface.strength)};`,
      `--${prefix}-${name}-blend: ${drawn.map(({ blend }) => blend).join(', ')};`,
    ];
  });

/** The most colour a pane takes: past it the pane is a poster. */
const MAX_PAPER_CHROMA = 0.034;

/** A theme's paper (`IThemeRecipe.paper`) as the hue and the colour `ThemeSurfaceInk.scss` gives the window's surfaces. */
const paperCss = (paper: string | undefined): string => {
  const parsed = paper === undefined ? undefined : parseCssColour(paper);
  if (!parsed) {
    return '';
  }
  const { a, b } = rgbToLab(parsed.rgb);
  const chroma = Math.min(Math.hypot(a, b), MAX_PAPER_CHROMA);
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return ` --theme-paper-chroma: ${Math.round(chroma * 10000) / 10000}; --theme-paper-hue: ${Math.round(hue * 10) / 10};`;
};

/**
 * A window theme's surfaces, as the variables the window's own surfaces
 * read (`#root`, the title bar, `panel-surface`, `card-surface`), the
 * compact player's, as its floor and panes read them (`_miniPlayerTheme.scss`),
 * and the two side columns' (`ThemeSides.scss`).
 * Still pictures and gradients: nothing here moves or repaints by itself.
 *
 * With the theme's own Brightness, every surface gives way to a window the
 * member has taken away from it (`themeSurfaceGive.ts`).
 */
export const windowSurfacesCss = (
  theme: Pick<IThemeRecipe, 'surfaces' | 'amp' | 'sides'> &
    Partial<Pick<IThemeRecipe, 'shade' | 'paper' | 'words' | 'tint'>>,
  pictures: Record<string, string>,
): string => {
  const own = theme.shade === undefined ? undefined : lightnessAt(theme.shade);
  const veilOf = own === undefined ? fixedVeil : givingVeilCss;
  // A side's edge is written only with its surface: a line where nothing
  // stands off the page would draw a border round the ground itself.
  const edges = SIDE_NAMES.flatMap((name) => {
    const side = theme.sides?.[name];
    return side?.edge === undefined
      ? []
      : [`--theme-side-${name}-edge: ${lookColourCss(side.edge)};`];
  });
  const sides = surfaceLines(
    'theme-side',
    SIDE_NAMES,
    theme.sides,
    pictures,
    veilOf,
  );
  const window = surfaceLines(
    'theme',
    SURFACE_NAMES,
    theme.surfaces,
    pictures,
    veilOf,
  );
  const lines = [
    ...window,
    ...surfaceLines(
      'theme-amp',
      AMP_SURFACE_NAMES,
      theme.amp,
      pictures,
      veilOf,
    ),
    ...sides,
    ...(sides.length > 0 ? edges : []),
  ];
  const ground = theme.surfaces?.ground;
  if (fillsWindow(ground)) {
    lines.push(
      `--theme-ground-layers: ${groundLayers(ground, pictures)
        .map(({ css }) => css)
        .join(', ')};`,
    );
  }
  const through = throughCss(theme, pictures, veilOf);
  const sections = sectionsCss(theme.surfaces?.cards);
  const paper = paperCss(theme.paper);
  const words = themeWordsCss(theme);
  if (lines.length === 0 && !through) {
    // Words alone still go back to the window's as its Brightness is moved.
    const alone = `${own !== undefined && words.length > 0 ? ` ${giveCss(own)}` : ''}${paper}`;
    return [
      ...(alone ? [`:root[data-theme-surfaces] {${alone} }`] : []),
      ...words,
    ].join('\n');
  }
  // The surfaces the window's words stand on, where they are drawn at all (one
  // whose pictures are missing writes nothing).
  const under = [
    ...(window.length > 0 ? Object.values(theme.surfaces ?? {}) : []),
    ...(sides.length > 0 ? Object.values(theme.sides ?? {}) : []),
  ];
  const isMadeLight = theme.shade !== undefined && theme.shade > DARK_END_SHADE;
  // On a light window a theme made for a dark one keeps only what is left
  // of its strength where it has given least.
  const ceiling =
    Math.round(
      Math.min(
        LIGHT_WINDOW_INK_CEILING,
        ...under.map(({ strength, hardest }) =>
          surfaceInkCeiling(
            own === undefined
              ? strength
              : strengthAfter(strength, leastLightGive(own)),
            isMadeLight ? hardest : undefined,
          ),
        ),
      ) * 1000,
    ) / 1000;
  const cards = theme.surfaces?.cards;
  const give =
    own === undefined
      ? []
      : [
          giveCss(own),
          ...(cards && window.length > 0
            ? [cardGroundCss(cards.strength)]
            : []),
        ];
  return [
    `:root[data-theme-surfaces] { ${[...give, ...lines].join(' ')}${paper} }`,
    ...(ceiling < LIGHT_WINDOW_INK_CEILING
      ? [
          `:root[data-theme-surfaces][data-window-ink='dark'] { --theme-ink-ceiling: ${ceiling}; }`,
        ]
      : []),
    ...(through ? [through] : []),
    ...(sections ? [sections] : []),
    ...words,
  ].join('\n');
};

/** The whole sheet for one worn rack skin. */
export const rackSkinCss = (
  recipe: IRackRecipe,
  pictures: Record<string, string>,
): string => {
  const rules = [
    `:root[data-rack-skin] { ${plateCss(recipe.dark, pictures, STAGE_VARS)}${inkCeilingCss(recipe.dark, 'rack', 'dark')} }`,
    `:root[data-rack-skin][data-window-ink='dark'] { ${plateCss(recipe.light, pictures, STAGE_VARS, recipe.dark)}${inkCeilingCss(recipe.light, 'rack', 'light')} }`,
  ];
  const shape = [
    ...stageShapeCss(recipe),
    ...(recipe.layout ? stageLayoutCss(recipe.layout, pictures) : []),
  ];
  if (shape.length > 0) {
    rules.push(`:root[data-rack-skin] { ${shape.join(' ')} }`);
  }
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

/**
 * The sheet for the worn window theme's plate: the one plate under the
 * equaliser's and the rack's pages (`DevicePlate.scss`), in the material of
 * the theme's own rack recipe, for a dark window and for a light one. Only a
 * plate's parts (`PLATE_VARS`), as `--plate-*`, while the root carries
 * `data-theme-plate`: the window is the theme's, and a DSP skin is a
 * stage's own device on it (`rackSkinCss`).
 *
 * NO FITTINGS ON THE PLATE (Ivan, 2026-12-14, a framed theme's slot circled
 * beside "Bands" and beside "Your EQ": "make sure some themes don't put
 * lines under elements"). A frame's fittings (slots, screws, a rail's line)
 * stand in a card's side margins, which a framed skin reserves on a stage's
 * card (`_rackSkin.scss`). The plate reserves none: fitted to it they stood
 * in its corners under the first tab of a band and ran down behind the list
 * of stages. They stay the stage's own.
 */
export const themePlateCss = (
  recipe: IRackRecipe,
  pictures: Record<string, string>,
): string => {
  const rules = [
    `:root[data-theme-plate] { ${plateCss(recipe.dark, pictures, PLATE_VARS)}${seamRoomCss(recipe.dark)} }`,
    `:root[data-theme-plate][data-window-ink='dark'] { ${plateCss(recipe.light, pictures, PLATE_VARS, recipe.dark)}${inkCeilingCss(recipe.light, 'plate', 'light')}${seamRoomCss(recipe.light, recipe.dark)} }`,
  ];
  const shape: string[] = [];
  const bezel = recipe.stage?.bezelWidth;
  if (bezel !== undefined) {
    shape.push(`--plate-bezel-width: ${px(bezel)};`);
  }
  if (shape.length > 0) {
    rules.push(`:root[data-theme-plate] { ${shape.join(' ')} }`);
  }
  return rules.join('\n');
};
