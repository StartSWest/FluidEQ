import type { GraphStyle } from './graphStyles';
import type { LocaleCode } from './i18n';
import { normalizeSceneAmbient, type ISceneAmbient } from './sceneAmbient';
import { normalizeSceneArtwork, type ISceneArtwork } from './sceneArtwork';
import type { ISceneCameraLimits } from './sceneCamera';
import { readSceneGraph, sceneCameraOf } from './sceneGraph';
import { readSceneFraming, type ISceneFraming } from './sceneFraming';
import { readScenePointer, type IScenePointer } from './scenePointer';
import {
  readSceneWindowColours,
  sceneWindowColourStopsOf,
  type ISceneWindowColours,
  type ISceneWindowColourStops,
} from './sceneWindowColours';
import { MAX_SCENE_PALETTES } from './scenePalette';
import { MAX_SCENE_COLOURS } from './sceneColourControl';
import { readSceneWave, type ISceneWave } from './sceneWave';
import type { ISceneWorld } from './sceneWorld';
import normalizeSceneWorld from './sceneWorldRead';
import isBase64 from './base64';
import { storedFormOf } from './sceneStoredPack';
import {
  hasSceneParts,
  inlineSceneParts,
  type TPackPartsOf,
} from './sceneParts';
import {
  isNeutralResponse,
  readResponse,
  type ISceneResponse,
} from './sceneResponse';
import {
  isRecord,
  MAX_SCENE_PARAMS,
  PACK_ID,
  readNames,
  readNumber,
  readColourControl,
  readPalette,
  readParam,
  readSource,
  readSpectrumRange,
  readSwatch,
  type IScenePackColour,
  type IScenePackPalette,
  type IScenePackParam,
  type TLocalizedName,
} from './scenePackFields';

/**
 * A premium look, as data.
 *
 * FluidEQ is GPL and it is not the only copyright holder in its own tree, so a
 * look that ships as code inside the app is part of the app and travels under
 * the same licence. A look that ships as a DOCUMENT the app plays does not —
 * the same way a level is not part of the game engine that loads it. That is
 * why a premium look is a fragment shader plus a handful of numbers, and why
 * this format exists beside `.fluideq-look.json` rather than inside it: a
 * custom look changes the tuning of geometry compiled into the app (see the
 * comment in `customLooks.ts` on why it deliberately cannot change the
 * geometry itself), and a scene pack is nothing BUT geometry.
 *
 * The two formats also fail differently. A look file that does not parse is a
 * mis-clicked screenshot and the answer is "nothing found". A scene pack
 * arrives signed, and "the signature did not verify" is a different sentence
 * from "this is not a pack" — so the parser here is separate, and the signature
 * check lives in the main process ahead of it.
 *
 * Everything is clamped and bounded on the way in, exactly as `customLooks.ts`
 * does, and everything this version cannot use is dropped rather than refused
 * — a scene made by a newer FluidEQ has to play here as well as this version
 * can play it. Only what leaves nothing to draw at all is refused: a pack
 * with no English name, no id, or no shader.
 */

export const SCENE_PACK_SCHEMA = 1;

/**
 * What every pack this app writes carries as `fallbackStyle`, for FluidEQ
 * 2.5.2 and before: their Studio refuses a pack without one, and so does the
 * gallery's publish check, which still asks for a style name. This version
 * draws a scene only as itself and reads none (Ivan, 2026-11-14: "we cannot
 * have fallbacks"), so the value is the app's, written where a project
 * becomes a pack and never shown to a member or their AI. One that every
 * FluidEQ has always had; not `schema`, which an older reader would refuse.
 */
export const LEGACY_FALLBACK_STYLE: GraphStyle = 'dots';

/** Alongside `custom:`; never a member of `GraphStyle`. */
export const PREMIUM_LOOK_PREFIX = 'premium:';

