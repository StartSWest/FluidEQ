/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The gallery's catalog on this computer (`plus/sceneCatalog.ts`): fetched
 * once, kept on disk, revalidated with its ETag only when the last answer is
 * older than the event allows, and never replaced by an answer that is not a
 * catalog.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  CATALOG_ON_EVENT_MS,
  CATALOG_ON_GALLERY_MS,
  createSceneCatalog,
  readCatalog,
} from '../../../main/plus/sceneCatalog';
import {
  CATALOG_AUTHOR,
  catalogDocument,
  catalogRow,
} from '../../utils/sceneCatalogFixtures';

const AUTHOR = CATALOG_AUTHOR;
const UPLOAD = '1b2c3d4e-5f60-4a1b-8c2d-3e4f5a6b7c8d';
const ETAG_A = 'a'.repeat(64);
const ETAG_B = 'b'.repeat(64);
const document = (scenes: unknown[]) => catalogDocument(scenes);

/** The site, answering in turn; every request it got is kept. */
const site = (...answers: Array<() => Response>) => {
  const requests: Array<{ ifNoneMatch: string | null }> = [];
  const fetchImpl = jest.fn(async (_url: unknown, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    requests.push({ ifNoneMatch: headers.get('if-none-match') });
    const answer = answers.shift();
    if (!answer) {
      throw new Error('no more answers');
    }
    return answer();
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, requests };
};

const ok = (body: string, etag: string) => () =>
  new Response(body, { status: 200, headers: { etag: `"${etag}"` } });
const notModified = () => new Response(null, { status: 304 });

let base: string;
let dir: string;
let clock = 1_000_000;
const now = () => clock;

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-catalog-'));
  // Not made yet, as on a computer that has never kept a catalog.
  dir = path.join(base, 'gallery');
  clock = 1_000_000;
});

afterEach(() => {
  fs.rmSync(base, { recursive: true, force: true });
});

describe('the scene catalog', () => {
  it('downloads once, keeps it on disk, and the next launch revalidates with its ETag', async () => {
    const first = site(ok(document([catalogRow('aurora')]), ETAG_A));
    const catalog = createSceneCatalog({
      dir,
      fetchImpl: first.fetchImpl,
      now,
    });
    expect(catalog.scenes()).toBeUndefined();
    await expect(catalog.revalidate(CATALOG_ON_GALLERY_MS)).resolves.toBe(true);
    expect(catalog.scenes()?.map((scene) => scene.sceneId)).toEqual(['aurora']);
    expect(first.requests[0].ifNoneMatch).toBeNull();

    // A new launch: the copy on disk is there before any network.
    const second = site(notModified);
    const relaunched = createSceneCatalog({
      dir,
      fetchImpl: second.fetchImpl,
      now,
    });
    expect(relaunched.find(AUTHOR, 'aurora')?.version).toBe(2);
    await expect(relaunched.revalidate(CATALOG_ON_EVENT_MS)).resolves.toBe(
      false,
    );
    expect(second.requests).toEqual([{ ifNoneMatch: `"${ETAG_A}"` }]);
    expect(relaunched.find(AUTHOR, 'aurora')?.version).toBe(2);
  });

  it('asks again only once the last answer is older than the event allows', async () => {
    const answers = site(
      ok(document([catalogRow('aurora')]), ETAG_A),
      notModified,
      ok(document([catalogRow('aurora'), catalogRow('lantern')]), ETAG_B),
    );
    const catalog = createSceneCatalog({
      dir,
      fetchImpl: answers.fetchImpl,
      now,
    });
    const heard = jest.fn();
    catalog.subscribe(heard);
    await catalog.revalidate(CATALOG_ON_GALLERY_MS);
    clock += CATALOG_ON_GALLERY_MS - 1;
    await expect(catalog.revalidate(CATALOG_ON_GALLERY_MS)).resolves.toBe(
      false,
    );
    expect(answers.requests).toHaveLength(1);
    // The control: a minute later the gallery asks; an hour's event would not.
    clock += 1;
    await expect(catalog.revalidate(CATALOG_ON_EVENT_MS)).resolves.toBe(false);
    expect(answers.requests).toHaveLength(1);
    await catalog.revalidate(CATALOG_ON_GALLERY_MS);
    expect(answers.requests).toHaveLength(2);
    clock += CATALOG_ON_EVENT_MS;
    await expect(catalog.revalidate(CATALOG_ON_EVENT_MS)).resolves.toBe(true);
    expect(catalog.scenes()).toHaveLength(2);
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it('two events at once ask once', async () => {
    const answers = site(ok(document([catalogRow('aurora')]), ETAG_A));
    const catalog = createSceneCatalog({
      dir,
      fetchImpl: answers.fetchImpl,
      now,
    });
    await Promise.all([catalog.revalidate(0), catalog.revalidate(0)]);
    expect(answers.requests).toHaveLength(1);
  });

  it('keeps the copy it has through a site that is not built, not deployed or not reachable', async () => {
    const answers = site(
      ok(document([catalogRow('aurora')]), ETAG_A),
      () => new Response(null, { status: 503 }),
      () =>
        new Response('not json', {
          status: 200,
          headers: { etag: `"${ETAG_B}"` },
        }),
      ok(JSON.stringify({ format: 2, version: 1, scenes: [] }), ETAG_B),
    );
    const catalog = createSceneCatalog({
      dir,
      fetchImpl: answers.fetchImpl,
      now,
    });
    await catalog.revalidate(0);
    for (let i = 0; i < 3; i += 1) {
      clock += CATALOG_ON_EVENT_MS;
      // eslint-disable-next-line no-await-in-loop -- one answer after another, in order
      await expect(catalog.revalidate(0)).resolves.toBe(false);
    }
    expect(catalog.scenes()?.map((scene) => scene.sceneId)).toEqual(['aurora']);
    // Offline: the same.
    const offline = createSceneCatalog({
      dir,
      fetchImpl: jest.fn(async () => {
        throw new TypeError('fetch failed');
      }) as unknown as typeof fetch,
      now,
    });
    await expect(offline.revalidate(0)).resolves.toBe(false);
    expect(offline.find(AUTHOR, 'aurora')).toBeDefined();
  });

  it('reads every row through the gallery parser, drops what does not parse and carries only an upload id as the clip', () => {
    const scenes = readCatalog({
      format: 1,
      version: 3,
      scenes: [
        catalogRow('aurora', { clip: UPLOAD, liked: true }),
        catalogRow('lantern', { clip: '../../etc' }),
        catalogRow('aurora'),
        { ...catalogRow('broken'), names: { fr: 'sans anglais' } },
      ],
    });
    expect(scenes?.map((scene) => scene.sceneId)).toEqual([
      'aurora',
      'lantern',
    ]);
    expect(scenes?.[0].clip).toBe(UPLOAD);
    expect(scenes?.[0].liked).toBe(false);
    expect(scenes?.[1].clip).toBeUndefined();
    expect(
      readCatalog({ format: 1, version: 'x', scenes: [] }),
    ).toBeUndefined();
    expect(readCatalog({ format: 1, version: 1, scenes: [] })).toEqual([]);
  });
});
