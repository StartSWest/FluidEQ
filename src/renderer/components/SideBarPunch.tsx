/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import { PUNCH_MAX_DB, PUNCH_STEP_DB, type IPunch } from 'common/punch';
import { useTranslation } from '../utils/I18nContext';
import PunchReturns from './PunchReturns';
import SideBarDial from './SideBarDial';
import usePunchControl from './usePunchControl';
import '../styles/SideBarPunch.scss';

/**
 * Punch, under Auto normalize in the side bar: how many decibels the music
 * is pushed into the engine's final limiter, and how it comes back after
 * each hit (`punch.ts`).
 *
 * Its name over its dial, and the two returns in a row under the number, one
 * to the left and one to the right (Ivan, 2026-12-13: "name top centre,
 * icons below left right"; beside the dial he turned down).
 *
 * Always in its place, dimmed where it cannot be heard — Auto normalize off,
 * Equalizer APO, an engine from before it — so nothing in the strip moves
 * when any of those changes. How it is heard, written and explained is every
 * Punch control's (`usePunchControl`).
 */
export default function SideBarPunch() {
  const { shown, isHeard, isDisabled, hint, write } = usePunchControl();
  return (
    <PunchControls
      shown={shown}
      isHeard={isHeard}
      isDisabled={isDisabled}
      hint={hint}
      onWrite={write}
    />
  );
}

interface IPunchControlsProps {
  shown: IPunch;
  isHeard: boolean;
  isDisabled: boolean;
  hint: TranslationKey;
  onWrite: (punch: IPunch) => Promise<void>;
}

/**
 * Punch as it is drawn, on the values it is given: the side bar's own
 * control passes this computer's, What's New's picture of the side bar
 * passes made-up ones (`AutoNormalizeLive`), so the picture is always the
 * real control and never a copy of its markup.
 */
export function PunchControls({
  shown,
  isHeard,
  isDisabled,
  hint,
  onWrite,
}: IPunchControlsProps) {
  const { t } = useTranslation();
  return (
    <div
      className={`side-bar__punch${isHeard ? '' : ' is-unheard'}`}
      title={t(hint)}
    >
      <h4 className="side-bar__head side-bar__head--centre">
        {t('sidebar.punch')}
      </h4>
      <SideBarDial
        id="punch"
        isUnheard={!isHeard}
        name={t('sidebar.punch')}
        min={0}
        max={PUNCH_MAX_DB}
        step={PUNCH_STEP_DB}
        value={shown.db}
        unit="dB"
        defaultValue={0}
        isDisabled={isDisabled}
        handleChange={(db) => onWrite({ ...shown, db })}
      />
      <PunchReturns
        className="side-bar__punch-returns"
        shown={shown}
        isDisabled={isDisabled}
        onWrite={onWrite}
      />
    </div>
  );
}
