/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import type { ILookDevice, TLookDrawings } from '../../common/lookDevice';
import type { ILookPack } from '../../common/lookPack';
import {
  MAX_LOOK_PAGE_BYTES,
  lookPageFile,
  type ILookPageFile,
} from '../../common/lookPages';
import { createBoundedDiskCache, type IDiskCache } from './boundedDiskCache';
import type { IGalleryAuth } from './galleryAccess';
import type { TSceneMediaItem, TSceneMediaOutcome } from './sceneMediaApi';

/**
 * THE PAGES A THEME DRAWS WHOLE, brought to this computer and kept. A page is
 * code, so nothing is handed to the window that is not, byte for byte, what
 * the theme's signed pack names: the hash is checked as it arrives and again
 * each time it is read from disk.
 *
 * What stands on every page of the app (the left column, the wave, the EQ's
 * sliders, the graph's line) comes with the theme, before the window is told
 * the theme has pages at all; the rest follow together behind it. So no page
 * is seen in FluidEQ's own look and then in the theme's, and a theme is two
 * asks of the server (`sceneMediaApi.ts` sends what is asked at once as one).
 * One put on by hand waits for all of them (`whole`, Ivan, 2026-12-25).
 *
 * A REFUSAL IS THE SWITCH: the server keeps every theme's pages back with one
 * (look_pages_live), and the window is then told there are none, so every page
 * is FluidEQ's own without an update of the app.
 */

/** The 67 themes together are 500 MB (2026-12-24); the ones worn longest ago go first. */
const KEPT_BYTES = 512 * 1024 * 1024;
/** Seen on every page of the app, so they come before the theme is put on. */
const WITH_THE_THEME = [
  'front-column',
  'front-wave',
  'main-eq',
  'graph-eq',
] as const;
const FRAME = 'frame';

export const createLookPageDisk = (dir: string): IDiskCache =>
  createBoundedDiskCache({
    dir,
    maxBytes: KEPT_BYTES,
    extension: '.page',
    accepts: (bytes) => bytes.length > 0 && bytes.length <= MAX_LOOK_PAGE_BYTES,
  });

export interface ILookPageStore {
  /**
   * The pages this look draws and may draw now; none where the server keeps
   * them back. `onAway` once, when one has to be fetched for it.
   */
  list(packId: string, onAway?: () => void): Promise<string[]>;
  /**
   * All of them brought to this computer, the frame with them, so that the
   * look goes on whole. `onStep` with those that are here from the start, and
   * as each of the others comes.
   */
  whole(
    packId: string,
    onStep: (done: number, all: number) => void,
  ): Promise<TLookDrawings>;
  /** One of them, or null where it cannot be had: the page is FluidEQ's own. */
  read(packId: string, page: string): Promise<ILookDevice | null>;
}

export interface ILookPageStoreDeps {
  /** The look as its signed file says it, if this account may wear it. */
  packOf: (packId: string) => Promise<ILookPack | undefined>;
  auth: () => Promise<IGalleryAuth | undefined>;
  media: (
    auth: IGalleryAuth,
    item: TSceneMediaItem,
    maxBytes: number,
  ) => Promise<TSceneMediaOutcome>;
  disk: IDiskCache;
  /** A page's file opened (`lookPageFile.ts`); undefined for one that is not whole. */
  open: (bytes: Uint8Array) => ILookDevice | undefined;
  logger?: { warn(message: string): void };
}

type TGot = Uint8Array | 'refused' | 'missing';

const isWhole = (bytes: Uint8Array, file: ILookPageFile): boolean =>
  bytes.length === file.bytes &&
  createHash('sha256').update(bytes).digest('hex') === file.sha256;

