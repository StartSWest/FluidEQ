/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * `gallery_scenes` answered on this computer (`plus/sceneCatalogQuery.ts`):
 * each filter, search and order beside the plain list it narrows or reorders
 * as its control, and pages that say exactly whether more follow.
 */

import {
  FLUIDEQ_CREATOR_ID,
  GALLERY_PAGE_SIZE,
  parseGalleryRow,
  type IGalleryQuery,
  type IGalleryScene,
} from '../../../common/plusGallery';
import {
  countCatalogCategories,
  queryCatalog,
  type ICatalogAsker,
  searchMatches,
} from '../../../main/plus/sceneCatalogQuery';
import { catalogRow } from '../../utils/sceneCatalogFixtures';

const NOW = Date.parse('2026-11-30T12:00:00Z');
const daysAgo = (days: number) =>
  new Date(NOW - days * 86_400_000).toISOString();
const OTHER = '3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f';
const HELPER = '4d5e6f7a-8b9c-4d0e-8f1a-2b3c4d5e6f7a';

const scene = (sceneId: string, extra: Record<string, unknown> = {}) => {
  const parsed = parseGalleryRow(catalogRow(sceneId, extra));
  if (!parsed) {
    throw new Error(`fixture ${sceneId} does not parse`);
  }
  return parsed;
};

const nobody: ICatalogAsker = {
  ownsOutright: () => false,
  liked: () => false,
  added: () => false,
};

const ids = (scenes: IGalleryScene[]) => scenes.map((entry) => entry.sceneId);

const ask = (
  scenes: IGalleryScene[],
  query: Partial<IGalleryQuery>,
  asker = nobody,
) => queryCatalog(scenes, { sort: 'liked', ...query }, asker, NOW);

const WORLD = [
  scene('aurora', {
    likes: 9,
    likes_week: 1,
    adds: 1,
    updated_at: daysAgo(3),
    first_published_at: daysAgo(30),
    version: 2,
    first_version: 1,
  }),
  scene('lantern', {
    likes: 4,
    likes_week: 4,
    adds: 7,
    updated_at: daysAgo(1),
    first_published_at: daysAgo(1),
    version: 1,
    first_version: 1,
    category: 'space',
  }),
  scene('harbour', {
    author_id: OTHER,
    author_name: 'Bahía Ñandú',
    author_handle: 'bahia',
    likes: 4,
    likes_week: 0,
    adds: 0,
    updated_at: daysAgo(20),
    first_published_at: daysAgo(40),
    category: 'water',
    category2: 'nature',
  }),
  scene('pink-sky', {
    author_id: FLUIDEQ_CREATOR_ID,
    official: true,
    likes: 1,
    adds: 0,
    kind: 'wallpaper',
    // Written against what FluidEQ draws (premium 0169): listed here.
    contract: 9,
    updated_at: daysAgo(2),
    first_published_at: null,
  }),
  scene('helper-made', {
    author_id: HELPER,
    fluideq_helper: true,
    likes: 0,
    adds: 0,
    updated_at: daysAgo(10),
    first_published_at: daysAgo(10),
  }),
];

