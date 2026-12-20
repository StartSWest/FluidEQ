/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { MAX_GAIN, PREAMP_MIN_GAIN } from '../../../../common/constants';
import type { IPunch } from '../../../../common/punch';
import { PunchControls } from '../../SideBarPunch';
import Knob from '../../../widgets/Knob';
import Switch from '../../../widgets/Switch';
import { useTranslation } from '../../../utils/I18nContext';
import '../../../styles/SideBar.scss';

/**
 * The strip as the slide lays it out, in its own pixels: the side bar's own
 * width (`$side-bar-width` and its padding), standing down the slide's
 * height (`LitSlide`'s `isTall`) so its dials read at their own size.
 */
export const AUTO_NORMALIZE_STRIP = { width: 168, height: 330 } as const;

/** What the picture shows: the music judged 6.5 dB down, Punch at 4 dB. */
const PREAMP_DB = -6.5;
const PUNCH: IPunch = { db: 4, character: 'tight' };

const nothing = async () => undefined;

/**
 * The side bar's Preamp, Auto normalize and Punch, on made-up values: the
 * real Punch control (`PunchControls`) and the real dial and switch, never
 * this computer's level or setting. The Preamp's heading and its switch row
 * are the side bar's own markup (`SideBar`), which reads the engine and so
 * cannot be drawn on values of its own.
 */
export default function AutoNormalizeLive() {
  const { t } = useTranslation();
  return (
    <div
      className="col side-bar tour-auto-normalize"
      style={{ width: AUTO_NORMALIZE_STRIP.width }}
    >
      <section className="side-bar__preamp">
        <h4 className="side-bar__head side-bar__head--centre">
          {t('sidebar.preamp')}
        </h4>
        <Knob
          name={t('sidebar.preampAria')}
          min={PREAMP_MIN_GAIN}
          max={MAX_GAIN}
          centre={0}
          value={PREAMP_DB}
          step={0.01}
          unit={t('sidebar.autoLabel')}
          defaultValue={0}
          isDisabled
          handleChange={nothing}
        />
        <div className="side-bar__row">
          <label htmlFor="tourAutoNormalize">{t('sidebar.autoPreamp')}</label>
          <Switch
            id="tourAutoNormalize"
            isOn
            isDisabled={false}
            handleToggle={() => undefined}
          />
        </div>
      </section>
      <div className="side-bar__rule" />
      <PunchControls
        shown={PUNCH}
        isHeard
        isDisabled={false}
        hint="sidebar.punch.hint"
        onWrite={nothing}
      />
    </div>
  );
}
