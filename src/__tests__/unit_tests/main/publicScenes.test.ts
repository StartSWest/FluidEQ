/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The gallery's public posters and clips for the Scenes page before signing
 * in (`plus/publicScenes.ts`, Ivan 2026-12-01: "public scene pictures and
 * clips for people not signed in"): read from the catalog this computer keeps,
 * fetched only from the URL the catalog names under the public prefix, held
 * to being a picture and a clip, and kept so a poster seen once is never
 * fetched again. Each refusal stands beside the same scene answered.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  isPublicSceneMediaUrl,
  PUBLIC_SCENE_MEDIA_PREFIX,
} from '../../../common/publicScenes';
import { createPictureDiskCache } from '../../../main/plus/pictureDiskCache';
import { createPublicScenes } from '../../../main/plus/publicScenes';
import {
  createSceneCatalog,
  readCatalog,
} from '../../../main/plus/sceneCatalog';
import {
  CATALOG_AUTHOR,
  catalogDocument,
  catalogRow,
} from '../../utils/sceneCatalogFixtures';
import { webpBytes } from '../../utils/memberSceneFixtures';

const CLIP = new Uint8Array(
  fs.readFileSync(path.join(__dirname, '../../utils/preview-854x480.webm')),
);
const POSTER = webpBytes(900, 640, 360);
const posterUrl = (scene: string) =>
  `${PUBLIC_SCENE_MEDIA_PREFIX}${CATALOG_AUTHOR}/${scene}/2/poster-aaaaaaaaaaaa.webp`;
const clipUrl = (scene: string) =>
  `${PUBLIC_SCENE_MEDIA_PREFIX}${CATALOG_AUTHOR}/${scene}/2/clip-bbbbbbbbbbbb.webm`;
const ETAG = 'a'.repeat(64);

let dir: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-public-'));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