export {
  MAX_PARAM_MAGNITUDE,
  MAX_SCENE_PARAMS,
  MAX_SHADER_BYTES,
  MAX_SWATCH_COLOURS,
  SCENE_PARAM_ID,
} from './scenePackFields';
export type { IScenePackParam, TLocalizedName } from './scenePackFields';
export type {
  IScenePackColour,
  IScenePackPalette,
  ISceneChoiceOption,
} from './scenePackFields';
export type { IScenePaletteValue } from './scenePalette';

// Accommodate a 6 MiB lossless atlas after base64 expansion, plus the bounded
// shader and metadata. Decoded artwork dimensions are checked separately.
// 10 MiB from 2026-11-28, with the publish limit (`MAX_PUBLISH_BYTES`): a
// reader that stopped at 9 would refuse a scene the Studio let through. Every
// FluidEQ up to 2.5 still stops at 9 MiB for an official pack.
export const MAX_PACK_BYTES = 10 * 1024 * 1024;

export interface IScenePack {
  schema: number;
  /** Server-issued and stable. The picker id is `premium:<id>`. */
  id: string;
  /** Bumped by the author. The cache compares it to decide a re-download. */
  version: number;
  /** The uniform contract this shader was written against. */
  contract: number;
  names: TLocalizedName;
  /** The free form drawn whenever this scene cannot run. */
  fallbackStyle: GraphStyle;
  /** Two to four hex colours for the picker row's icon. No GL needed. */
  swatch: string[];
  /**
   * GLSL ES 3.00 body providing `vec4 sceneColour(vec2 uv)`. Never a whole
   * program: the app owns the version line, the uniforms and `main()`.
   */
  source: string;
  params: IScenePackParam[];
  /**
   * Its colour palettes (contract 9, `scenePalette.ts`), declared among
   * `params` but apart from the sliders and their eight. Absent is none.
   */
  palettes?: IScenePackPalette[];
  /**
   * Its single colours (contract 9, `sceneColourControl.ts`), apart from
   * the sliders and the palettes. Absent is none.
   */
  colours?: IScenePackColour[];
  /** Optional signed colour atlas; paid image bytes stay in the scene pack. */
  artwork?: ISceneArtwork;
  /** Optional bottom/top of the live dB scale in normalized panel coordinates. */
  spectrumRange?: readonly [number, number];
  /**
   * How the scene answers the music (see `sceneResponse.ts`), as its author
   * tuned it. Absent means as the engine hears it.
   */
  response?: ISceneResponse;
  /**
   * The wave's height and position the author built the scene around, set on
   * the Studio's stage and published with the scene: the listener sees it as
   * its author meant it, rather than under whatever the graph happened to be
   * left on. Their own change wins over it and is remembered per scene, with
   * a way back to this. Absent means the graph's own setting, as before.
   */
  wave?: ISceneWave;
  /**
   * Its elements in the window around it, drawn in Ambient mode
   * (`sceneAmbient.ts`). Absent means none.
   */
  ambient?: ISceneAmbient;
  /**
   * A 3D world drawn in front of the shader (`sceneWorld.ts`). The shader is
   * its sky here and the whole scene on a FluidEQ that predates worlds, which
   * ignores this field. Absent means the shader alone, as before.
   */
  world?: ISceneWorld;
  /**
   * How far the viewer may turn, tilt and zoom a 3D scene by dragging it
   * (`sceneCamera.ts`). Absent means the scene cannot be turned.
   */
  camera?: ISceneCameraLimits;
  /** It draws each frequency over its grid line (`sceneGraph.ts`). */
  graph?: true;
  /**
   * What the scene keeps in view on a screen narrower (or, when it says,
   * wider) than it was composed for (`sceneFraming.ts`). Absent, it is drawn
   * on every shape exactly as it always was.
   */
  framing?: ISceneFraming;
  /**
   * What it throws from the viewer's hand (`scenePointer.ts`). Absent, the
   * mouse draws nothing over it.
   */
  pointer?: IScenePointer;
  /**
   * The colours it lends the window around it (`sceneWindowColours.ts`).
   * Absent, the window takes colours from the scene's own palette by a fixed
   * rule, or from its picture where it declares none.
   */
  windowColours?: ISceneWindowColours;
  /**
   * The sets it names at the five hours of its day (`windowColourStops`,
   * `sceneWindowColours.ts`), the two-point keys folded in as the 0 and 100
   * points (`sceneWindowColourStopsOf`). What the window blends by the
   * scene's time of day; `windowColours` above is the one set a FluidEQ
   * older than the points reads. Absent, every point is worked out by the
   * app.
   */
  windowColourStops?: ISceneWindowColourStops;
}

