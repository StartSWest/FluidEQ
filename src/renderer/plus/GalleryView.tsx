import { useEffect, useState } from 'react';
import type { TranslationKey } from 'common/i18n';
import type { IGalleryScene } from 'common/plusGallery';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import useGalleryLocalScenes from './useGalleryLocalScenes';
import GalleryCard from './GalleryCard';
import GalleryList from './GalleryList';
import {
  browseQuery,
  galleryListKey,
  showBrowseList,
  useGalleryList,
} from './galleryStore';
import useNotMineList from './useNotMineList';
import { markGallerySeen } from './gallerySeen';
import {
  openGalleryPage,
  OPENING_SORT,
  openPlusPlace,
  setBrowseFilters,
  usePlusNavigation,
} from './plusNavigation';
import PlusGalleryHead from './PlusGalleryHead';
import SceneParade from './SceneParade';
import PlusLapseCard from './PlusLapseCard';
import PlusTrialEndedCard from './PlusTrialEndedCard';
import StarterCard from './StarterCard';

interface IGalleryViewProps {
  me: string | undefined;
}

/**
 * The gallery's front page: every scene members published, by category and
 * by how much it is liked, with a search over names and makers.
 *
 * The search asks the server as the member types, but never more than one
 * question at a time: while an answer is on its way the typing piles up, and
 * the moment it lands the latest text is asked. The network sets the pace,
 * not a guess at how fast somebody types.
 */
export default function GalleryView({ me }: IGalleryViewProps) {
  const { t } = useTranslation();
  // Kept with the rest of where the member is, so a scene's page and back
  // finds the gallery sorted and filtered as it was left.
  const { filters } = usePlusNavigation();
  const [asked, setAsked] = useState(filters.text.trim());
  const localById = useGalleryLocalScenes();
  // A member, an admin included, as the Store counts one (`FeaturedFront`).
  const { plusMember } = useLookStore();

  const query = browseQuery(filters, asked, me !== undefined);
  const served = useGalleryList(query);
  const { reload } = served;
  const { list, loadMore } = useNotMineList(
    served.list,
    localById,
    query.notMine === true,
    galleryListKey(query),
    served.loadMore,
  );

  // The toolbar's category panel counts what this list holds.
  const listKey = galleryListKey(query);
  useEffect(() => showBrowseList(listKey), [listKey]);

  // What the look picker counts as new is what went up since this page.
  useEffect(() => markGallerySeen(), []);

  const wanted = filters.text.trim();
  useEffect(() => {
    if (!list.loading && wanted !== asked) {
      setAsked(wanted);
    }
  }, [list.loading, wanted, asked]);

  const open = (scene: IGalleryScene) =>
    openGalleryPage({ kind: 'scene', scene, from: query });

  let empty: {
    title: TranslationKey;
    body?: TranslationKey;
    showAll?: boolean;
  } = {
    title: 'plus.gallery.empty.title',
    body: 'plus.gallery.empty.body',
  };
  // Every empty page a filter made has the way back to every scene on it
  // (Ivan, 2026-12-16: "we need to add a clear filter if nothing shows").
  if (asked) {
    empty = { title: 'plus.gallery.empty.search', showAll: true };
  } else if (filters.category) {
    empty = { title: 'plus.gallery.empty.category', showAll: true };
  } else if (filters.notMine && me) {
    // Nothing left that is not theirs: the way back to every scene, on the
    // page that is empty, never only the chip up in the toolbar.
    empty = { title: 'plus.gallery.empty.allMine', showAll: true };
  } else if (filters.sort === 'week-new') {
    empty = { title: 'plus.gallery.empty.weekNew', showAll: true };
  } else if (filters.sort === 'week-updated') {
    empty = { title: 'plus.gallery.empty.weekUpdated', showAll: true };
  }

  return (
    <div className="gallery-page gallery-gallery">
      {/* The starter credits, while they wait to be claimed: where they
          are spent (`StarterCard`). */}
      {me !== undefined && <StarterCard accountId={me} />}
      {/* What stopped when Plus ended, and otherwise, for an account without
          it, the two ways a scene is had: a credit or Plus. */}
      <PlusLapseCard />
      <PlusTrialEndedCard />
      <PlusGalleryHead />
      {/* A member's gallery opens on its newest scenes, on its front page
          only: a search, a category or "Not mine yet" is a list of its own. */}
      {plusMember && !asked && !filters.category && !filters.notMine && (
        <SceneParade />
      )}

      <GalleryList
        list={list}
        onMore={loadMore}
        onRetry={reload}
        empty={
          <>
            <h2>{t(empty.title, { query: asked })}</h2>
            {empty.showAll && (
              <button
                type="button"
                className="button small"
                onClick={() =>
                  // Every scene: no search, no category, not only the
                  // ones not theirs, and the week's orders back to Newest.
                  setBrowseFilters({
                    sort: filters.sort.startsWith('week')
                      ? OPENING_SORT
                      : filters.sort,
                    text: '',
                  })
                }
              >
                {t('plus.gallery.empty.showAll')}
              </button>
            )}
            {empty.body && (
              <>
                <p>{t(empty.body)}</p>
                <button
                  type="button"
                  className="button small"
                  onClick={() => openPlusPlace('studio')}
                >
                  {t('plus.gallery.empty.openStudio')}
                </button>
              </>
            )}
          </>
        }
      >
        {list.scenes.map((scene) => (
          <GalleryCard
            key={scene.lookId}
            scene={scene}
            me={me}
            local={localById.get(scene.lookId)}
            onOpen={open}
            onMaker={(maker) => openGalleryPage({ kind: 'maker', maker })}
          />
        ))}
      </GalleryList>
    </div>
  );
}