/** The site and the public bucket, answering by URL; every URL asked is kept. */
const network = (files: Record<string, Uint8Array | string>) => {
  const asked: string[] = [];
  const fetchImpl = jest.fn(async (input: unknown) => {
    const url = String(input);
    asked.push(url);
    const body = files[url];
    if (body === undefined) {
      return new Response(null, { status: 404 });
    }
    return new Response(
      typeof body === 'string' ? body : new Blob([new Uint8Array(body)]),
      {
        status: 200,
        headers: typeof body === 'string' ? { etag: `"${ETAG}"` } : {},
      },
    );
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, asked };
};

const CATALOG_URL = 'https://fluideq.example/catalog';

const setUp = (rows: unknown[], extra: Record<string, Uint8Array> = {}) => {
  const net = network({ [CATALOG_URL]: catalogDocument(rows), ...extra });
  const catalog = createSceneCatalog({
    dir,
    url: CATALOG_URL,
    fetchImpl: net.fetchImpl,
  });
  const scenes = createPublicScenes({
    catalog,
    posters: createPictureDiskCache({
      dir: path.join(dir, 'posters'),
      maxBytes: 1024 * 1024,
    }),
    fetchImpl: net.fetchImpl,
  });
  return { net, catalog, scenes };
};

describe('public scene URLs', () => {
  it('takes only the public prefix, whole, with nothing hidden in it', () => {
    expect(isPublicSceneMediaUrl(posterUrl('aurora'))).toBe(true);
    [
      'https://scenes.fluidwallpapers.com/media/abc.webp',
      'http://scenes.fluidwallpapers.com/scenes/v1/a.webp',
      'https://evil.example/scenes/v1/a.webp',
      `${PUBLIC_SCENE_MEDIA_PREFIX}a.webp?x=1`,
      `${PUBLIC_SCENE_MEDIA_PREFIX}../packs/comet/3.json`,
      'https://user@scenes.fluidwallpapers.com/scenes/v1/a.webp',
      42,
      undefined,
    ].forEach((url) => expect(isPublicSceneMediaUrl(url)).toBe(false));
  });

  it('the catalog keeps a row’s public URLs, and drops any off the prefix', () => {
    const [good, bad] = readCatalog(
      JSON.parse(
        catalogDocument([
          catalogRow('aurora', {
            poster_url: posterUrl('aurora'),
            clip_url: clipUrl('aurora'),
          }),
          catalogRow('harbour', {
            poster_url: 'https://evil.example/x.webp',
            clip_url: null,
          }),
        ]),
      ),
    ) ?? [undefined, undefined];
    expect(good?.posterUrl).toBe(posterUrl('aurora'));
    expect(good?.clipUrl).toBe(clipUrl('aurora'));
    expect(bad?.sceneId).toBe('harbour');
    expect(bad?.posterUrl).toBeUndefined();
    expect(bad?.clipUrl).toBeUndefined();
  });
});

describe('the Scenes page before signing in', () => {
  it('lists the scenes that have a poster, FluidEQ’s kind first, most liked first', async () => {
    const { scenes } = setUp([
      catalogRow('wall', { poster_url: posterUrl('wall'), kind: 'wallpaper' }),
      catalogRow('bare'),
      catalogRow('aurora', {
        poster_url: posterUrl('aurora'),
        clip_url: clipUrl('aurora'),
      }),
      catalogRow('lake', { poster_url: posterUrl('lake') }),
    ]);
    const listed = await scenes.list(6);
    expect(listed.map((scene) => scene.sceneId)).toEqual([
      'aurora',
      'lake',
      'wall',
    ]);
    expect(listed[0]).toEqual({
      authorId: CATALOG_AUTHOR,
      sceneId: 'aurora',
      version: 2,
      names: { en: 'aurora' },
      hasClip: true,
    });
    expect(listed[1].hasClip).toBe(false);
    expect(await scenes.list(1)).toHaveLength(1);
  });

  it('fetches a poster once, from the URL the catalog names, and reads it from disk after', async () => {
    const { net, scenes } = setUp(
      [catalogRow('aurora', { poster_url: posterUrl('aurora') })],
      { [posterUrl('aurora')]: POSTER },
    );
    await scenes.list(6);
    const first = await scenes.poster(CATALOG_AUTHOR, 'aurora');
    expect(first).toBe(
      `data:image/webp;base64,${Buffer.from(POSTER).toString('base64')}`,
    );
    const again = setUp(
      [catalogRow('aurora', { poster_url: posterUrl('aurora') })],
      {},
    );
    await again.scenes.list(6);
    await expect(again.scenes.poster(CATALOG_AUTHOR, 'aurora')).resolves.toBe(
      first,
    );
    expect(net.asked.filter((url) => url === posterUrl('aurora'))).toHaveLength(
      1,
    );
    expect(again.net.asked).not.toContain(posterUrl('aurora'));
  });

  it('answers nothing for bytes that are not a picture, or a scene the catalog does not name', async () => {
    const { net, scenes } = setUp(
      [catalogRow('aurora', { poster_url: posterUrl('aurora') })],
      { [posterUrl('aurora')]: new TextEncoder().encode('{"not":"webp"}') },
    );
    await scenes.list(6);
    await expect(
      scenes.poster(CATALOG_AUTHOR, 'aurora'),
    ).resolves.toBeUndefined();
    await expect(
      scenes.poster(CATALOG_AUTHOR, 'nowhere'),
    ).resolves.toBeUndefined();
    expect(net.asked.some((url) => url.includes('nowhere'))).toBe(false);
  });

  it('plays a clip that is a clip, and refuses one that is not', async () => {
    const { scenes } = setUp(
      [
        catalogRow('aurora', { clip_url: clipUrl('aurora') }),
        catalogRow('lake', { clip_url: clipUrl('lake') }),
      ],
      {
        [clipUrl('aurora')]: CLIP,
        [clipUrl('lake')]: POSTER,
      },
    );
    await scenes.list(6);
    const clip = await scenes.clip(CATALOG_AUTHOR, 'aurora');
    expect(clip?.mimeType).toBe('video/webm');
    expect(clip?.bytes.byteLength).toBe(CLIP.byteLength);
    await expect(scenes.clip(CATALOG_AUTHOR, 'lake')).resolves.toBeUndefined();
  });

  it('offline before any catalog: no scenes, nothing thrown', async () => {
    const fetchImpl = jest.fn(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    const catalog = createSceneCatalog({ dir, url: CATALOG_URL, fetchImpl });
    const scenes = createPublicScenes({ catalog, fetchImpl });
    await expect(scenes.list(6)).resolves.toEqual([]);
  });
});
