/**
 * A scene whose heavy parts are kept on the server's R2 alone and named in
 * its pack by reference (server migration 0187): FluidWallpapers' wallpapers
 * up to 100 MB. Such a pack says `schema: 2`, which every FluidEQ before this
 * refuses cleanly; in place of a part's `data` it carries
 * `{ part, mime, bytes, sha256 }`, and the signature covers those hashes.
 *
 * FluidEQ draws two of the parts a pack may name: its artwork and its
 * world's models. A Visualizer's overlays are FluidWallpapers' alone and
 * never drawn here (`normalizeScenePack` keeps none), so their parts are
 * never fetched. The pack is rebuilt as late as it can be — after its
 * signature verified, each part read from the copy kept on disk and held
 * again to its signed hash — and handed on as the `schema: 1` pack it stands
 * for, so nothing past this file knows parts exist.
 */

/** The version of the parts this build opens, as the server's `accepts.parts`. */
export const SCENE_PARTS_VERSION = 1;

/** A part is never larger than this (the artwork, the largest kind). */
export const MAX_SCENE_PART_BYTES = 32 * 1024 * 1024;

export interface IScenePartRef {
  /** The upload's id, the last segment of the part's name on the server. */
  id: string;
  mime: string;
  bytes: number;
  sha256: string;
}

/** The scene and version whose parts they are. */
export interface IScenePartsScene {
  authorId: string;
  sceneId: string;
  version: number;
}

/** Reads one part, held to its reference; undefined when it is not here. */
export type TScenePartReader = (ref: IScenePartRef) => Uint8Array | undefined;

/** Where the parts of one scene are read from (`main/plus/scenePartStore.ts`). */
export type TScenePartsOf = (scene: IScenePartsScene) => TScenePartReader;

/** The same for one creator's scenes, by id and version. */
export type TPackPartsOf = (
  sceneId: string,
  version: number,
) => TScenePartReader;

const PART_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA256 = /^[0-9a-f]{64}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A slot naming a part rather than carrying its bytes, as signed. */
const refOf = (value: unknown): IScenePartRef | undefined =>
  isRecord(value) &&
  value.data === undefined &&
  typeof value.part === 'string' &&
  PART_ID.test(value.part) &&
  typeof value.mime === 'string' &&
  typeof value.sha256 === 'string' &&
  SHA256.test(value.sha256) &&
  typeof value.bytes === 'number' &&
  Number.isSafeInteger(value.bytes) &&
  value.bytes > 0 &&
  value.bytes <= MAX_SCENE_PART_BYTES
    ? {
        id: value.part,
        mime: value.mime,
        bytes: value.bytes,
        sha256: value.sha256,
      }
    : undefined;

/** Whether a pack, as signed, names its parts by reference. */
export const hasSceneParts = (pack: unknown): pack is Record<string, unknown> =>
  isRecord(pack) && pack.schema === 2;

/**
 * The parts of a `schema: 2` pack that FluidEQ draws: its artwork and its
 * world's models, each once. Empty for any other pack; a reference that is
 * not well formed is left out, and the rebuild below then finds that slot
 * without bytes, as the reader would a bad picture.
 */
export const scenePartRefs = (pack: unknown): IScenePartRef[] => {
  if (!hasSceneParts(pack)) {
    return [];
  }
  const slots: unknown[] = [pack.artwork];
  if (isRecord(pack.world) && isRecord(pack.world.models)) {
    slots.push(...Object.values(pack.world.models));
  }
  const refs = new Map<string, IScenePartRef>();
  slots.forEach((slot) => {
    const ref = refOf(slot);
    if (ref) {
      refs.set(ref.id, ref);
    }
  });
  return [...refs.values()];
};

/** Bytes as base64, in chunks so a 32 MB picture does not overflow the stack. */
const base64Of = (bytes: Uint8Array): string => {
  let binary = '';
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(binary);
};

/**
 * The `schema: 1` pack a `schema: 2` one stands for: every part FluidEQ draws
 * put back as its `data`, its overlays left out (this reader keeps none).
 * Null when one of those parts is not here yet, so the scene is not offered
 * half drawn; the next download brings it.
 */
export const inlineSceneParts = (
  pack: Record<string, unknown>,
  partsOf: TPackPartsOf,
): Record<string, unknown> | null => {
  if (typeof pack.id !== 'string' || typeof pack.version !== 'number') {
    return null;
  }
  const readPart = partsOf(pack.id, pack.version);
  const inline = (
    slot: unknown,
  ): Record<string, unknown> | null | undefined => {
    const ref = refOf(slot);
    if (!ref || !isRecord(slot)) {
      return undefined;
    }
    const bytes = readPart(ref);
    if (!bytes) {
      return null;
    }
    const { part: _part, bytes: _bytes, sha256: _sha256, ...rest } = slot;
    return { ...rest, data: base64Of(bytes) };
  };
  const { overlays: _overlays, ...rest } = pack;
  const next: Record<string, unknown> = { ...rest, schema: 1 };
  const artwork = inline(pack.artwork);
  if (artwork === null) {
    return null;
  }
  if (artwork) {
    next.artwork = artwork;
  }
  if (isRecord(pack.world) && isRecord(pack.world.models)) {
    const models = Object.entries(pack.world.models).map(
      ([id, model]) => [id, model, inline(model)] as const,
    );
    if (models.some(([, , kept]) => kept === null)) {
      return null;
    }
    next.world = {
      ...pack.world,
      // A model is only its bytes to the world's reader.
      models: Object.fromEntries(
        models.map(([id, model, kept]) => [
          id,
          kept ? { data: kept.data } : model,
        ]),
      ),
    };
  }
  return next;
};
