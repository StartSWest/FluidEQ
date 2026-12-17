import {
  MAX_MEMBER_NAME_LENGTH,
  memberLookId,
  parseMemberLookId,
  sanitizeDisplayText,
  type IMemberLookRef,
} from './memberScenes';
import { readSceneCamera, type ISceneCameraLimits } from './sceneCamera';
import { SCENE_CONTRACT_VERSION } from './sceneUniformContract';
import { isWallpaperKind, type TSceneKind } from './sceneKind';
import {
  isPremiumLookId,
  packIdOfLook,
  premiumLookId,
  type TLocalizedName,
} from './scenePacks';
import {
  noteIn,
  readVersionNote,
  readVersionNotes,
  type TVersionNotes,
} from './sceneVersionNote';

/** Reserved catalogue identity, never a member account. */
export const FLUIDEQ_CREATOR_ID = '00000000-0000-4000-8000-000000000001';

/**
 * Whose scene a like on this look is, as the server files it: the member who
 * made it, or the FluidEQ author for one of FluidEQ's own, which the server
 * has counted likes on since 0048. Nothing for a standard look or an id that
 * does not parse, so neither is ever sent.
 */
export const likedSceneOf = (lookId: string): IMemberLookRef | undefined =>
  parseMemberLookId(
    isPremiumLookId(lookId)
      ? memberLookId(FLUIDEQ_CREATOR_ID, packIdOfLook(lookId))
      : lookId,
  );

/**
 * The Plus gallery: scenes members publish, as the server lists them and the
 * app shows them.
 *
 * Everything that arrives from the server is read through the parsers here
 * before anything is drawn from it. The server already refuses what does not
 * belong, but a name is still text somebody typed, so it is cleaned the way
 * every other name on screen is, and a row that does not parse is dropped
 * rather than shown half-read.
 */

/**
 * The categories a member files a scene under, in the order they are offered.
 * The server holds the same list (`gallery_categories()`, 0012 to 0154, and
 * `publish-member-scene`); a new one is added to all three in one release,
 * with its words for the chat (`sceneCategoryGuide.ts`).
 */
export const PLUS_CATEGORIES = [
  'spectrums',
  'music',
  'nature',
  'seasons',
  'water',
  'cities',
  'cozy',
  'still-life',
  'space',
  'sci-fi',
  'fantasy',
  'characters',
  'anime',
  'animals',
  'party',
  'travel',
  'fire-light',
  'retro-games',
  'minimal',
  'abstract',
  'worlds-3d',
  'other',
] as const;

export type TPlusCategory = (typeof PLUS_CATEGORIES)[number];

/** How many of a list's scenes each category holds, every category named. */
export type TCategoryCounts = Record<TPlusCategory, number>;

export const isPlusCategory = (value: unknown): value is TPlusCategory =>
  typeof value === 'string' &&
  (PLUS_CATEGORIES as readonly string[]).includes(value);

/**
 * How the gallery is ordered. The last three need a server that knows when a
 * scene was first published (`firstPublishedAt`): `week-new` is the scenes
 * first published in the last seven days, `week-updated` the older scenes
 * with a new version in them, `added` the scenes the most members added
 * (Ivan, 2026-11-12: "This week: new" and "This week: updates", and "Most
 * used").
 */
export const GALLERY_SORTS = [
  'liked',
  'week',
  'new',
  'week-new',
  'week-updated',
  'added',
] as const;

export type TGallerySort = (typeof GALLERY_SORTS)[number];

export const isGallerySort = (value: unknown): value is TGallerySort =>
  typeof value === 'string' &&
  (GALLERY_SORTS as readonly string[]).includes(value);

/** Rows asked for at a time; the server answers at most a hundred. */
export const GALLERY_PAGE_SIZE = 60;

/** Longest search the gallery sends. Longer matches nothing anyway. */
export const MAX_GALLERY_QUERY = 60;

export interface IGalleryQuery {
  category?: TPlusCategory;
  /** One maker's page. */
  authorId?: string;
  query?: string;
  sort: TGallerySort;
  /**
   * Leave out what this member can already play — owned, given or their own
   * ("Not mine yet", Ivan 2026-11-12).
   */
  notMine?: boolean;
  /**
   * Only scenes of this type (fluideq-premium 0130); absent, every type.
   */
  kind?: TSceneKind;
  offset?: number;
}

