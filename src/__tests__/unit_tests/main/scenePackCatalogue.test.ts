/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

import { createHash } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  LEGACY_FALLBACK_STYLE,
  normalizeCatalogueEntry,
} from '../../../common/scenePacks';
import {
  CATALOGUE_STALE_AFTER_MS,
  createScenePackCatalogue,
} from '../../../main/scenePackCatalogue';
import {
  CATALOG_ON_EVENT_MS,
  createSceneCatalog,
} from '../../../main/plus/sceneCatalog';
import { FLUIDEQ_CREATOR_ID } from '../../../common/plusGallery';
import { catalogDocument, catalogRow } from '../../utils/sceneCatalogFixtures';

const CONFIG = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: `sb_publishable_${'a'.repeat(40)}`,
  apiUrl: 'https://project.supabase.co/functions/v1',
};

const AURORA = {
  id: 'aurora',
  version: 1,
  names: { en: 'Aurora', es: 'Aurora boreal' },
  fallback_style: 'area',
  swatch: ['#0B1F2C', '#00e5cf'],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('a row of the public catalogue', () => {
  it('keeps the picker fields and normalises them', () => {
    expect(normalizeCatalogueEntry(AURORA)).toEqual({
      id: 'aurora',
      version: 1,
      names: { en: 'Aurora', es: 'Aurora boreal' },
      // Whatever the catalogue names is ignored: a scene is only ever drawn
      // as itself, and the row carries what older FluidEQ requires.
      fallbackStyle: LEGACY_FALLBACK_STYLE,
      swatch: ['#0b1f2c', '#00e5cf'],
    });
  });

  it('drops a row it cannot paint', () => {
    expect(normalizeCatalogueEntry({ ...AURORA, names: {} })).toBeNull();
    expect(normalizeCatalogueEntry({ ...AURORA, id: 'Not An Id' })).toBeNull();
    expect(normalizeCatalogueEntry('aurora')).toBeNull();
  });

  // A form a newer FluidEQ added: ignored like any other, never a reason to
  // take the row out of the picker.
  it('keeps a row naming a form this version has not got', () => {
    const row = normalizeCatalogueEntry({
      ...AURORA,
      fallback_style: 'hologram',
    });
    expect(row?.id).toBe('aurora');
    expect(row?.fallbackStyle).toBe(LEGACY_FALLBACK_STYLE);
  });
});

describe('the scene pack catalogue', () => {
  let directory: string;
  let fetchImpl: jest.Mock;
  let at: number;

  beforeEach(() => {
    at = Date.parse('2026-12-28T12:00:00Z');
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-catalogue-'));
    fetchImpl = jest.fn();
  });

  afterEach(() => {
    fs.rmSync(directory, { force: true, recursive: true });
  });

  const build = (
    gallery?: Parameters<typeof createScenePackCatalogue>[0]['gallery'],
  ) =>
    createScenePackCatalogue({
      userDataDir: directory,
      config: CONFIG,
      gallery,
      now: () => at,
      fetchImpl,
    });

  /** fluideq.com's listing, by the app's own reader, on a site the test speaks for. */
  const site = (scenes: unknown[]) => {
    const said = { scenes, isUp: true, asked: 0 };
    const gallery = createSceneCatalog({
      dir: path.join(directory, 'gallery'),
      now: () => at,
      fetchImpl: (async () => {
        said.asked += 1;
        if (!said.isUp) {
          throw new TypeError('offline');
        }
        const text = catalogDocument(said.scenes);
        return new Response(text, {
          headers: {
            etag: `"${createHash('sha256').update(text).digest('hex')}"`,
          },
        });
      }) as typeof fetch,
    });
    return { said, gallery };
  };
  const official = (id: string, extra: Record<string, unknown> = {}) =>
    catalogRow(id, {
      author_id: FLUIDEQ_CREATOR_ID,
      official: true,
      ...extra,
    });

  it('starts empty and asks the public listing anonymously', async () => {
    fetchImpl.mockResolvedValue(json([AURORA]));
    const catalogue = build();
    expect(catalogue.list()).toEqual([]);
    expect(await catalogue.refresh()).toBe(true);
    expect(catalogue.list().map((entry) => entry.id)).toEqual(['aurora']);

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://project.supabase.co/rest/v1/rpc/scene_catalogue?p_parts=true',
    );
    const headers = init.headers as Record<string, string>;
    expect(headers.apikey).toBe(CONFIG.supabaseAnonKey);
    // The publishable key alone: the picker exists before anyone signs in.
    expect(headers.Authorization).toBe(`Bearer ${CONFIG.supabaseAnonKey}`);
  });

  it('remembers the listing on disk for the next launch', async () => {
    fetchImpl.mockResolvedValue(json([AURORA]));
    await build().refresh();
    expect(
      build()
        .list()
        .map((entry) => entry.id),
    ).toEqual(['aurora']);
  });

  it('answers "unchanged" for the same listing and keeps it when the server fails', async () => {
    fetchImpl.mockResolvedValue(json([AURORA]));
    const catalogue = build();
    await catalogue.refresh();
    fetchImpl.mockResolvedValue(json([AURORA]));
    at += CATALOGUE_STALE_AFTER_MS;
    expect(await catalogue.refresh()).toBe(false);

    fetchImpl.mockResolvedValue(json({ error: 'down' }, 500));
    at += CATALOGUE_STALE_AFTER_MS;
    expect(await catalogue.refresh()).toBe(false);
    expect(catalogue.list()).toHaveLength(1);

    fetchImpl.mockRejectedValue(new Error('offline'));
    at += CATALOGUE_STALE_AFTER_MS;
    expect(await catalogue.refresh()).toBe(false);
    expect(catalogue.list()).toHaveLength(1);
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it('asks the server once in four hours, launches included, and then shows what changed', async () => {
    fetchImpl.mockResolvedValue(json([AURORA]));
    await build().refresh();
    for (let launch = 0; launch < 20; launch += 1) {
      at += 10 * 60_000;
      // eslint-disable-next-line no-await-in-loop -- one launch after another
      await build().refresh();
    }
    expect(fetchImpl).toHaveBeenCalledTimes(1);

    // The control: a scene that came out is there once the copy is old.
    fetchImpl.mockResolvedValue(json([AURORA, { ...AURORA, id: 'borealis' }]));
    at += CATALOGUE_STALE_AFTER_MS;
    const catalogue = build();
    expect(await catalogue.refresh()).toBe(true);
    expect(catalogue.list().map(({ id }) => id)).toEqual([
      'aurora',
      'borealis',
    ]);
  });

  it('reads FluidEQ’s own scenes from the gallery’s listing, and asks the server nothing', async () => {
    const { said, gallery } = site([
      official('zephyr', { swatch: ['#0B1F2C', '#00e5cf'] }),
      catalogRow('a-members-scene'),
      official('aurora', { names: AURORA.names, version: 4 }),
    ]);
    const catalogue = build(gallery);
    expect(await catalogue.refresh()).toBe(true);
    expect(catalogue.list()).toEqual([
      {
        id: 'aurora',
        version: 4,
        names: AURORA.names,
        fallbackStyle: LEGACY_FALLBACK_STYLE,
        swatch: ['#112233', '#445566'],
      },
      {
        id: 'zephyr',
        version: 2,
        names: { en: 'zephyr' },
        fallbackStyle: LEGACY_FALLBACK_STYLE,
        swatch: ['#0b1f2c', '#00e5cf'],
      },
    ]);
    // Opened again and again within the hour: not even the site is asked.
    await catalogue.refresh();
    await catalogue.refresh();
    expect(said.asked).toBe(1);

    // The control: a scene that came out is listed at the next hour's event.
    said.scenes = [...said.scenes, official('borealis')];
    at += CATALOG_ON_EVENT_MS;
    expect(await catalogue.refresh()).toBe(true);
    expect(catalogue.list().map(({ id }) => id)).toEqual([
      'aurora',
      'borealis',
      'zephyr',
    ]);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('asks the server while no listing of the gallery is held, and leaves it once one is', async () => {
    const { said, gallery } = site([official('zephyr')]);
    said.isUp = false;
    fetchImpl.mockResolvedValue(json([AURORA]));
    const catalogue = build(gallery);
    expect(await catalogue.refresh()).toBe(true);
    expect(catalogue.list().map(({ id }) => id)).toEqual(['aurora']);
    said.isUp = true;
    expect(await catalogue.refresh()).toBe(true);
    expect(catalogue.list().map(({ id }) => id)).toEqual(['zephyr']);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('drops malformed rows and duplicate ids rather than guessing', async () => {
    fetchImpl.mockResolvedValue(
      json([AURORA, { ...AURORA, version: 2 }, { id: 'broken' }, 'nope']),
    );
    const catalogue = build();
    await catalogue.refresh();
    expect(catalogue.list()).toHaveLength(1);
    expect(catalogue.list()[0].version).toBe(1);
  });
});