/**
 * The signed wrapper a pack travels in.
 *
 * The signature covers the LITERAL payload bytes, carried as base64, and the
 * bytes are parsed only after they verify. That deletes the canonicalisation
 * problem outright — no key ordering, no whitespace, no BOM to argue about.
 */
export interface IScenePackEnvelope {
  schema: number;
  keyId: string;
  algorithm: 'ed25519';
  payload: string;
  signature: string;
}

/**
 * A Plus look the account cannot draw yet, as the picker shows it.
 *
 * What the server's public catalogue answers for every pack: enough to paint a
 * row — the name in every language, the swatch for its icon, the free form it
 * stands in for — and nothing that is worth paying for. The shader source
 * never travels this way.
 */
export interface IScenePackCatalogueEntry {
  id: string;
  version: number;
  names: TLocalizedName;
  fallbackStyle: GraphStyle;
  swatch: string[];
}

export const premiumLookId = (packId: string): string =>
  `${PREMIUM_LOOK_PREFIX}${packId}`;

export const isPremiumLookId = (id: string): boolean =>
  id.startsWith(PREMIUM_LOOK_PREFIX);

export const packIdOfLook = (lookId: string): string =>
  lookId.slice(PREMIUM_LOOK_PREFIX.length);

/**
 * A locked row's id in the picker. Its own prefix, never `premium:`: a locked
 * row is not a selectable look, and giving it a real look's id would let the
 * cycle, the stored selection and the plot click all land on something that
 * cannot draw. Choosing one opens the upgrade card instead.
 */
export const LOCKED_LOOK_PREFIX = 'locked:';

export const lockedLookId = (packId: string): string =>
  `${LOCKED_LOOK_PREFIX}${packId}`;

export const isLockedLookId = (id: string): boolean =>
  id.startsWith(LOCKED_LOOK_PREFIX);

/**
 * A pack from anything, or `null` for the little that leaves nothing to draw.
 *
 * READING A PACK IS FORWARD-COMPATIBLE, ON PURPOSE. A scene made by a newer
 * FluidEQ has to play here as well as this version can play it: a field this
 * version has never heard of is ignored, a part it cannot use is dropped, and
 * what is left is still a pack. Crystal, published at contract 7, disappeared
 * from every copy of the app that spoke contract 6 — it used nothing that
 * build lacked, and the number alone took it off the picker.
 *
 * So `contract` is read as what the scene was WRITTEN AGAINST and never as
 * what it needs. The app declares every uniform it has whatever a pack says,
 * so a shader that really does use one this build has not got fails to
 * compile and the scene says so where it would be drawn, with Try again. `schema` is the one number that may still
 * refuse a pack, because it means "an older reader would get this document
 * WRONG": bump it for a change in what a field MEANS, never for a new field.
 *
 * A pack's own `fallbackStyle` is ignored: a scene is only ever drawn as
 * itself. The field is set to `LEGACY_FALLBACK_STYLE` so a pack this app
 * writes again carries what an older FluidEQ requires.
 */
