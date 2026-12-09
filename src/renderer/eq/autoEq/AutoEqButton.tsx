/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import MenuIcon from '../../icons/MenuIcon';
import Chevron from '../../icons/Chevron';
import AnchoredMenu from '../../widgets/AnchoredMenu';
import AnimatedHeight from '../../widgets/AnimatedHeight';
import { useTranslation } from '../../utils/I18nContext';
import {
  useSongSoundHeld,
  useSongSoundNow,
  useSongSoundParts,
  useSongSoundSaveTick,
} from '../../audio/songSoundSession';
import { useContinuousEq } from '../../utils/continuousEq';
import { useSmartEqPhase } from '../../utils/smartEqPreview';
import useAutoEqButton from './useAutoEqButton';
import AutoEqPanel from './AutoEqPanel';
import AutoEqSaveHalf, { saveHalfOf } from './AutoEqSaveHalf';
import '../../styles/EqAutoPanel.scss';

/**
 * Auto EQ on the EQ page (Ivan, 2026-11-19: Smart EQ "now will be called Auto
 * EQ, with different modes"): the one place that decides each song's sound —
 * a song's saved sound, its album's, and Smart correction on top — behind the
 * row's one filled button, the action the page recommends. The button says
 * what decides the sound now; its panel (`AutoEqPanel`) holds the switches.
 *
 * No pet and no bubble beside it (Ivan, 2026-12-06: "remove the floating
 * listing pet and bubble"): Measuring on the button, the graph's chip and
 * the panel's Smart line say what Smart correction is doing.
 */

const AutoEqButton = () => {
  const { t } = useTranslation();
  const button = useAutoEqButton();
  const {
    isOpen,
    setIsOpen,
    holder,
    trigger,
    isBalancing,
    isContinuousRunning,
  } = button;
  const parts = useSongSoundParts();
  const isHeld = useSongSoundHeld();
  const now = useSongSoundNow();
  // The last save whose Saved has been shown; one pressed since is shown now.
  // Taken at mount, so opening the page never shows an old save.
  const saveTick = useSongSoundSaveTick();
  const [shownTick, setShownTick] = useState(saveTick);
  const isSmartOn = useContinuousEq();
  const isAnyOn = parts.songs || parts.albums || isSmartOn;
  // A held song is measured no further (`smartEqHold.ts`): the button says
  // whose sound plays, as it does with Smart correction off.
  const isSmartHeld = useSmartEqPhase() === 'held';
  const isMeasuring = isBalancing || (isContinuousRunning && !isSmartHeld);

  // What decides the sound now, in a word after the name.
  let state = '';
  if (isMeasuring) {
    state = t('autoEq.state.measuring');
  } else if (now.isChanged) {
    state = t('autoEq.state.changed');
  } else if (now.owner === 'song') {
    state = t('autoEq.state.song');
  } else if (now.owner === 'album') {
    state = t('autoEq.state.album');
  } else if (now.owner === 'linked') {
    state = t('autoEq.state.linked');
  } else if (isAnyOn) {
    state = t('autoEq.state.yours');
  }

  return (
    // The row's one filled button (Ivan, 2026-11-17, B1): the action the page
    // recommends, after the flat tools. Quiet while every part is off, so a
    // filled button never stands for something that is not happening.
    <span
      className={`eq-mode eq-auto${isOpen ? ' is-open' : ''}${
        isAnyOn ? '' : ' is-subtle'
      }`}
      ref={holder}
    >
      <button
        type="button"
        ref={trigger}
        aria-label={t('autoEq.aria')}
        // Its name, whole, where the row has given its word up too.
        title={t('autoEq.aria')}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        // Running gets the breathing outline and nothing else.
        className={`button small eq-mode__main${isAnyOn ? '' : ' subtle'}${
          isMeasuring ? ' is-running' : ''
        }`}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
      >
        <MenuIcon name="smart" className="eq-toolbar__icon" />
        {/* Its name kept while the other tools' words go, as Smart EQ's
          was, and given up only at the row's last fit (`useToolRowFit`'s
          `icon-auto`), where a long name ran off the amp. */}
        <span className="eq-auto__name">{t('autoEq.title')}</span>
        {state && <span className="eq-auto__state">{state}</span>}
        <Chevron />
      </button>
      <AutoEqSaveHalf
        save={saveHalfOf(now, parts.songs, isHeld, saveTick !== shownTick)}
        title={now.identity?.title}
        moment={saveTick}
        onSavedShown={() => setShownTick(saveTick)}
      />
      <AnchoredMenu
        anchor={holder.current}
        isOpen={isOpen}
        className="eq-auto-panel"
        role="dialog"
        ariaLabel={t('autoEq.title')}
      >
        {/* Its height runs to each view's: Manage, a form, a row gone. */}
        <AnimatedHeight className="eq-auto-panel__body">
          <AutoEqPanel button={button} />
        </AnimatedHeight>
      </AnchoredMenu>
    </span>
  );
};

export default AutoEqButton;
