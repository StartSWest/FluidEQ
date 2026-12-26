/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n/en';
import type { ILookListing, TLookListingKind } from 'common/lookStore';
import { lookMatches } from '../../common/lookSearch';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import Chevron from '../icons/Chevron';
import GalleryEmpty from '../plus/GalleryEmpty';
import { OfficialBadge, ScenePicture } from '../plus/GalleryParts';
import {
  boughtSceneIds,
  ownedScenes,
  type IOwnedScene,
} from '../plus/ownedScenes';
import { requestGraphShow } from '../plus/graphShowRequest';
import { useSceneStore } from '../plus/sceneStore';
import useChatPopover from '../studio/chat/useChatPopover';
import { chooseGraphLook, useSelectedLookId } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { useUsableMemberScenes } from '../utils/memberScenes';
import { useUsableScenes } from '../utils/scenePacks';
import AnchoredMenu from '../widgets/AnchoredMenu';
import LookCard, { KIND_GLYPH } from './LookCard';
import '../styles/SceneChoice.scss';

/** What Yours files a thing under: a look's kind, or a scene. */
export type TYoursKind = TLookListingKind | 'scene';
export type TYoursFilter = TYoursKind | 'all';

/** Featured's order of the kinds (`FRONT_SHELVES`), then the scenes. */
const ORDER: readonly TYoursKind[] = [
  'theme',
  'knob',
  'slider',
  'wave',
  'meter',
  'graph',
  'rack',
  'newer',
  'scene',
];

/** Each kind under its shelf's own name, as the rail names it. */
const TITLE: Record<TYoursKind, TranslationKey> = {
  theme: 'lookStore.place.theme',
  knob: 'lookStore.place.knobs',
  slider: 'lookStore.place.sliders',
  wave: 'lookStore.place.waves',
  meter: 'lookStore.place.meters',
  graph: 'lookStore.place.graphs',
  rack: 'lookStore.place.rack',
  newer: 'lookStore.kind.newer',
  scene: 'lookStore.place.scenes',
};

const GLYPH: Record<TYoursKind, TCommunityGlyph> = {
  ...KIND_GLYPH,
  scene: 'graph-play',
};

/**
 * The scenes the account bought that are on this computer, newest first
 * (`boughtSceneIds`): none while the store is still being asked.
 */
export const useBoughtScenes = (): IOwnedScene[] => {
  const { locale } = useTranslation();
  const { owner, store } = useSceneStore();
  const official = useUsableScenes();
  const members = useUsableMemberScenes();
  if (!store) {
    return [];
  }
  return ownedScenes(
    boughtSceneIds(store, owner, official, members),
    official,
    members,
    store.unpublished ?? [],
    locale,
  );
};

/** The kinds the account has something of, in Yours' order. */
export const yoursKinds = (
  looks: readonly ILookListing[],
  scenes: readonly IOwnedScene[],
): TYoursKind[] =>
  ORDER.filter((kind) =>
    kind === 'scene'
      ? scenes.length > 0
      : looks.some((look) => look.kind === kind),
  );

/**
 * Which kind Yours shows, left of its search (Ivan, 2026-12-17: "Add the
 * filters on top to the left of the search bar"): a segment per kind the
 * account has, or, where the head is too narrow for them, one key with the
 * same choices in its menu. Both are drawn and the head's width shows one
 * (`_galleryLooks.scss`), so neither waits on a measurement. Nothing to
 * choose between with fewer than two kinds.
 */
