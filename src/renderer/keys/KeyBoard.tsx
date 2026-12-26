/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo } from 'react';
import { useTranslation } from '../utils/I18nContext';
import { boardKeys } from './boardLayout';
import type { IKeyWriter, TKeyId } from './keyWriting';
import type { IBoardLight } from './shownKeys';

interface IKeyBoardProps {
  writer: IKeyWriter;
  light: IBoardLight;
  /** The keys of the row being pointed at or asked about. */
  hot: ReadonlySet<TKeyId>;
  onKey: (id: TKeyId) => void;
}

const stateOf = (id: TKeyId, { lit, joined }: IBoardLight): string => {
  if (lit.has(id)) {
    return 'is-lit';
  }
  return joined.has(id) ? 'is-joined' : 'is-idle';
};

/**
 * The keyboard and the mouse, with the keys that do something here lit. The
 * keys are buttons for the pointer alone: whoever is at the keyboard presses
 * the key itself.
 */
export default function KeyBoard({
  writer,
  light,
  hot,
  onKey,
}: IKeyBoardProps) {
  const { t } = useTranslation();
  const keys = useMemo(() => boardKeys(writer), [writer]);
  const partOf = (id: TKeyId) =>
    `keys-mouse__part ${stateOf(id, light)}${hot.has(id) ? ' is-hot' : ''}`;
  return (
    <div className="keys-board">
      <div
        className="keys-board__keys"
        role="group"
        aria-label={t('keys.board')}
      >
        {keys.map(({ key, id, text, row, column, span }) => {
          const state = stateOf(id, light);
          return (
            <button
              key={key}
              type="button"
              tabIndex={-1}
              className={`button small${state === 'is-lit' ? '' : ' subtle'} keys-key ${state}${
                hot.has(id) ? ' is-hot' : ''
              }${text.length > 2 ? ' is-word' : ''}`}
              style={{ gridArea: `${row} / ${column} / auto / span ${span}` }}
              onClick={() => onKey(id)}
            >
              {text}
            </button>
          );
        })}
      </div>
      <div className="keys-mouse" role="group" aria-label={t('keys.mouse')}>
        <div className="keys-mouse__body">
          <svg viewBox="0 0 76 116" aria-hidden="true" focusable="false">
            <rect
              className="keys-mouse__shell"
              x="4"
              y="4"
              width="68"
              height="108"
              rx="34"
            />
            <path className={partOf('click')} d="M37 5C17 5 5 19 5 38v10h32z" />
            <path
              className="keys-mouse__part is-idle"
              d="M39 5c20 0 32 14 32 33v10H39z"
            />
            <rect
              className={partOf('wheel')}
              x="31.5"
              y="17"
              width="13"
              height="24"
              rx="6.5"
            />
            <path
              className={`${partOf('drag')} keys-mouse__drag`}
              d="M38 62v32M22 78h32M38 58l-5 6M38 58l5 6M38 98l-5-6M38 98l5-6M18 78l6-5M18 78l6 5M58 78l-6-5M58 78l-6 5"
            />
          </svg>
          {(['click', 'wheel', 'drag'] as const).map((move) => (
            <button
              key={move}
              type="button"
              tabIndex={-1}
              className={`keys-mouse__press is-${move}`}
              aria-label={t(`keys.cap.${move}`)}
              onClick={() => onKey(move)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