export interface IGalleryScene {
  /** The signed FluidEQ collection, delivered through the official pack store. */
  official?: boolean;
  /**
   * A scene from one of FluidEQ's helper accounts (premium 0121, Ivan
   * 2026-11-25: "whatever comes from that account is also Original"): shown
   * as FluidEQ's own, with its name, mark, badge and page. Never `official`
   * as well: underneath it is a member scene, signed with the member key, run
   * under the member rules and fetched by its author's id.
   */
  fromFluidEQ?: boolean;
  /** The id the look picker uses once it is added. */
  lookId: string;
  authorId: string;
  sceneId: string;
  /** Their profile's display name and handle, or null without a profile. */
  authorName: string | null;
  authorHandle: string | null;
  version: number;
  category: TPlusCategory;
  /**
   * A second category the scene is filed under, never the first again
   * (fluideq-premium 0018). The gallery finds it under either; a card names
   * the first.
   */
  category2?: TPlusCategory;
  names: TLocalizedName;
  swatch: string[];
  hasPhoto: boolean;
  likes: number;
  likesWeek: number;
  adds: number;
  /** When it was last published or updated, as the server wrote it. */
  updatedAt: string;
  liked: boolean;
  added: boolean;
  /** What its maker wrote about the current version (fluideq-premium 0026). */
  versionNote?: string;
  /**
   * The same in every language it was written in, `versionNote` its English
   * (fluideq-premium 0108); absent for a version published before.
   */
  versionNotes?: TVersionNotes;
  /**
   * The first version it was published at. A current version past it is an
   * update rather than the scene arriving; absent from a server before 0026.
   */
  firstVersion?: number;
  /**
   * When the scene first went out, as the server wrote it. Null where the
   * server keeps no such time for a scene; absent altogether from a server
   * that does not know it, which is how the app tells it may not ask for
   * the week's new and updated scenes.
   */
  firstPublishedAt?: string | null;
  /**
   * How far its viewer may turn and zoom it: the pack's own `camera`, which
   * the listing carries so a card can say the scene is 3D before anybody owns
   * it. Absent for a scene that cannot be moved, and from a server that does
   * not send it yet.
   */
  camera?: ISceneCameraLimits;
  /**
   * A general live wallpaper made in FluidWallpapers rather than a scene
   * made for FluidEQ (fluideq-premium 0130). Absent for FluidEQ's, and for
   * every row from a server before the type, where every scene is FluidEQ's.
   */
  wallpaper?: true;
  /**
   * What the scene was written against (one numbering for FluidEQ and
   * FluidWallpapers; 10 is FluidWallpapers' overlays), where the listing
   * says it: official scenes (fluideq-premium 0169). Absent for a member's
   * scene, whose contract is inside its signed pack.
   */
  contract?: number;
}

/**
 * Whether FluidEQ draws a scene whole. Its own always; a FluidWallpapers
 * scene only once the listing says it was written against no more than
 * FluidEQ draws (Ivan, 2026-12-16: "so it seems fluidwallaper scenes not
 * showing in here? we need a filter to show them"). Past that it would play
 * without its overlays, unlike its picture; with no contract said it is not
 * known, and is left out.
 */
export const sceneDrawnHere = (
  scene: Pick<IGalleryScene, 'wallpaper' | 'contract'>,
): boolean =>
  !scene.wallpaper ||
  (scene.contract !== undefined && scene.contract <= SCENE_CONTRACT_VERSION);

/**
 * One version of a scene, as `scene_version_history` lists it. History only:
 * a scene plays its latest version, and only that one is on the server
 * (Ivan, 2026-11-28).
 */
export interface IGalleryVersion {
  version: number;
  note?: string;
  /** `note` in every language it was written in (fluideq-premium 0108). */
  notes?: TVersionNotes;
  publishedAt: string;
  /**
   * Whether the server still holds this version's files. Since 2026-11-28 it
   * holds a scene's latest version alone, so every earlier one answers no;
   * the app shows none of them. The admin's inspector, which read this to
   * show which version it could open, lives in FluidWallpapers since 2.6.
   * Absent from a server before 2026-11-09: read as no.
   */
  available?: boolean;
}

