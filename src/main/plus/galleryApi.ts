import type { IAccountConfig } from '../../common/accountConfig';
import {
  GALLERY_PAGE_SIZE,
  parseGalleryRow,
  parsePublishedRow,
  parseVersionFloorRow,
  parseVersionRow,
  type IGalleryQuery,
  type IGalleryScene,
  type IGalleryVersion,
  type IPublishedScene,
  type IVersionFloor,
  type TReportReason,
} from '../../common/plusGallery';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import { MAX_MEMBER_SCENE_FILE_BYTES } from '../../common/memberSceneFile';
import { readWebpSize } from '../../common/sceneArtwork';
import galleryPublishedFile from './galleryPublishedFile';
import { fetchSceneMedia } from './sceneMediaApi';
import { bringSceneParts } from './scenePartStore';
import { verifyMemberSceneEnvelope } from '../scenePackVerify';

/**
 * The gallery's server, spoken to with the member's own token, so every rule
 * about who may see what is the database's: `gallery_scenes` answers nothing
 * to an account that is not paying, and the bucket's policy serves a scene's
 * files only while it is published, unblocked and its author is not banned.
 *
 * Nothing here trusts what comes back. Rows go through the parsers in
 * `common/plusGallery`, a picture must be a small WebP by its own header, and
 * a scene file is only returned as an envelope — the caller verifies it
 * against the member key before a byte of it is used.
 *
 * Publishing and unpublishing, and every answer they can get back, are
 * `galleryPublishApi.ts`.
 */

/**
 * Largest picture accepted; the publishing function refuses bigger. A
 * 1280 by 720 WebP of a busy scene at a quality that shows it off lands
 * between 100 and 400KB.
 */
export const MAX_PICTURE_BYTES = 512 * 1024;

export const SCENE_BUCKET = 'member-scenes';

export type TGalleryFailure = 'offline' | 'signed-out' | 'forbidden' | 'server';

export interface IAuthorised {
  config: IAccountConfig;
  accessToken: string;
  fetchImpl?: typeof fetch;
}

export const headers = ({ config, accessToken }: IAuthorised) => ({
  apikey: config.supabaseAnonKey,
  Authorization: `Bearer ${accessToken}`,
  'Content-Type': 'application/json',
  Accept: 'application/json',
});

