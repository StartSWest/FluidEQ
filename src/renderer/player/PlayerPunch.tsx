/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties, PointerEvent } from 'react';
import type { TranslationKey } from 'common/i18n';
import { PUNCH_MAX_DB, PUNCH_STEP_DB, type IPunch } from 'common/punch';
import PunchReturns from '../components/PunchReturns';
import usePunchControl from '../components/usePunchControl';
import { useFluidEqShell } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';

/** An amount as the line reads it: one decimal, a plus once it pushes. */
const amountText = (db: number) => (db === 0 ? '0.0' : `+${db.toFixed(1)}`);

interface IPlayerPunchLineProps {
  shown: IPunch;
  /** Locked as one: unheard, or the equalizer switched off. */
  isLocked: boolean;
  hint: TranslationKey;
  onWrite: (punch: IPunch) => Promise<void>;
}

/**
 * Punch's line as it is drawn, on the values it is given: the player passes
 * this computer's (`PlayerPunch`), the player's picture in What's New and
 * Help passes made-up ones (`PlayerPictureDeck`), so the picture is the real
 * line and never a copy of its markup.
 *
 * Its name, the amp's own slider from 0 to 9 dB, the amount, and the two
 * returns. Ctrl+click on the slider puts it back to 0, the gesture the amp's
 * faders answer to.
 */
export const PlayerPunchLine = ({
  shown,
  isLocked,
  hint,
  onWrite,
}: IPlayerPunchLineProps) => {
  const { t } = useTranslation();
  const amount = amountText(shown.db);

  const onPointerDown = (event: PointerEvent<HTMLInputElement>) => {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      onWrite({ ...shown, db: 0 }).catch(() => undefined);
    }
  };

  return (
    <div
      className={`player-punch${isLocked ? ' is-locked' : ''}`}
      title={t(hint)}
    >
      <span className="player-punch__name" aria-hidden="true">
        {t('sidebar.punch')}
      </span>
      <input
        type="range"
        className="player-range player-punch__range"
        min={0}
        max={PUNCH_MAX_DB}
        step={PUNCH_STEP_DB}
        value={shown.db}
        disabled={isLocked}
        aria-label={t('sidebar.punch')}
        aria-valuetext={`${amount} ${t('player.unit.db')}`}
        style={
          { '--fill': `${(shown.db / PUNCH_MAX_DB) * 100}%` } as CSSProperties
        }
        onPointerDown={onPointerDown}
        onChange={(event) => {
          onWrite({ ...shown, db: Number(event.target.value) }).catch(
            () => undefined,
          );
        }}
      />
      <span
        className={`player-punch__amount${shown.db === 0 ? ' is-flat' : ''}`}
        aria-hidden="true"
      >
        {amount}
        <small>{t('player.unit.db')}</small>
      </span>
      <PunchReturns
        className="player-punch__returns"
        shown={shown}
        isDisabled={isLocked}
        onWrite={onWrite}
      />
    </div>
  );
};

/**
 * PUNCH IN THE COMPACT PLAYER (Ivan, 2026-12-18, option 3 of "where we can
 * put the amazing punch feature in the amp ui?"): a line of its own in the
 * sound section, under the faders and under the dials alike, over that
 * face's tools, so the two faces stay one height ("show punch in both eq and
 * tone so we keep same ui height for both pages"). The side bar's Punch in
 * everything but its shape (`usePunchControl`): the same output's amount,
 * heard only with Auto normalize on, whose switch is the AUTO just above it
 * on either face.
 *
 * Always in its place, so the section never changes height with Auto
 * normalize or the engine; locked as one, with the reason in its tooltip,
 * where it cannot be heard, and with the rest of the section while the
 * equalizer is switched off (`MiniBands`, `PlayerTone`).
 */
const PlayerPunch = () => {
  const { isEnabled } = useFluidEqShell();
  const { shown, isDisabled, hint, write } = usePunchControl();
  return (
    <PlayerPunchLine
      shown={shown}
      isLocked={!isEnabled || isDisabled}
      hint={hint}
      onWrite={write}
    />
  );
};

export default PlayerPunch;