export const createLookPageStore = ({
  packOf,
  auth,
  media,
  disk,
  open,
  logger,
}: ILookPageStoreDeps): ILookPageStore => {
  /** By hash: a page asked for while it is on its way is not asked for twice. */
  const coming = new Map<string, Promise<TGot>>();

  const bring = async (
    packId: string,
    name: string,
    file: ILookPageFile,
    onAway?: () => void,
  ): Promise<TGot> => {
    const kept = await disk.read(file.sha256);
    if (kept && isWhole(kept, file)) {
      return kept;
    }
    onAway?.();
    const account = await auth();
    if (!account) {
      return 'missing';
    }
    const outcome = await media(
      account,
      { lookPage: `${packId}/${name}` },
      MAX_LOOK_PAGE_BYTES,
    );
    if (outcome.kind === 'refused') {
      return 'refused';
    }
    // The server's own hash was checked on the way; this is the pack's.
    if (outcome.kind !== 'bytes' || !isWhole(outcome.bytes, file)) {
      logger?.warn(
        `The page ${name} of ${packId} did not come: ${outcome.kind === 'bytes' ? 'not the file its pack names' : outcome.kind}`,
      );
      return 'missing';
    }
    await disk.write(file.sha256, outcome.bytes).catch(() => {
      // Not kept (a full disk): drawn now, and fetched again next time.
    });
    return outcome.bytes;
  };

  const get = (
    packId: string,
    name: string,
    file: ILookPageFile,
    onAway?: () => void,
  ): Promise<TGot> => {
    const asked = coming.get(file.sha256);
    if (asked) {
      return asked;
    }
    const got = bring(packId, name, file, onAway)
      .catch((): TGot => 'missing')
      .finally(() => {
        coming.delete(file.sha256);
      });
    coming.set(file.sha256, got);
    return got;
  };

  return {
    list: async (packId, onAway) => {
      const named = (await packOf(packId))?.devices;
      if (!named) {
        return [];
      }
      const all = Object.entries(named.pages);
      const isFirst = (name: string) =>
        WITH_THE_THEME.some((page) => page === name);
      const first = all.filter(([name]) => isFirst(name));
      let isSaid = false;
      const away = () => {
        if (!isSaid) {
          isSaid = true;
          onAway?.();
        }
      };
      const got = await Promise.all([
        ...first.map(async ([name, file]) => ({
          name,
          got: await get(packId, name, file, away),
        })),
        ...(named.frame
          ? [
              get(packId, FRAME, named.frame, away).then((frame) => ({
                name: FRAME,
                got: frame,
              })),
            ]
          : []),
      ]);
      // Refused, or a server that hands out no pages yet: there are none, and
      // the others are not asked for only to be told the same.
      if (
        got.some((one) => one.got === 'refused') ||
        (got.length > 0 && got.every((one) => one.got === 'missing'))
      ) {
        return [];
      }
      const lost = new Set(
        got.filter((one) => one.got === 'missing').map(({ name }) => name),
      );
      const rest = all.filter(([name]) => !isFirst(name));
      // Behind the theme, never waited for: `get` itself never rejects.
      rest.forEach(([name, file]) => {
        get(packId, name, file);
      });
      return all.map(([name]) => name).filter((name) => !lost.has(name));
    },
    whole: async (packId, onStep) => {
      const named = (await packOf(packId))?.devices;
      if (!named) {
        return 'whole';
      }
      const files = [
        ...Object.entries(named.pages),
        ...(named.frame ? [[FRAME, named.frame] as const] : []),
      ];
      const kept = await Promise.all(
        files.map(async ([, file]) => {
          const bytes = await disk.read(file.sha256);
          return bytes !== undefined && isWhole(bytes, file);
        }),
      );
      let done = kept.filter(Boolean).length;
      onStep(done, files.length);
      // All together, which the server is asked as one (`sceneMediaApi.ts`).
      const got = await Promise.all(
        files
          .filter((_file, at) => !kept[at])
          .map(async ([name, file]) => {
            const one = await get(packId, name, file);
            if (one instanceof Uint8Array) {
              done += 1;
              onStep(done, files.length);
            }
            return one;
          }),
      );
      if (got.includes('refused')) {
        return 'none';
      }
      return got.includes('missing') ? 'part' : 'whole';
    },
    read: async (packId, page) => {
      const named = (await packOf(packId))?.devices;
      const file = named && lookPageFile(named, page);
      if (!named || !file) {
        return null;
      }
      const [bytes, frame] = await Promise.all([
        get(packId, page, file),
        named.frame ? get(packId, FRAME, named.frame) : undefined,
      ]);
      const device = bytes instanceof Uint8Array ? open(bytes) : undefined;
      if (!device) {
        return null;
      }
      const around = frame instanceof Uint8Array ? open(frame) : undefined;
      return {
        code: device.code,
        pictures: device.pictures,
        ...(around?.frame === undefined
          ? {}
          : { frame: around.frame, framePictures: around.framePictures }),
      };
    },
  };
};
