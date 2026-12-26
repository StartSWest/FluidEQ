/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';
import type { TKeyId } from './keyWriting';
import { KeyCombos } from './KeyCaps';
import { ENGINE_KEY_ROW } from './keyTable';
import { goesWith, type IShownPlace, type IShownRow } from './shownKeys';

export const rowElementId = (id: string) => `keys-row-${id}`;
export const placeElementId = (id: string) => `keys-place-${id}`;

interface IKeyRowsProps {
  places: readonly IShownPlace[];
  /** Held now: the rows that go with something else step back. */
  held: ReadonlySet<TKeyId>;
  /** The rows pointed out. */
  told: readonly IShownRow[];
  onPoint: (row: IShownRow) => void;
  /** Whether main has said that there is no on/off key. */
  hasNoEngineKey: boolean;
  onPickEngineKey: () => void;
}

/** Every place's rows: what is done on the left, its keys on the right. */
export default function KeyRows({
  places,
  held,
  told,
  onPoint,
  hasNoEngineKey,
  onPickEngineKey,
}: IKeyRowsProps) {
  const { t } = useTranslation();
  const toldIds = told.map(({ id }) => id);
  const classOf = ({ id, combos }: IShownRow) => {
    if (toldIds.includes(id)) {
      return 'keys-row is-told';
    }
    const isAway =
      toldIds.length === 0 &&
      held.size > 0 &&
      !combos.some((combo) => goesWith(combo, held));
    return `keys-row${isAway ? ' is-away' : ''}`;
  };
  return places.map(({ id, name, isHere, rows }) => (
    <section
      key={id}
      id={placeElementId(id)}
      className="keys-place"
      aria-labelledby={`${placeElementId(id)}-name`}
    >
      <h3 className="keys-place__name">
        <span id={`${placeElementId(id)}-name`}>{name}</span>
        {isHere && <small>{t('keys.here')}</small>}
      </h3>
      <ul className="keys-place__rows">
        {rows.map((row) => (
          <li
            key={row.id}
            id={rowElementId(row.id)}
            className={classOf(row)}
            // The pointer's own move, never its entering: a key's answer
            // scrolls the list, and the row that comes to rest under a still
            // pointer would take the answer's place.
            onPointerMove={() => onPoint(row)}
          >
            <span className="keys-row__say">{row.say}</span>
            {row.id === ENGINE_KEY_ROW && row.combos.length === 0 ? (
              <button
                type="button"
                // Its room is kept while main has not said what the key is.
                className={`button small keys-row__pick${
                  hasNoEngineKey ? '' : ' is-waiting'
                }`}
                onClick={onPickEngineKey}
              >
                {t('keys.pick')}
              </button>
            ) : (
              <KeyCombos combos={row.combos} />
            )}
          </li>
        ))}
      </ul>
    </section>
  ));
}