describe('the gallery answered from the catalog', () => {
  it('orders most liked first, ties by newest, then by id', () => {
    expect(ids(ask(WORLD, {}).scenes)).toEqual([
      'aurora',
      'lantern',
      'harbour',
      'pink-sky',
      'helper-made',
    ]);
  });

  it('orders each sort by its own key, missing last', () => {
    expect(ids(ask(WORLD, { sort: 'new' }).scenes)).toEqual([
      'lantern',
      'pink-sky',
      'aurora',
      'helper-made',
      'harbour',
    ]);
    expect(ids(ask(WORLD, { sort: 'week' }).scenes)[0]).toBe('lantern');
    expect(ids(ask(WORLD, { sort: 'added' }).scenes).slice(0, 2)).toEqual([
      'lantern',
      'aurora',
    ]);
  });

  it('this week: new is first out in seven days; updated is an older scene past its first version', () => {
    expect(ids(ask(WORLD, { sort: 'week-new' }).scenes)).toEqual(['lantern']);
    expect(ids(ask(WORLD, { sort: 'week-updated' }).scenes)).toEqual([
      'aurora',
    ]);
  });

  it('a category finds a scene under either of its two', () => {
    expect(ids(ask(WORLD, { category: 'nature' }).scenes)).toEqual([
      'aurora',
      'harbour',
      'pink-sky',
      'helper-made',
    ]);
    expect(ids(ask(WORLD, { category: 'water' }).scenes)).toEqual(['harbour']);
  });

  it('a type keeps wallpapers apart from scenes made for FluidEQ', () => {
    expect(ids(ask(WORLD, { kind: 'wallpaper' }).scenes)).toEqual(['pink-sky']);
    expect(ids(ask(WORLD, { kind: 'fluideq' }).scenes)).not.toContain(
      'pink-sky',
    );
  });

  it("FluidEQ's own page takes in its helper accounts' scenes; a maker's page is theirs alone", () => {
    expect(ids(ask(WORLD, { authorId: FLUIDEQ_CREATOR_ID }).scenes)).toEqual([
      'pink-sky',
      'helper-made',
    ]);
    expect(ids(ask(WORLD, { authorId: OTHER }).scenes)).toEqual(['harbour']);
  });

  it('searches names and makers the way the server folds them: accents, case and punctuation away', () => {
    expect(ids(ask(WORLD, { query: 'bahia nandu' }).scenes)).toEqual([
      'harbour',
    ]);
    expect(ids(ask(WORLD, { query: 'PINK-SKY' }).scenes)).toEqual(['pink-sky']);
    expect(ids(ask(WORLD, { query: 'harb maker' }).scenes)).toEqual([]);
    expect(searchMatches('Ñandú — the bay', 'nandu bay')).toBe(true);
    expect(searchMatches('anything', '   ')).toBe(true);
  });

  it('"Not mine yet" leaves out what the asker owns outright', () => {
    const asker = {
      ...nobody,
      ownsOutright: (entry: IGalleryScene) => entry.sceneId === 'aurora',
    };
    expect(ids(ask(WORLD, { notMine: true }, asker).scenes)).not.toContain(
      'aurora',
    );
    expect(ids(ask(WORLD, {}, asker).scenes)).toContain('aurora');
  });

  it("lays the asker's own likes and adds over the rows", () => {
    const asker = {
      ...nobody,
      liked: (entry: IGalleryScene) => entry.sceneId === 'harbour',
      added: (entry: IGalleryScene) => entry.sceneId === 'lantern',
    };
    const page = ask(WORLD, {}, asker).scenes;
    expect(page.find((entry) => entry.sceneId === 'harbour')?.liked).toBe(true);
    expect(page.find((entry) => entry.sceneId === 'lantern')?.added).toBe(true);
    expect(page.find((entry) => entry.sceneId === 'aurora')?.liked).toBe(false);
  });

  it('pages by the gallery page size and says exactly whether more follow', () => {
    const many = Array.from({ length: GALLERY_PAGE_SIZE + 5 }, (_, index) =>
      scene(`scene-${String(index).padStart(3, '0')}`, { likes: 0 }),
    );
    const first = ask(many, {});
    expect(first.scenes).toHaveLength(GALLERY_PAGE_SIZE);
    expect(first.more).toBe(true);
    const second = ask(many, { offset: GALLERY_PAGE_SIZE });
    expect(second.scenes).toHaveLength(5);
    expect(second.more).toBe(false);
    expect(ask(many.slice(0, GALLERY_PAGE_SIZE), {}).more).toBe(false);
  });
});

describe("FluidWallpapers' scenes FluidEQ draws, and each category's count", () => {
  // Two more wallpapers: one past what FluidEQ draws, one whose contract the
  // listing does not say (a member's). Both left out; the control, pink-sky
  // at 9, stays.
  const WITH_UNDRAWN = [
    ...WORLD,
    scene('overlays', {
      author_id: FLUIDEQ_CREATOR_ID,
      official: true,
      kind: 'wallpaper',
      contract: 10,
      category: 'minimal',
    }),
    scene('unsaid', {
      author_id: OTHER,
      kind: 'wallpaper',
      category: 'minimal',
    }),
  ];

  it('lists a wallpaper only once its contract is one FluidEQ draws whole', () => {
    expect(ids(ask(WITH_UNDRAWN, { kind: 'wallpaper' }).scenes)).toEqual([
      'pink-sky',
    ]);
    expect(ids(ask(WITH_UNDRAWN, {}).scenes)).not.toContain('overlays');
    expect(ids(ask(WITH_UNDRAWN, {}).scenes)).not.toContain('unsaid');
  });

  it('counts every category under the same app and search, whatever category is asked', () => {
    const counts = countCatalogCategories(
      WITH_UNDRAWN,
      { sort: 'liked', kind: 'fluideq', category: 'water' },
      nobody,
      NOW,
    );
    // Under either of a scene's two categories, never under the asked one alone.
    expect(counts.water).toBe(1);
    expect(counts.nature).toBe(
      ids(ask(WITH_UNDRAWN, { kind: 'fluideq', category: 'nature' }).scenes)
        .length,
    );
    expect(counts.minimal).toBe(0);
    expect(Object.keys(counts)).toHaveLength(22);
    const wallpapers = countCatalogCategories(
      WITH_UNDRAWN,
      { sort: 'liked', kind: 'wallpaper' },
      nobody,
      NOW,
    );
    // The undrawn ones are not counted either.
    expect(wallpapers.minimal).toBe(0);
    expect(wallpapers.nature).toBe(1);
  });
});