export interface IPublishedScene {
  /** Server-authorized FluidEQ publication, separate from this account's member scenes. */
  official?: boolean;
  sceneId: string;
  version: number;
  category: TPlusCategory;
  category2?: TPlusCategory;
  names: TLocalizedName;
  swatch: string[];
  likes: number;
  adds: number;
  publishedAt: string;
  updatedAt: string;
  /** Taken down by the maker of FluidEQ: listed for its author, shown to nobody. */
  blocked: boolean;
}

/**
 * The highest version one of this maker's scenes was ever in the gallery at
 * (server migration 0039). Kept when the scene is unpublished: members who
 * installed it still hold that number, so a publication of it again has to go
 * out above it.
 */
export interface IVersionFloor {
  sceneId: string;
  version: number;
}

/**
 * The number a scene is published under now, from a maker's own list, so the
 * next publication can go out above it.
 *
 * A publication is either a member's or one of FluidEQ's own, and the rule
 * that a scene's content may only change under a HIGHER number belongs to
 * both. Asking this with the official rows filtered out was the bug: an
 * account granted official publishing has its scenes in that half of the list
 * and a member half that is empty, so the question came back "nothing is
 * published" every time and every republication went out under the number
 * already on the shelf — which the listener then refuses, because an official
 * scene is only taken when its version is strictly greater. The scene looked
 * published and no machine ever changed.
 *
 * The highest of them wins. A maker sees only their own publications here
 * (the server answers the official half solely to an official publisher), so
 * this cannot be driven by somebody else's number, and where an id exists as
 * both kinds neither can be published underneath the other.
 *
 * The floors count too: the highest version each scene was EVER out at, which
 * outlives unpublishing it (server migration 0039). The live list alone
 * forgot an unpublished scene, so publishing it again proposed the number
 * members still held — which the server then refused, the rule met as a wall.
 */
export const heldVersionOf = (
  scenes: readonly IPublishedScene[],
  sceneId: string,
  floors: readonly IVersionFloor[] = [],
): number | undefined => {
  const versions = [
    ...scenes
      .filter((scene) => scene.sceneId === sceneId)
      .map((scene) => scene.version),
    ...floors
      .filter((floor) => floor.sceneId === sceneId)
      .map((floor) => floor.version),
  ];
  return versions.length > 0 ? Math.max(...versions) : undefined;
};

export const REPORT_REASONS = [
  'rights',
  'flashing',
  'offensive',
  'broken',
] as const;

export type TReportReason = (typeof REPORT_REASONS)[number];

export const isReportReason = (value: unknown): value is TReportReason =>
  typeof value === 'string' &&
  (REPORT_REASONS as readonly string[]).includes(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const HEX_COLOUR = /^#[0-9a-f]{6}$/i;
const HANDLE = /^[a-z0-9_]{3,20}$/;
const LOCALE = /^(?:[a-z]{2}|zh-Hant)$/;
const MAX_AUTHOR_NAME = 60;

/** PostgREST hands a `bigint` back as a string; both read as a count. */
export const readCount = (value: unknown): number | undefined => {
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isInteger(number) && number >= 0
    ? number
    : undefined;
};

export const readNames = (value: unknown): TLocalizedName | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const names: Record<string, string> = {};
  Object.entries(value).forEach(([locale, raw]) => {
    const name = sanitizeDisplayText(raw);
    if (LOCALE.test(locale) && name && name.length <= MAX_MEMBER_NAME_LENGTH) {
      names[locale] = name;
    }
  });
  return names.en ? (names as TLocalizedName) : undefined;
};

export const readSwatch = (value: unknown): string[] | undefined =>
  Array.isArray(value) &&
  value.length >= 2 &&
  value.length <= 4 &&
  value.every((colour) => typeof colour === 'string' && HEX_COLOUR.test(colour))
    ? value.map((colour: string) => colour.toLowerCase())
    : undefined;

