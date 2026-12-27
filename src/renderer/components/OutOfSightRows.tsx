/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';
import {
  OUT_OF_SIGHT_CHOICES,
  OUT_OF_SIGHT_PLAYERS,
  type TOutOfSightChoice,
  type TOutOfSightPlayer,
} from 'common/outOfSight';
import { useTranslation } from '../utils/I18nContext';
import '../styles/OutOfSight.scss';

/** Each player by its tab's own name, and why it is asked about. */
const PLAYER_WORDS = {
  video: { name: 'tabs.media', why: 'outOfSight.video.why' },
  karaoke: { name: 'tabs.karaoke', why: 'outOfSight.karaoke.why' },
} as const;

const CHOICE_WORDS = {
  ask: 'outOfSight.ask',
  keep: 'outOfSight.keep',
  free: 'outOfSight.free',
} as const;

interface IOutOfSightRowsProps {
  choices: Readonly<Record<TOutOfSightPlayer, TOutOfSightChoice>>;
  onChoose: (player: TOutOfSightPlayer, choice: TOutOfSightChoice) => void;
}

/**
 * What goes on with the window put away, and what each player does then: the
 * rows of "Out of sight", told what is chosen so that its dialog and its
 * picture in What's New are the same rows.
 *
 * The first cannot be switched, and is there to be read: the system's sound
 * and the Library are not part of the question, whatever is chosen under them.
 */
const OutOfSightRows = ({ choices, onChoose }: IOutOfSightRowsProps) => {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div className="out-of-sight__rows">
      <div className="out-of-sight__row">
        <div className="out-of-sight__what">
          <b>{t('outOfSight.system.name')}</b>
          <span>{t('outOfSight.system.why')}</span>
        </div>
        <span className="out-of-sight__always">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8.5l3.2 3.2L13 4.8" />
          </svg>
          {t('outOfSight.always')}
        </span>
      </div>
      {OUT_OF_SIGHT_PLAYERS.map((player) => {
        const words = PLAYER_WORDS[player];
        const nameId = `${id}-${player}`;
        return (
          <div className="out-of-sight__row" key={player}>
            <div className="out-of-sight__what">
              <b id={nameId}>{t(words.name)}</b>
              <span>{t(words.why)}</span>
            </div>
            <div
              className="segmented out-of-sight__choice"
              role="group"
              aria-labelledby={nameId}
            >
              {OUT_OF_SIGHT_CHOICES.map((choice) => {
                const isChosen = choices[player] === choice;
                return (
                  <button
                    key={choice}
                    type="button"
                    className={`segmented__option${isChosen ? ' is-selected' : ''}`}
                    aria-pressed={isChosen}
                    onClick={() => onChoose(player, choice)}
                  >
                    {t(CHOICE_WORDS[choice])}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default OutOfSightRows;
