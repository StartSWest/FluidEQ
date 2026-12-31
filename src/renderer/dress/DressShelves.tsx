/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n';
import { requestAccountPanel } from '../account/accountPanel';
import { openPlusPlace, type TPlusPlace } from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { useTranslation } from '../utils/I18nContext';
import {
  DRESS_SHELVES,
  type IDressLooks,
  type IDressSubject,
} from './dressLooks';
import SubjectTile from './DressTiles';
import { sameDressItem, showShelf, type TDressShelf } from './dressView';
import { closeDressHere } from './windowNow';

export const SHELF_NAME: Record<TDressShelf, TranslationKey> = {
  theme: 'lookStore.place.theme',
  graph: 'dress.graphs',
  knob: 'lookStore.place.knobs',
  slider: 'lookStore.place.sliders',
  wave: 'lookStore.place.waves',
  meter: 'lookStore.place.meters',
  rack: 'lookStore.place.rack',
};

/** The same shelf in Plus, where each look has its own page. */
const PLUS_PLACE: Record<TDressShelf, TPlusPlace> = {
  theme: 'theme',
  graph: 'graphs',
  knob: 'knobs',
  slider: 'sliders',
  wave: 'waves',
  meter: 'meters',
  rack: 'rack',
};

/** How many of each stand on the panel: whole rows, and the rest a press away. */
const SHOWN: Record<TDressShelf, number> = {
  theme: 6,
  graph: 4,
  knob: 3,
  slider: 2,
  wave: 2,
  meter: 3,
  rack: 2,
};

function Tiles({
  subjects,
  onView,
}: {
  subjects: readonly IDressSubject[];
  onView: IDressSubject | undefined;
}) {
  return (
    <div className="dress-shelf__tiles">
      {subjects.map((subject) => (
        <SubjectTile
          key={subject.store}
          subject={subject}
          isOnView={
            onView !== undefined && sameDressItem(onView.item, subject.item)
          }
        />
      ))}
    </div>
  );
}

function Shelf({
  shelf,
  title,
  subjects,
  onView,
  onAll,
}: {
  shelf: TDressShelf;
  title: string;
  subjects: readonly IDressSubject[];
  onView: IDressSubject | undefined;
  /** Where the rest are, when there is somewhere to see them. */
  onAll: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  if (subjects.length === 0) {
    return null;
  }
  return (
    <section className={`dress-shelf dress-shelf--${shelf}`}>
      <div className="dress-shelf__head">
        <h4>{title}</h4>
        {onAll && (
          <button
            type="button"
            className="dress-shelf__all"
            aria-label={`${t('dress.seeAll')}: ${title}`}
            onClick={onAll}
          >
            {t('dress.seeAll')}
          </button>
        )}
      </div>
      <Tiles subjects={subjects.slice(0, SHOWN[shelf])} onView={onView} />
    </section>
  );
}

/**
 * Every shelf: whole themes first and large (Ivan, 2026-12-21), then the graph
 * (its styles and the scenes) and each of the parts. How many there are is
 * never written (Ivan, 2026-12-26: "no vamos a poner numeros fijos", "porque
 * todo crece"): that there are more is.
 */
export default function DressShelves({
  looks,
  onView,
  themes,
}: {
  looks: IDressLooks;
  onView: IDressSubject | undefined;
  /** The first shelf under a name of its own: what is new, or not yet worn. */
  themes?: { title: string; subjects: readonly IDressSubject[] };
}) {
  const { t } = useTranslation();
  // With no account every way on leads to the free one, and with the Store out
  // of reach there is no way on at all.
  const join = () => requestAccountPanel('signUp');
  const isJoining = looks.isShipped && looks.isKnown && !looks.hasFailed;
  const allOf = (shelf: TDressShelf) => {
    if (isJoining) {
      return join;
    }
    return looks.isShipped ? undefined : () => showShelf(shelf);
  };
  return (
    <>
      {DRESS_SHELVES.map((shelf) => (
        <Shelf
          key={shelf}
          shelf={shelf}
          title={
            shelf === 'theme' && themes ? themes.title : t(SHELF_NAME[shelf])
          }
          subjects={
            shelf === 'theme' && themes ? themes.subjects : looks.shelves[shelf]
          }
          onView={onView}
          onAll={allOf(shelf)}
        />
      ))}
      {isJoining && (
        <button type="button" className="dress-many" onClick={join}>
          {t('dress.many.join')}
        </button>
      )}
    </>
  );
}

/** One shelf whole, and the way to its looks' own pages. */
export function WholeShelf({
  shelf,
  looks,
  onView,
}: {
  shelf: TDressShelf;
  looks: IDressLooks;
  onView: IDressSubject | undefined;
}) {
  const { t } = useTranslation();
  return (
    <section
      className={`dress-shelf dress-shelf--${shelf}`}
      aria-label={t(SHELF_NAME[shelf])}
    >
      <Tiles subjects={looks.shelves[shelf]} onView={onView} />
      <button
        type="button"
        className="dress-many"
        onClick={() => {
          closeDressHere();
          openPlusPlace(PLUS_PLACE[shelf]);
          requestPlusTab();
        }}
      >
        {t('dress.many.plus')}
      </button>
    </section>
  );
}