/**
 * The second category a row carries, or nothing: a server older than 0018
 * sends none, and one that is not a category or repeats the first is not a
 * second category, so the row keeps its first alone rather than being lost.
 */
export const readSecondCategory = (
  value: unknown,
  first: TPlusCategory,
): { category2?: TPlusCategory } =>
  isPlusCategory(value) && value !== first ? { category2: value } : {};

/**
 * What a row is filed under, or undefined for one that says nothing.
 *
 * `categories` is what its maker chose (the server's 0152); `category` and
 * `category2` beside it never say one newer than the first nine, for the
 * apps that drop a row over a word they do not know, as this one did until
 * `spectrums`. So the first is read here, and a word this app does not know
 * either is passed over: a scene is filed under what is left, or as abstract,
 * and is always in the gallery.
 */
export const readCategories = (
  row: Record<string, unknown>,
): { category: TPlusCategory; category2?: TPlusCategory } | undefined => {
  const said = Array.isArray(row.categories)
    ? row.categories
    : [row.category, row.category2];
  const [category, second] = said.filter(isPlusCategory);
  if (category) {
    return { category, ...readSecondCategory(second, category) };
  }
  return said.some((word) => typeof word === 'string' && word !== '')
    ? { category: 'abstract' }
    : undefined;
};

/** A maker's display name as a row carries it: cleaned and bounded, or null. */
export const readAuthorName = (value: unknown): string | null =>
  sanitizeDisplayText(value)?.slice(0, MAX_AUTHOR_NAME) || null;

/** A maker's handle as a row carries it, or null for one that is not a handle. */
export const readAuthorHandle = (value: unknown): string | null =>
  typeof value === 'string' && HANDLE.test(value) ? value : null;

export const readDate = (value: unknown): string | undefined =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value))
    ? value
    : undefined;

/** One row of `gallery_scenes`, or nothing when any part of it is not right. */
export const parseGalleryRow = (value: unknown): IGalleryScene | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const authorId =
    typeof value.author_id === 'string' ? value.author_id.toLowerCase() : '';
  const sceneId = typeof value.scene_id === 'string' ? value.scene_id : '';
  const lookId = memberLookId(authorId, sceneId);
  if (!parseMemberLookId(lookId)) {
    return undefined;
  }
  const official = value.official === true;
  if (official !== (authorId === FLUIDEQ_CREATOR_ID)) {
    return undefined;
  }
  const fromFluidEQ = !official && value.fluideq_helper === true;
  const names = readNames(value.names);
  const swatch = readSwatch(value.swatch);
  const version = readCount(value.version);
  const likes = readCount(value.likes);
  const likesWeek = readCount(value.likes_week);
  const adds = readCount(value.adds);
  const filed = readCategories(value);
  const updatedAt = readDate(value.updated_at);
  // Read as the pack's own is, so the card and the scene agree on whether it
  // moves; a value that lets the camera move nowhere is no camera.
  const camera = readSceneCamera(value.camera);
  if (
    !names ||
    !swatch ||
    !version ||
    likes === undefined ||
    likesWeek === undefined ||
    adds === undefined ||
    !updatedAt ||
    !filed
  ) {
    return undefined;
  }
  return {
    lookId: official ? premiumLookId(sceneId) : lookId,
    ...(official ? { official: true } : {}),
    ...(fromFluidEQ ? { fromFluidEQ: true } : {}),
    authorId,
    sceneId,
    authorName:
      official || fromFluidEQ ? 'FluidEQ' : readAuthorName(value.author_name),
    authorHandle:
      official || fromFluidEQ
        ? 'fluideq'
        : readAuthorHandle(value.author_handle),
    version,
    ...filed,
    names,
    swatch,
    hasPhoto: value.has_photo === true,
    likes,
    likesWeek,
    adds,
    updatedAt,
    liked: value.liked === true,
    added: value.added === true,
    ...readVersionFields(value, version),
    ...readFirstPublished(value),
    ...(camera ? { camera } : {}),
    // FluidEQ's own scenes have a type too (fluideq-premium 0132): an
    // official publisher can publish a wallpaper from FluidWallpapers, and
    // reading every official row as FluidEQ's showed one as made for FluidEQ
    // (Ivan, 2026-11-29). A server before 0132 answers 'fluideq' for them.
    ...(isWallpaperKind(value.kind) ? { wallpaper: true } : {}),
    ...readContract(value.contract),
  };
};

