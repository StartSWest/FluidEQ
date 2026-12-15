/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useRef, useState } from 'react';
import { PRODUCT_NAME } from 'common/branding';
import {
  FEATURE_PRESETS,
  PRESET_FEATURES_OFF,
  presetOfFeatures,
  withFeature,
  type TFeature,
  type TFeaturePreset,
} from 'common/features';
import type { TranslationKey } from 'common/i18n/en';
import Chevron from '../icons/Chevron';
import MenuIcon from '../icons/MenuIcon';
import { WORKSPACE_PLACES } from '../shell/workspacePlaces';
import { setFeaturesOff, useFeaturesOff } from '../utils/features';
import { useTranslation } from '../utils/I18nContext';
import useFocusLock from '../utils/useFocusLock';
import Switch from '../widgets/Switch';
import DialogFrame from './DialogFrame';
import { isDisclaimerAccepted } from './DisclaimerGate';
import { WORKSPACE_TAB_KEY } from '../workspaceTabs';
import {
  FEATURE_STOPS,
  PRESET_NAMES,
  SWITCHABLE_FEATURES,
} from './FeaturesSection';
import '../styles/Button.scss';
import '../styles/FeaturesWelcome.scss';

/**
 * `owed` until the first launch's choice is answered, then `chosen`;
 * `before` for somebody who used FluidEQ before it asked.
 */
export const FEATURES_CHOSEN_KEY = 'fluideq.featuresChosen';

/**
 * Whether this launch owes the choice. Owed from a first launch until it is
 * answered: a window closed, or reloaded, with the step still open asks
 * again next time. Somebody who has used FluidEQ before (the licence already
 * accepted, or a page remembered, at the first look) keeps everything on as
 * it was and is never asked, so a later licence wording change, which shows
 * that notice again, does not bring this with it.
 */
export const isFeaturesChoiceDue = (): boolean => {
  try {
    const kept = window.localStorage.getItem(FEATURES_CHOSEN_KEY);
    if (kept !== null) {
      return kept === 'owed';
    }
    const isUsedBefore =
      isDisclaimerAccepted() ||
      window.localStorage.getItem(WORKSPACE_TAB_KEY) !== null;
    window.localStorage.setItem(
      FEATURES_CHOSEN_KEY,
      isUsedBefore ? 'before' : 'owed',
    );
    return !isUsedBefore;
  } catch {
    // No storage to remember an answer in: asking every launch would be
    // worse than never asking, and the menu has the switches.
    return false;
  }
};

const markChosen = () => {
  try {
    window.localStorage.setItem(FEATURES_CHOSEN_KEY, 'chosen');
  } catch {
    // Asked again next launch, the honest outcome of a write refused.
  }
};

const PRESET_SAYS: Record<TFeaturePreset, TranslationKey> = {
  everything: 'features.welcome.says.everything',
  audio: 'features.welcome.says.audio',
  headphone: 'features.welcome.says.headphone',
};

/**
 * A preset as a card: its name, what it keeps in words, and the bar's own
 * glyphs for every part, lit where it stays and faint where it goes, so the
 * three compare at a glance.
 */
const PresetCard = ({ preset }: { preset: TFeaturePreset }) => {
  const { t } = useTranslation();
  const off = useFeaturesOff();
  const isChosen = presetOfFeatures(off) === preset;
  const goes = PRESET_FEATURES_OFF[preset];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isChosen}
      className={`features-welcome__card${isChosen ? ' is-chosen' : ''}`}
      onClick={() => setFeaturesOff(goes)}
    >
      <span className="features-welcome__radio" aria-hidden="true" />
      <span className="features-welcome__card-name">
        {t(PRESET_NAMES[preset])}
      </span>
      <span className="features-welcome__card-says">
        {t(PRESET_SAYS[preset])}
      </span>
      <span className="features-welcome__glyphs" aria-hidden="true">
        <span className="features-welcome__glyph is-fixed">
          <MenuIcon name="layout" />
        </span>
        {SWITCHABLE_FEATURES.map((feature) => (
          <span
            key={feature}
            className={`features-welcome__glyph${goes.includes(feature) ? ' is-out' : ''}`}
          >
            <MenuIcon name={WORKSPACE_PLACES[feature].icon} />
          </span>
        ))}
      </span>
    </button>
  );
};

const EachRow = ({ feature }: { feature: TFeature }) => {
  const { t } = useTranslation();
  const id = useId();
  const off = useFeaturesOff();
  const isOn = !off.includes(feature);
  const { icon, label } = WORKSPACE_PLACES[feature];
  return (
    <div className={`features-welcome__row${isOn ? '' : ' is-off'}`}>
      <MenuIcon name={icon} />
      <label htmlFor={id}>
        <span className="features-welcome__row-name">{t(label)}</span>
        <span className="features-welcome__row-stops">
          {isOn ? t(FEATURE_STOPS[feature]) : t('features.offFree')}
        </span>
      </label>
      <Switch
        id={id}
        isOn={isOn}
        isDisabled={false}
        handleToggle={() => setFeaturesOff(withFeature(off, feature, !isOn))}
        ariaLabel={t(label)}
      />
    </div>
  );
};

/**
 * The first launch's second question, straight after the licence notice
 * (Ivan's pick 2 of the options sheet, 2026-12-15): what FluidEQ is for on
 * this computer. The three presets as cards, Everything chosen, and every
 * part's switch one press away. A choice takes effect as it is made, so
 * Start only closes it; the main menu's Features column keeps the switches
 * afterwards.
 */
const FeaturesWelcome = ({ onDone }: { onDone: () => void }) => {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [isEachOpen, setEachOpen] = useState(false);
  useFocusLock(dialogRef, true);
  return (
    <div className="features-welcome-backdrop" role="presentation">
      <DialogFrame
        ref={dialogRef}
        className="features-welcome"
        tabIndex={-1}
        icon={<MenuIcon name="viewGrid" />}
        eyebrow={t('features.welcome.eyebrow', { product: PRODUCT_NAME })}
        title={t('features.welcome.title')}
        titleId="features-welcome-title"
        rail={
          <p className="dialog-frame__rail-text">
            {t('features.welcome.body')}
          </p>
        }
        footer={
          <div className="dialog-frame__actions">
            <button
              type="button"
              className="button small"
              onClick={() => {
                markChosen();
                onDone();
              }}
            >
              {t('features.welcome.start')}
            </button>
          </div>
        }
      >
        <div className="features-welcome__body">
          <div
            className="features-welcome__cards"
            role="radiogroup"
            aria-label={t('features.title')}
          >
            {FEATURE_PRESETS.map((preset) => (
              <PresetCard key={preset} preset={preset} />
            ))}
          </div>
          <button
            type="button"
            className={`features-welcome__each-key${isEachOpen ? ' is-open' : ''}`}
            aria-expanded={isEachOpen}
            onClick={() => setEachOpen((open) => !open)}
          >
            <Chevron className="features-welcome__each-chevron" />
            {t('features.welcome.each')}
          </button>
          {isEachOpen && (
            <div className="features-welcome__each">
              {SWITCHABLE_FEATURES.map((feature) => (
                <EachRow key={feature} feature={feature} />
              ))}
            </div>
          )}
        </div>
      </DialogFrame>
    </div>
  );
};

export default FeaturesWelcome;