export const normalizeScenePack = (given: unknown): IScenePack | null => {
  // A pack handed over in its built layout reads as the same pack
  // (`storedFormOf`): its palettes, colours and choices are controls here
  // too. Healed at this one door, so no path that builds a pack, writes it
  // down or compares it and reads it again can lose them: the looks' own
  // copy did (`memberScenes/store.ts`), and so did the comparison of a
  // project with its publication (`publishedAdoption.ts`), which read a
  // changed palette as no change.
  const raw = storedFormOf(given);
  if (!isRecord(raw)) {
    return null;
  }
  if (typeof raw.schema !== 'number' || raw.schema > SCENE_PACK_SCHEMA) {
    return null;
  }
  if (typeof raw.id !== 'string' || !PACK_ID.test(raw.id)) {
    return null;
  }
  const names = readNames(raw.names);
  const source = readSource(raw.source);
  if (!names || !source) {
    return null;
  }
  const fallbackStyle = LEGACY_FALLBACK_STYLE;
  // Dropped rather than refused: the scene draws without its picture, and a
  // picture this version cannot read is no reason to take the whole scene off
  // somebody's picker. The Studio names it for its author separately.
  const artwork =
    raw.artwork === undefined
      ? undefined
      : (normalizeSceneArtwork(raw.artwork) ?? undefined);
  // Kept in range rather than refused, like a response: a wave outside the
  // sliders' own ends is still a scene, and the ends are what it is drawn in.
  const wave = readSceneWave(raw.wave);
  const spectrumRange = readSpectrumRange(raw.spectrumRange);
  const params: IScenePackParam[] = [];
  const seen = new Set<string>();
  if (Array.isArray(raw.params)) {
    raw.params.forEach((entry) => {
      const param = readParam(entry);
      if (param && !seen.has(param.id) && params.length < MAX_SCENE_PARAMS) {
        seen.add(param.id);
        params.push(param);
      }
    });
  }
  // The palettes after every slider has its id: a palette that takes a
  // slider's name would be two controls saved under one.
  const palettes: IScenePackPalette[] = [];
  if (Array.isArray(raw.params)) {
    raw.params.forEach((entry) => {
      const palette = readPalette(entry);
      if (
        palette &&
        !seen.has(palette.id) &&
        palettes.length < MAX_SCENE_PALETTES
      ) {
        seen.add(palette.id);
        palettes.push(palette);
      }
    });
  }
  const colours: IScenePackColour[] = [];
  if (Array.isArray(raw.params)) {
    raw.params.forEach((entry) => {
      const colour = readColourControl(entry);
      if (
        colour &&
        !seen.has(colour.id) &&
        colours.length < MAX_SCENE_COLOURS
      ) {
        seen.add(colour.id);
        colours.push(colour);
      }
    });
  }
  // Kept in range rather than refused: a response is taste, and a slider
  // pushed past its end is still the author's meaning.
  const response =
    raw.response === undefined ? undefined : readResponse(raw.response);
  // Dropped rather than refused, like the artwork: a world this version
  // cannot build leaves the shader, which is the scene every older FluidEQ
  // plays from the same pack.
  const world =
    raw.world === undefined
      ? undefined
      : normalizeSceneWorld(
          raw.world,
          params.map((param) => param.id),
          artwork,
          palettes.map((palette) => palette.id),
        );
  // Dropped rather than refused, like a response: the scene plays without it.
  const ambient =
    raw.ambient === undefined
      ? undefined
      : normalizeSceneAmbient(raw.ambient, artwork);
  const graph = readSceneGraph(raw.graph);
  // Kept in range rather than refused, as a wave is.
  const camera = sceneCameraOf(raw.camera, graph === true);
  // Kept in range too; nothing usable is the scene framed as it always was.
  const framing = readSceneFraming(raw.framing);
  // And what it throws from the hand, which may name its elements.
  const pointer = readScenePointer(
    raw.pointer,
    ambient?.elements.map((element) => element.id),
  );
  // All three colours or none, never refused: without them the window takes
  // colours of its own from the scene.
  const windowColours = readSceneWindowColours(raw.windowColours);
  const windowColourStops = sceneWindowColourStopsOf(raw);
  return {
    schema: raw.schema,
    id: raw.id,
    version: Math.max(1, Math.round(readNumber(raw.version, 1))),
    contract: Math.max(1, Math.round(readNumber(raw.contract, 1))),
    names,
    fallbackStyle,
    swatch: readSwatch(raw.swatch),
    source,
    params,
    ...(palettes.length ? { palettes } : {}),
    ...(colours.length ? { colours } : {}),
    ...(artwork ? { artwork } : {}),
    ...(spectrumRange ? { spectrumRange } : {}),
    ...(response && !isNeutralResponse(response) ? { response } : {}),
    ...(wave ? { wave } : {}),
    ...(ambient ? { ambient } : {}),
    ...(world ? { world } : {}),
    ...(camera ? { camera } : {}),
    ...(graph ? { graph } : {}),
    ...(framing ? { framing } : {}),
    ...(pointer ? { pointer } : {}),
    ...(windowColours ? { windowColours } : {}),
    ...(windowColourStops ? { windowColourStops } : {}),
  };
};