export const rpc = async (
  auth: IAuthorised,
  name: string,
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<Response> =>
  (auth.fetchImpl ?? fetch)(
    new URL(`/rest/v1/rpc/${name}`, auth.config.supabaseUrl).toString(),
    {
      method: 'POST',
      headers: headers(auth),
      body: JSON.stringify(body),
      ...(signal ? { signal } : {}),
    },
  );

const failureOf = (status: number): TGalleryFailure => {
  if (status === 401) {
    return 'signed-out';
  }
  return status === 403 ? 'forbidden' : 'server';
};

type TListOutcome =
  | {
      ok: true;
      scenes: IGalleryScene[];
      more: boolean;
    }
  | { ok: false; reason: TGalleryFailure };

/**
 * Servers that have answered they have no scene types (fluideq-premium
 * 0130), by address, for the life of the process: asked once, then never
 * again with a parameter they refuse.
 */
const serversWithoutKinds = new Set<string>();

/**
 * Whether a refusal is PostgREST finding no function that takes the arguments
 * sent (PGRST202): what a server from before the type answers to
 * `gallery_scenes` with `p_kind`, or from before a function to its name.
 */
export const refusesArguments = async (
  response: Response,
): Promise<boolean> => {
  if (response.status !== 404) {
    return false;
  }
  try {
    const body: unknown = await response.json();
    return (
      typeof body === 'object' &&
      body !== null &&
      'code' in body &&
      body.code === 'PGRST202'
    );
  } catch {
    return false;
  }
};

/** One ask, and whether a failure was the connection rather than the server. */
const listOnce = async (
  auth: IAuthorised,
  query: IGalleryQuery,
): Promise<
  TListOutcome | { ok: false; reason: TGalleryFailure; dropped: true }
> => {
  const server = auth.config.supabaseUrl;
  const kind = serversWithoutKinds.has(server) ? undefined : query.kind;
  // A server without types holds FluidEQ's scenes alone: every one of them
  // answers "made for FluidEQ", and none answers "wallpaper".
  if (kind === undefined && query.kind === 'wallpaper') {
    return { ok: true, scenes: [], more: false };
  }
  let response: Response;
  try {
    response = await rpc(auth, 'gallery_scenes', {
      p_category: query.category ?? null,
      p_author: query.authorId ?? null,
      p_query: query.query ?? null,
      p_sort: query.sort,
      // Only when asked: a server from before the week's views
      // refuses a parameter it does not have, and the window asks for this
      // only once the rows have shown the server knows it.
      ...(query.notMine ? { p_not_mine: true } : {}),
      ...(kind ? { p_kind: kind } : {}),
      // Scenes whose heavy parts are apart (premium 0187): this app opens them.
      p_parts: true,
      p_limit: GALLERY_PAGE_SIZE,
      p_offset: Math.max(0, Math.floor(query.offset ?? 0)),
    });
  } catch {
    return { ok: false, reason: 'offline', dropped: true };
  }
  if (!response.ok && kind && (await refusesArguments(response.clone()))) {
    // FluidEQ 2.6 can reach a server before 0130 is deployed there; the
    // gallery is then asked as it always was, and stays whole.
    serversWithoutKinds.add(server);
    return listOnce(auth, query);
  }
  if (!response.ok) {
    return { ok: false, reason: failureOf(response.status) };
  }
  let rows: unknown;
  try {
    rows = await response.json();
  } catch {
    // The body stopped arriving, or was not JSON; the first is by far the
    // likelier from PostgREST, and is the connection's doing.
    return { ok: false, reason: 'server', dropped: true };
  }
  if (!Array.isArray(rows)) {
    return { ok: false, reason: 'server' };
  }
  return {
    ok: true,
    scenes: rows.flatMap((row) => {
      const scene = parseGalleryRow(row);
      return scene ? [scene] : [];
    }),
    // Counted before parsing: a full page with a row dropped still has
    // another page behind it.
    more: rows.length >= GALLERY_PAGE_SIZE,
  };
};

/**
 * One page of the gallery.
 *
 * ASKED A SECOND TIME, AT ONCE, ONLY WHEN THE CONNECTION DROPPED. A connection
 * kept open from an earlier request is the one that fails after the computer
 * slept or sat idle — reset by the network or the server's proxy — and a new
 * one on the second ask goes through; that was a gallery saying "could not
 * load" to somebody whose next click worked. A server that answered is not
 * asked again: a 500 from this query is it running out of time, and asking
 * the same thing again straight away is more of what made it run out.
 */
export const listGallery = async (
  auth: IAuthorised,
  query: IGalleryQuery,
): Promise<TListOutcome> => {
  const first = await listOnce(auth, query);
  const outcome =
    !first.ok && 'dropped' in first ? await listOnce(auth, query) : first;
  return outcome.ok ? outcome : { ok: false, reason: outcome.reason };
};

export const listPublished = async (
  auth: IAuthorised,
): Promise<
  | { ok: true; scenes: IPublishedScene[] }
  | { ok: false; reason: TGalleryFailure }
> => {
  let response: Response;
  try {
    response = await rpc(auth, 'my_published_scenes', { p_parts: true });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (!response.ok) {
    return { ok: false, reason: failureOf(response.status) };
  }
  try {
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) {
      return { ok: false, reason: 'server' };
    }
    const scenes = rows.map(parsePublishedRow);
    // Dropping an unreadable publication can turn a broken response into
    // "you have not published anything", with nothing left to retry.
    return scenes.every(
      (scene): scene is IPublishedScene => scene !== undefined,
    )
      ? { ok: true, scenes }
      : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'server' };
  }
};

/**
 * The highest version each of this maker's scenes was ever out at, the
 * unpublished ones included (server migration 0039), so publishing goes out
 * above what members may still hold. A server before 0039 has no such
 * question to answer, which reads as no floors: the live list is then all
 * there is, as it always was.
 */
export const listVersionFloors = async (
  auth: IAuthorised,
): Promise<
  { ok: true; floors: IVersionFloor[] } | { ok: false; reason: TGalleryFailure }
