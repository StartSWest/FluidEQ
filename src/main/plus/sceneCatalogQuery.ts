import {
  FLUIDEQ_CREATOR_ID,
  GALLERY_PAGE_SIZE,
  PLUS_CATEGORIES,
  sceneDrawnHere,
  type IGalleryQuery,
  type IGalleryScene,
  type TCategoryCounts,
  type TPlusCategory,
} from '../../common/plusGallery';

/**
 * `gallery_scenes` answered on this computer, from the catalog
 * (`sceneCatalog.ts`): the same filters, search, orders and pages as the
 * server's query (fluideq-premium 0132), so a list reads the same whichever
 * of the two answered it. Each rule below names the line of SQL it mirrors.
 */

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The server's `search_fold_text`: lower case, NFKD with the combining marks
 * (U+0300-U+036F) taken off, and punctuation dropped. Postgres' [[:punct:]]
 * under a UTF-8 locale is the C library's punctuation, which counts symbols
 * as well, so both Unicode classes go.
 */
export const foldSearchText = (text: string): string =>
  text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[̀-ͯ]/g, '')
    .replace(/[\p{P}\p{S}]/gu, '');

/**
 * The server's `search_text_matches`: every term of the folded query, split on
 * spaces, is found in the folded text with its spaces taken out. An empty
 * query matches everything.
 */
export const searchMatches = (text: string, query: string): boolean => {
  const haystack = foldSearchText(text).replace(/\s/g, '');
  return foldSearchText(query)
    .trim()
    .split(/\s+/)
    .every((term) => haystack.includes(term));
};

/** What a scene is searched by: its maker's name and handle and every name. */
const searchTextOf = (scene: IGalleryScene) =>
  [scene.authorName, scene.authorHandle, ...Object.values(scene.names)]
    .filter((part): part is string => typeof part === 'string')
    .join(' ');

const timeOf = (value: string | null | undefined) =>
  value ? Date.parse(value) : Number.NaN;

/** The first key of each sort, "desc nulls last"; undefined sorts by likes. */
const primaryOf = (
  scene: IGalleryScene,
  sort: IGalleryQuery['sort'],
): number | undefined => {
  switch (sort) {
    case 'new':
    case 'week-updated':
      return timeOf(scene.updatedAt);
    case 'week':
      return scene.likesWeek;
    case 'week-new':
      return timeOf(scene.firstPublishedAt);
    case 'added':
      return scene.adds;
    default:
      return undefined;
  }
};

const descNullsLast = (a: number, b: number) => {
  const aMissing = Number.isNaN(a);
  const bMissing = Number.isNaN(b);
  if (aMissing || bMissing) {
    return Number(aMissing) - Number(bMissing);
  }
  return b - a;
};

const ascending = (a: string, b: string) => {
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
};

/** `order by <sort's key> desc nulls last, likes desc, updated_at desc, scene_id, author_id`. */
const compare =
  (sort: IGalleryQuery['sort']) => (a: IGalleryScene, b: IGalleryScene) => {
    const first = primaryOf(a, sort);
    const second = primaryOf(b, sort);
    return (
      (first === undefined || second === undefined
        ? 0
        : descNullsLast(first, second)) ||
      b.likes - a.likes ||
      descNullsLast(timeOf(a.updatedAt), timeOf(b.updatedAt)) ||
      ascending(a.sceneId, b.sceneId) ||
      ascending(a.authorId, b.authorId)
    );
  };

export interface ICatalogAsker {
  /** Whether this account owns the scene outright — never through Plus,
   * which `owns_scene` does not count either. */
  ownsOutright(scene: IGalleryScene): boolean;
  liked(scene: IGalleryScene): boolean;
  added(scene: IGalleryScene): boolean;
}

/** Whether a scene is filed under a category, first or second. */
const filedUnder = (scene: IGalleryScene, category: TPlusCategory) =>
  scene.category === category || scene.category2 === category;

/** The scenes a query lists, in no order, its category's rule left to the caller. */
const matchingAll = (
  scenes: readonly IGalleryScene[],
  query: IGalleryQuery,
  asker: ICatalogAsker,
  now: number,
): IGalleryScene[] => {
  const weekAgo = now - WEEK_MS;
  return scenes.filter((scene) => {
    // A FluidWallpapers scene FluidEQ would not draw whole is never listed
    // here (`sceneDrawnHere`): the server's query cannot tell, so the
    // catalog, which can, leaves it out.
    if (!sceneDrawnHere(scene)) {
      return false;
    }
    // `p.kind = p_kind`: a wallpaper only under 'wallpaper'.
    if (query.kind && (query.kind === 'wallpaper') !== !!scene.wallpaper) {
      return false;
    }
    // One maker's page; FluidEQ's own takes in its helper accounts' scenes.
    if (
      query.authorId &&
      scene.authorId !== query.authorId &&
      !(query.authorId === FLUIDEQ_CREATOR_ID && scene.fromFluidEQ)
    ) {
      return false;
    }
    if (query.query && !searchMatches(searchTextOf(scene), query.query)) {
      return false;
    }
    if (query.notMine && asker.ownsOutright(scene)) {
      return false;
    }
    const first = timeOf(scene.firstPublishedAt);
    // `first_published_at > now() - 7 days`; a scene with no date is in
    // neither week view.
    if (query.sort === 'week-new' && !(first > weekAgo)) {
      return false;
    }
    // Changed this week, past its first version, and first out before it.
    if (
      query.sort === 'week-updated' &&
      !(
        timeOf(scene.updatedAt) > weekAgo &&
        scene.firstVersion !== undefined &&
        scene.version > scene.firstVersion &&
        first <= weekAgo
      )
    ) {
      return false;
    }
    return true;
  });
};

/**
 * What each category would list under the same question: its app, search,
 * order's week and "Not mine yet", every category but the one asked
 * (Ivan, 2026-12-16, the category panel with a count beside each, "B boton
 * y panel"). Known only here, where the whole listing is at hand.
 */
export const countCatalogCategories = (
  scenes: readonly IGalleryScene[],
  query: IGalleryQuery,
  asker: ICatalogAsker,
  now: number,
): TCategoryCounts => {
  const listed = matchingAll(scenes, query, asker, now);
  return Object.fromEntries(
    PLUS_CATEGORIES.map((category) => [
      category,
      listed.filter((scene) => filedUnder(scene, category)).length,
    ]),
  ) as TCategoryCounts;
};

export const queryCatalog = (
  scenes: readonly IGalleryScene[],
  query: IGalleryQuery,
  asker: ICatalogAsker,
  now: number,
): { scenes: IGalleryScene[]; more: boolean } => {
  const matching = matchingAll(scenes, query, asker, now).filter(
    (scene) => !query.category || filedUnder(scene, query.category),
  );
  const offset = Math.max(0, Math.floor(query.offset ?? 0));
  const page = [...matching]
    .sort(compare(query.sort))
    .slice(offset, offset + GALLERY_PAGE_SIZE);
  return {
    scenes: page.map((scene) => ({
      ...scene,
      liked: asker.liked(scene),
      added: asker.added(scene),
    })),
    // Known exactly here, where the server could only say a page was full.
    more: offset + GALLERY_PAGE_SIZE < matching.length,
  };
};