/**
 * One row of the public catalogue, or `null`.
 *
 * The server decodes the signed payload and hands back the picker's fields in
 * its own column names. Nothing here is signed — it is a list of names and
 * colours, not something the GPU runs — so the checks are the same ones a pack
 * gets on the fields it shares: a row with no name is dropped, because there
 * is nothing to show, and a form this version has not got becomes the default
 * one rather than losing the row.
 */
export const normalizeCatalogueEntry = (
  raw: unknown,
): IScenePackCatalogueEntry | null => {
  if (!isRecord(raw)) {
    return null;
  }
  if (typeof raw.id !== 'string' || !PACK_ID.test(raw.id)) {
    return null;
  }
  const names = readNames(raw.names);
  if (!names) {
    return null;
  }
  return {
    id: raw.id,
    version: Math.max(1, Math.round(readNumber(raw.version, 1))),
    names,
    // Ignored, as a pack's is (`normalizeScenePack`).
    fallbackStyle: LEGACY_FALLBACK_STYLE,
    swatch: readSwatch(raw.swatch),
  };
};

/**
 * Never throws: the bytes arrived over a network and were signed, not vetted.
 * `partsOf` reads the parts a pack names by reference (`sceneParts.ts`);
 * without it, or with one of them missing, such a pack is not opened.
 */
export const parseScenePackPayload = (
  json: string,
  partsOf?: TPackPartsOf,
): IScenePack | null => {
  if (new TextEncoder().encode(json).byteLength > MAX_PACK_BYTES) {
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (hasSceneParts(raw)) {
    const inline = partsOf ? inlineSceneParts(raw, partsOf) : null;
    return inline ? normalizeScenePack(inline) : null;
  }
  return normalizeScenePack(raw);
};

/**
 * The wrapper's shape, before any cryptography is attempted on it.
 *
 * The schema is exact here, and that is the one gate a newer FluidEQ can shut
 * on an older one: everything else about a pack is read forgivingly (see
 * `normalizeScenePack`), so this number is only ever bumped when an older
 * reader would get the document WRONG — never to mark that something was
 * added to it.
 */
export const isScenePackEnvelope = (
  value: unknown,
): value is IScenePackEnvelope =>
  isRecord(value) &&
  value.schema === SCENE_PACK_SCHEMA &&
  typeof value.keyId === 'string' &&
  /^[a-z0-9-]{1,32}$/.test(value.keyId) &&
  value.algorithm === 'ed25519' &&
  isBase64(value.payload) &&
  isBase64(value.signature);

/**
 * The name to show, in the reader's language.
 *
 * The same fallback chain the dictionaries use — locale, then English, then
 * the key itself — so the picker, the gallery and a tooltip cannot disagree.
 * Never routed through `t()`: a runtime name is not a translation key, and the
 * test that guards the key namespace exists because one once rendered as its
 * own key in the menu with nothing failing anywhere.
 */
export const resolveSceneName = (
  pack: { names: TLocalizedName },
  locale: LocaleCode,
): string => pack.names[locale] ?? pack.names.en;

export const resolveParamName = (
  param: { names: TLocalizedName },
  locale: LocaleCode,
): string => param.names[locale] ?? param.names.en;