> => {
  let response: Response;
  try {
    response = await rpc(auth, 'my_scene_version_floors', {});
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.status === 404) {
    return { ok: true, floors: [] };
  }
  if (!response.ok) {
    return { ok: false, reason: failureOf(response.status) };
  }
  try {
    const rows: unknown = await response.json();
    return Array.isArray(rows)
      ? {
          ok: true,
          floors: rows.flatMap((row) => {
            const floor = parseVersionFloorRow(row);
            return floor ? [floor] : [];
          }),
        }
      : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'server' };
  }
};

/**
 * A scene's versions before the one showing, newest first, with what its maker
 * wrote about each (fluideq-premium 0026). A server before 0026 has no such
 * question to answer, which reads as a scene with no earlier versions.
 */
export const listVersions = async (
  auth: IAuthorised,
  authorId: string,
  sceneId: string,
): Promise<
  | { ok: true; versions: IGalleryVersion[] }
  | { ok: false; reason: TGalleryFailure }
> => {
  let response: Response;
  try {
    response = await rpc(auth, 'scene_version_history', {
      p_author: authorId,
      p_scene: sceneId,
    });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.status === 404) {
    return { ok: true, versions: [] };
  }
  if (!response.ok) {
    return { ok: false, reason: failureOf(response.status) };
  }
  try {
    const rows: unknown = await response.json();
    return Array.isArray(rows)
      ? {
          ok: true,
          versions: rows.flatMap((row) => {
            const version = parseVersionRow(row);
            return version ? [version] : [];
          }),
        }
      : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'server' };
  }
};

export const objectUrl = (config: IAccountConfig, path: string) =>
  new URL(
    `/storage/v1/object/authenticated/${SCENE_BUCKET}/${path}`,
    config.supabaseUrl,
  ).toString();

/** The two files of a published scene, by the paths the server writes. */
export const publishedPath = (
  authorId: string,
  sceneId: string,
  file: 'scene.json' | 'picture.webp',
) => `${authorId}/${sceneId}/${file}`;

/**
 * A published file, read whole.
 *
 * `version` names the copy expected. A publication overwrites a scene's files
 * at the same paths, and the storage CDN goes on answering a path with the
 * copy it replaced for up to a minute (supabase.com/docs/guides/storage/cdn/
 * smart-cdn): the Studio, asking for the published scene the moment a
 * publication finished, was handed the version before it and said v11 under
 * a gallery that said v12. The CDN keys on the query string, so a named
 * version is fetched from the origin the first time it is asked for.
 */