export function YoursKindFilter({
  kinds,
  value,
  onPick,
}: {
  kinds: readonly TYoursKind[];
  value: TYoursFilter;
  onPick: (value: TYoursFilter) => void;
}) {
  const { t } = useTranslation();
  const menu = useChatPopover();
  if (kinds.length < 2) {
    return null;
  }
  const choices: readonly TYoursFilter[] = ['all', ...kinds];
  const nameOf = (choice: TYoursFilter) =>
    choice === 'all' ? t('plus.gallery.all') : t(TITLE[choice]);
  return (
    <>
      <div
        className="segmented yours-kinds"
        role="group"
        aria-label={t('lookStore.yours.kinds')}
      >
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            className={`segmented__option${choice === value ? ' is-selected' : ''}`}
            aria-pressed={choice === value}
            onClick={() => onPick(choice)}
          >
            {nameOf(choice)}
          </button>
        ))}
      </div>
      <button
        ref={menu.setAnchor}
        type="button"
        className={`gallery-category yours-kinds-key${value === 'all' ? '' : ' is-chosen'}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        onClick={menu.toggle}
      >
        <span className="gallery-category__name">
          {value === 'all' ? t('lookStore.yours.allKinds') : nameOf(value)}
        </span>
        <Chevron />
      </button>
      <AnchoredMenu
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        role="menu"
        className="scene-choice__menu gallery-sorts__list"
        ariaLabel={t('lookStore.yours.kinds')}
        align="left"
      >
        {choices.map((choice) => (
          <button
            key={choice}
            type="button"
            role="menuitemradio"
            aria-checked={choice === value}
            className={`scene-choice__item${choice === value ? ' is-chosen' : ''}`}
            onClick={() => {
              menu.close();
              onPick(choice);
            }}
          >
            <span className="scene-choice__mark" aria-hidden />
            <span className="scene-choice__name">
              {choice === 'all'
                ? t('lookStore.yours.allKinds')
                : nameOf(choice)}
            </span>
          </button>
        ))}
      </AnchoredMenu>
    </>
  );
}

/**
 * A bought scene among Yours' cards: its picture, its name, and a press to
 * play it on the graph, as the account panel's tiles do.
 */
function YoursSceneCard({ scene }: { scene: IOwnedScene }) {
  const { t } = useTranslation();
  const playing = useSelectedLookId() === scene.lookId;
  // On the graph, and the graph on screen, as from the scene's own page.
  const play = () => {
    chooseGraphLook(scene.lookId);
    requestGraphShow();
  };
  return (
    <article
      className={`gallery-card look-card look-card--scene${playing ? ' look-card--worn' : ''}`}
    >
      <button
        type="button"
        className="gallery-card__thumb look-card__thumb"
        aria-label={t('account.scenes.play', { name: scene.name })}
        onClick={play}
      >
        <ScenePicture scene={scene.ref} />
      </button>
      <div className="gallery-card__body">
        <span className="look-card__kind">
          <Glyph name="graph-play" />
          {t('lookStore.kind.scene')}
        </span>
        <div className="gallery-card__title">
          <span className="gallery-card__name look-card__name">
            {scene.name}
          </span>
          {scene.official && <OfficialBadge />}
        </div>
        <div className="look-card__terms">
          {playing ? (
            <span className="look-chip look-chip--worn">
              <Glyph name="check" />
              {t('account.scenes.playing')}
            </span>
          ) : (
            // Bought with credits, a scene is the account's for good, as a
            // look is; one its maker took out of the gallery says so.
            <span
              className="look-chip look-chip--owned"
              title={
                scene.unpublished
                  ? t('account.scenes.unpublishedHint')
                  : undefined
              }
            >
              {scene.unpublished
                ? t('account.scenes.unpublished')
                : t('store.scene.yours')}
            </span>
          )}
        </div>
        <div className="gallery-card__foot look-card__foot">
          {!playing && (
            <button
              type="button"
              className="button small subtle look-card__key"
              aria-label={t('account.scenes.play', { name: scene.name })}
              onClick={play}
            >
              {t('plus.scene.play')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Yours: everything the account bought, looks and scenes, a section per kind
 * with how many (Ivan, 2026-12-17: "group them in the list also, like
 * Windows, Themes, scenes"). The search narrows the cards in every section;
 * a section it leaves empty goes.
 */
export function YoursShelf({
  looks,
  scenes,
  filter,
  words,
  query,
  onOpen,
  onClear,
}: {
  looks: readonly ILookListing[];
  scenes: readonly IOwnedScene[];
  filter: TYoursFilter;
  words: readonly string[];
  query: string;
  onOpen: (id: string) => void;
  onClear: () => void;
}) {
  const { t, locale } = useTranslation();
  if (looks.length === 0 && scenes.length === 0) {
    return <p className="look-store__none">{t('lookStore.yours.none')}</p>;
  }
  const count = new Intl.NumberFormat(locale);
  const sections = ORDER.filter(
    (kind) => filter === 'all' || filter === kind,
  ).flatMap((kind) => {
    const shown =
      kind === 'scene'
        ? scenes
            .filter((scene) => lookMatches({ en: scene.name }, words, locale))
            .map((scene) => <YoursSceneCard key={scene.lookId} scene={scene} />)
        : looks
            .filter(
              (look) =>
                look.kind === kind && lookMatches(look.names, words, locale),
            )
            .map((look) => (
              <LookCard key={look.id} look={look} onOpen={onOpen} />
            ));
    if (shown.length === 0) {
      return [];
    }
    const title = t(TITLE[kind]);
    return [
      <section key={kind} className="look-row yours-section" aria-label={title}>
        <div className="look-row__head">
          <h3 className="look-row__title">
            <Glyph name={GLYPH[kind]} />
            {title}
          </h3>
          <span className="look-row__count">{count.format(shown.length)}</span>
        </div>
        <div className="gallery-grid">{shown}</div>
      </section>,
    ];
  });
  if (sections.length === 0) {
    return (
      <GalleryEmpty glyph="looks">
        <h2>{t('plus.gallery.empty.search', { query: query.trim() })}</h2>
        <button type="button" className="button small" onClick={onClear}>
          {t('lookStore.search.clear')}
        </button>
      </GalleryEmpty>
    );
  }
  return <div className="look-front yours">{sections}</div>;
}
