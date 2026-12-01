/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The gallery from the catalog and installed scenes kept up to date from it
 * (`plus/galleryCatalogList.ts`, `plus/sceneMarks.ts`): a list is answered on
 * this computer only when everything it shows is known, and a newer version
 * is fetched when a scene is played, never because it was listed.
 */

import {
  FLUIDEQ_CREATOR_ID,
  parseGalleryRow,
  type IGalleryScene,
} from '../../../common/plusGallery';
import { premiumLookId } from '../../../common/scenePacks';
import {
  createCatalogLister,
  createCatalogUpdates,
} from '../../../main/plus/galleryCatalogList';
import type { IAuthorised } from '../../../main/plus/galleryApi';
import type {
  ICatalogScene,
  ISceneCatalog,
} from '../../../main/plus/sceneCatalog';
import {
  createSceneMarks,
  readSceneMarks,
} from '../../../main/plus/sceneMarks';
import { CATALOG_AUTHOR, catalogRow } from '../../utils/sceneCatalogFixtures';

const ME = '5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a8b';

const row = (sceneId: string, extra: Record<string, unknown> = {}) => {
  const scene = parseGalleryRow(catalogRow(sceneId, extra));
  if (!scene) {
    throw new Error('fixture');
  }
  return scene as ICatalogScene;
};

/** A catalog held in memory, counting revalidations. */
const memoryCatalog = (scenes: ICatalogScene[] | undefined) => {
  let held = scenes;
  const revalidate = jest.fn(async () => false);
  const catalog: ISceneCatalog = {
    scenes: () => held,
    find: (authorId, sceneId) =>
      held?.find(
        (entry) => entry.authorId === authorId && entry.sceneId === sceneId,
      ),
    revalidate,
    subscribe: () => () => undefined,
  };
  return {
    catalog,
    revalidate,
    hold: (next: ICatalogScene[]) => {
      held = next;
    },
  };
};

/** The server's `my_scene_marks`, counting asks. */
const marksServer = (body: unknown, status = 200) => {
  const fetchImpl = jest.fn(
    async () => new Response(JSON.stringify(body), { status }),
  );
  const auth: IAuthorised = {
    config: {
      supabaseUrl: 'https://project.supabase.co',
      supabaseAnonKey: 'anon',
    } as IAuthorised['config'],
    accessToken: 'token',
    fetchImpl: fetchImpl as unknown as typeof fetch,
  };
  return { auth, fetchImpl };
};

const access = { accountId: () => ME };