/** `contract`: a whole number from 1, or absent (a member's row, an older listing). */
const readContract = (value: unknown): Pick<IGalleryScene, 'contract'> =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1
    ? { contract: value }
    : {};

/** `first_published_at`: a time, null, or absent from an older server. */
const readFirstPublished = (
  value: Record<string, unknown>,
): Pick<IGalleryScene, 'firstPublishedAt'> => {
  if (!('first_published_at' in value)) {
    return {};
  }
  return { firstPublishedAt: readDate(value.first_published_at) ?? null };
};

/** The version columns 0026 adds, kept only when they make sense together. */
const readVersionFields = (
  value: Record<string, unknown>,
  version: number,
): Pick<IGalleryScene, 'versionNote' | 'versionNotes' | 'firstVersion'> => {
  const note = readVersionNote(value.version_note);
  const notes = note ? readVersionNotes(value.version_notes) : undefined;
  const first = readCount(value.first_version);
  return {
    ...(note ? { versionNote: note } : {}),
    ...(notes ? { versionNotes: notes } : {}),
    ...(first && first <= version ? { firstVersion: first } : {}),
  };
};

/** One row of `scene_version_history`, or nothing when it is not right. */
export const parseVersionRow = (
  value: unknown,
): IGalleryVersion | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const version = readCount(value.version);
  const publishedAt = readDate(value.published_at);
  const note = readVersionNote(value.note);
  if (!version || !publishedAt || note === undefined) {
    return undefined;
  }
  const notes = note ? readVersionNotes(value.notes) : undefined;
  return {
    version,
    publishedAt,
    ...(note ? { note } : {}),
    ...(notes ? { notes } : {}),
    ...(typeof value.available === 'boolean'
      ? { available: value.available }
      : {}),
  };
};

/** One row of `my_scene_version_floors`, or nothing when it is not one. */
export const parseVersionFloorRow = (
  value: unknown,
): IVersionFloor | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const sceneId = typeof value.scene_id === 'string' ? value.scene_id : '';
  const version = readCount(value.version);
  return /^[a-z][a-z0-9-]{1,47}$/.test(sceneId) && version
    ? { sceneId, version }
    : undefined;
};

/** One row of `my_published_scenes`. */
export const parsePublishedRow = (
  value: unknown,
): IPublishedScene | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const sceneId = typeof value.scene_id === 'string' ? value.scene_id : '';
  const names = readNames(value.names);
  const swatch = readSwatch(value.swatch);
  const version = readCount(value.version);
  const likes = readCount(value.likes);
  const adds = readCount(value.adds);
  const filed = readCategories(value);
  const publishedAt = readDate(value.published_at);
  const updatedAt = readDate(value.updated_at);
  if (
    !/^[a-z][a-z0-9-]{1,47}$/.test(sceneId) ||
    !names ||
    !swatch ||
    !version ||
    likes === undefined ||
    adds === undefined ||
    !publishedAt ||
    !updatedAt ||
    !filed
  ) {
    return undefined;
  }
  return {
    sceneId,
    version,
    ...filed,
    names,
    swatch,
    likes,
    adds,
    publishedAt,
    updatedAt,
    blocked: value.blocked === true,
    ...(value.official === true ? { official: true } : {}),
  };
};

/** A search as the server is sent it: trimmed, bounded, or nothing at all. */
export const cleanGalleryQuery = (value: unknown): string | undefined => {
  const text = sanitizeDisplayText(value);
  return text ? text.slice(0, MAX_GALLERY_QUERY) : undefined;
};

/**
 * A version's line as a reader sees it: their language's, or English, the
 * one every line has (Ivan, 2026-11-12). Undefined for no line.
 */
export const versionLineIn = (
  line: string | undefined,
  lines: TVersionNotes | undefined,
  locale: string,
): string | undefined => {
  if (lines) {
    return noteIn(lines, locale);
  }
  return line;
};