export const download = async (
  auth: IAuthorised,
  path: string,
  maxBytes: number,
  version?: string,
  /** Stops the download: it then answers nothing, as any failure does. */
  signal?: AbortSignal,
): Promise<Uint8Array | undefined> => {
  // From R2 first (`sceneMediaApi.ts`). The name is the one this path reads,
  // so its read rules are the same; a refusal or a paused allowance answers
  // nothing, as a refused read here always did, and never falls back.
  const fromMedia = await fetchSceneMedia(
    auth,
    { object: path },
    maxBytes,
    signal,
  );
  if (fromMedia.kind === 'bytes') {
    return fromMedia.bytes;
  }
  if (fromMedia.kind !== 'fallback') {
    return undefined;
  }
  try {
    const url = new URL(objectUrl(auth.config, path));
    if (version !== undefined) {
      url.searchParams.set('version', version);
    }
    const response = await (auth.fetchImpl ?? fetch)(url.toString(), {
      headers: headers(auth),
      cache: 'no-store',
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) {
      return undefined;
    }
    const declared = Number(response.headers.get('content-length') ?? '0');
    if (declared > maxBytes) {
      return undefined;
    }
    // Read whole rather than streamed: see `scripted-edits.md` on `pipeline`.
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes.length <= maxBytes ? bytes : undefined;
  } catch {
    return undefined;
  }
};

/** The largest picture a card decodes; the app publishes 1280 by 720. */
const MAX_PICTURE_WIDTH = 1920;
const MAX_PICTURE_HEIGHT = 1080;

/**
 * A still WebP no bigger than a card's picture, by its own header, whatever
 * it claims to be. The byte limit alone let half a megabyte declare 16383
 * pixels a side, a gigabyte in the window of everyone who scrolled past it.
 */
export const isCardPicture = (bytes: Uint8Array) => {
  const size = readWebpSize((at) => bytes[at], bytes.length);
  return (
    size !== null &&
    size.width <= MAX_PICTURE_WIDTH &&
    size.height <= MAX_PICTURE_HEIGHT
  );
};

/** Where a scene's published picture is: a file its publication staged, or
 * the old fixed path (`galleryPublishedFile`). */
export const publishedPictureFile = (
  auth: IAuthorised,
  authorId: string,
  sceneId: string,
): Promise<string | undefined> =>
  galleryPublishedFile(authorId, sceneId, 'picture.webp', (body) =>
    rpc(auth, 'published_scene_file', body),
  );

/**
 * Whether the file's name alone says which picture it holds. A staged file
 * (`<scene>/preview/<upload>.<format>.<payload digest>.picture.webp`, whose
 * shape `galleryPublishedFile` already checked) is written once and never
 * over: the upload service writes it without replacing and refuses other
 * bytes under that name. The old fixed path is rewritten in place whenever
 * the scene is republished, so its name says nothing.
 */
export const isLastingPictureFile = (file: string) =>
  file.includes('/preview/');

/** The picture in `file`, as bytes that are a WebP. */
export const downloadPicture = async (
  auth: IAuthorised,
  file: string,
  /** The copy the gallery row names (`download`). */
  version?: string,
): Promise<Uint8Array | undefined> => {
  const bytes = await download(auth, file, MAX_PICTURE_BYTES, version);
  return bytes && isCardPicture(bytes) ? bytes : undefined;
};

/**
 * A downloaded scene file, unverified: the caller checks the signature. One
 * that names its heavy parts by reference is answered only once they are all
 * here, read off the signed payload alone.
 */
export const envelopeOf = async (
  auth: IAuthorised,
  bytes: Uint8Array,
): Promise<IScenePackEnvelope | undefined> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return undefined;
  }
  if (!isScenePackEnvelope(parsed)) {
    return undefined;
  }
  const payload = verifyMemberSceneEnvelope(parsed);
  return payload === undefined || (await bringSceneParts(auth, payload))
    ? parsed
    : undefined;
};

/** The published scene file (`envelopeOf`). */
export const fetchEnvelope = async (
  auth: IAuthorised,
  authorId: string,
  sceneId: string,
  /** The version the gallery row names (`download`). */
  version?: number,
): Promise<IScenePackEnvelope | undefined> => {
  const file = await galleryPublishedFile(
    authorId,
    sceneId,
    'scene.json',
    (body) => rpc(auth, 'published_scene_file', body),
  );
  if (!file) {
    return undefined;
  }
  const bytes = await download(
    auth,
    file,
    MAX_MEMBER_SCENE_FILE_BYTES,
    version === undefined ? undefined : String(version),
  );
  return bytes ? envelopeOf(auth, bytes) : undefined;
};

/** Counted once per member per scene; the member's own does not count. */
export const recordAdd = async (
  auth: IAuthorised,
  authorId: string,
  sceneId: string,
): Promise<boolean> => {
  try {
    const response = await rpc(auth, 'record_scene_add', {
      p_author: authorId,
      p_scene: sceneId,
    });
    return response.ok;
  } catch {
    return false;
  }
};

/**
 * An add of one of FluidEQ's own scenes (premium migration 0047), which
 * `record_scene_add` cannot hold: those have no author account.
 */
export const recordOfficialAdd = async (
  auth: IAuthorised,
  sceneId: string,
): Promise<boolean> => {
  try {
    const response = await rpc(auth, 'record_official_scene_add', {
      p_scene: sceneId,
    });
    return response.ok;
  } catch {
    return false;
  }
};

export const reportScene = async (
  auth: IAuthorised,
  authorId: string,
  sceneId: string,
  reason: TReportReason,
): Promise<boolean> => {
  try {
    const response = await rpc(auth, 'report_scene', {
      p_author: authorId,
      p_scene: sceneId,
      p_reason: reason,
    });
    return response.ok;
  } catch {
    return false;
  }
};