describe('lists from the catalog', () => {
  it("answers with the asker's likes and adds, asking for them once", async () => {
    const { catalog } = memoryCatalog([row('aurora'), row('lantern')]);
    const server = marksServer({
      liked: [[CATALOG_AUTHOR, 'aurora']],
      added: [[CATALOG_AUTHOR, 'lantern']],
    });
    const marks = createSceneMarks();
    const list = createCatalogLister({
      catalog,
      marks,
      access,
      ownedOutright: () => undefined,
    });
    const page = await list({ sort: 'liked' }, server.auth);
    expect(page?.typed).toBe(true);
    expect(
      page?.scenes.find((entry) => entry.sceneId === 'aurora')?.liked,
    ).toBe(true);
    expect(
      page?.scenes.find((entry) => entry.sceneId === 'lantern')?.added,
    ).toBe(true);
    // The catalog's own field stays in main.
    expect(page?.scenes.every((entry) => !('clip' in entry))).toBe(true);
    // A like made here is kept without asking again.
    marks.note(ME, 'liked', CATALOG_AUTHOR, 'lantern', true);
    const again = await list(
      { sort: 'liked', category: 'nature' },
      server.auth,
    );
    expect(
      again?.scenes.find((entry) => entry.sceneId === 'lantern')?.liked,
    ).toBe(true);
    expect(server.fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('leaves the list to the server while anything it shows is unknown', async () => {
    const marks = createSceneMarks();
    // No catalog at all.
    const none = memoryCatalog(undefined);
    const server = marksServer({ liked: [], added: [] });
    expect(
      await createCatalogLister({
        catalog: none.catalog,
        marks,
        access,
        ownedOutright: () => undefined,
      })({ sort: 'liked' }, server.auth),
    ).toBeUndefined();
    expect(none.revalidate).toHaveBeenCalled();
    // A server before 0136: no marks, asked once and never again.
    const old = marksServer({ message: 'not found' }, 404);
    const { catalog } = memoryCatalog([row('aurora')]);
    const oldMarks = createSceneMarks();
    const list = createCatalogLister({
      catalog,
      marks: oldMarks,
      access,
      ownedOutright: () => undefined,
    });
    expect(await list({ sort: 'liked' }, old.auth)).toBeUndefined();
    expect(await list({ sort: 'liked' }, old.auth)).toBeUndefined();
    expect(old.fetchImpl).toHaveBeenCalledTimes(1);
    // "Not mine yet" before the store has said what is owned.
    const known = createCatalogLister({
      catalog,
      marks,
      access,
      ownedOutright: () => undefined,
    });
    expect(
      await known({ sort: 'liked', notMine: true }, server.auth),
    ).toBeUndefined();
    // The control: the same list once ownership is known.
    const owning = createCatalogLister({
      catalog,
      marks,
      access,
      ownedOutright: () => (scene: IGalleryScene) => scene.sceneId === 'aurora',
    });
    expect(
      (await owning({ sort: 'liked', notMine: true }, server.auth))?.scenes,
    ).toEqual([]);
  });

  it('revalidates on the first page and never on later ones', async () => {
    const held = memoryCatalog([row('aurora')]);
    const server = marksServer({ liked: [], added: [] });
    const list = createCatalogLister({
      catalog: held.catalog,
      marks: createSceneMarks(),
      access,
      ownedOutright: () => undefined,
    });
    await list({ sort: 'liked', offset: 60 }, server.auth);
    expect(held.revalidate).not.toHaveBeenCalled();
    await list({ sort: 'liked' }, server.auth);
    expect(held.revalidate).toHaveBeenCalledTimes(1);
  });

  it('refuses marks that are not pairs of a maker and a scene', () => {
    expect(
      readSceneMarks({ liked: [['nope', 'aurora']], added: [] }),
    ).toBeUndefined();
    expect(readSceneMarks({ liked: [], added: [] })).toEqual({
      liked: new Set(),
      added: new Set(),
    });
  });
});

describe('installed scenes updated from the catalog', () => {
  it('fetches a played scene through the sync, and nothing for a scene the catalog does not list', async () => {
    const { catalog } = memoryCatalog([
      row('aurora', { version: 5 }),
      row('comet', {
        author_id: FLUIDEQ_CREATOR_ID,
        official: true,
        version: 9,
      }),
    ]);
    const sync = jest.fn(async () => undefined);
    const updates = createCatalogUpdates({ catalog, access, sync });
    await updates.updateOnPlay(`member:${CATALOG_AUTHOR}:aurora`);
    await updates.updateOnPlay(premiumLookId('comet'));
    await updates.updateOnPlay(`member:${CATALOG_AUTHOR}:gone`);
    expect(sync).toHaveBeenCalledTimes(2);
    const synced = sync.mock.calls.map((call) => {
      const [scenes] = call as unknown as [IGalleryScene[]];
      return `${scenes[0].sceneId}@${scenes[0].version}`;
    });
    expect(synced).toEqual(['aurora@5', 'comet@9']);
  });

  it("a come-back brings in the maker's own scenes alone, never everything owned", async () => {
    const held = memoryCatalog([row('aurora'), row('mine', { author_id: ME })]);
    const sync = jest.fn(async () => undefined);
    await createCatalogUpdates({
      catalog: held.catalog,
      access,
      sync,
    }).refresh();
    expect(held.revalidate).toHaveBeenCalled();
    const [scenes] = sync.mock.calls[0] as unknown as [IGalleryScene[]];
    expect(scenes.map((entry) => entry.sceneId)).toEqual(['mine']);
  });
});
