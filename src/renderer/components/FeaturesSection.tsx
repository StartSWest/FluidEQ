/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { Fragment, useId } from 'react';
import {
  FEATURE_GROUPS,
  FEATURE_PRESETS,
  PRESET_FEATURES_OFF,
  presetOfFeatures,
  withFeature,
  type TFeature,
  type TFeaturePreset,
  type TFeaturesOff,
} from 'common/features';
import type { TranslationKey } from 'common/i18n/en';
import MenuIcon from '../icons/MenuIcon';
import PlaceIcon from '../shell/PlaceIcon';
import { WORKSPACE_PLACES } from '../shell/workspacePlaces';
import {
  setFeaturesOff,
  shownFeatures,
  useFeaturesOff,
} from '../utils/features';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import '../styles/FeaturesSection.scss';

export const PRESET_NAMES: Record<TFeaturePreset, TranslationKey> = {
  everything: 'features.preset.everything',
  player: 'features.preset.player',
  audio: 'features.preset.audio',
  headphone: 'features.preset.headphone',
};

/** Who each preset is for, in one line: under its card, over its row. */
export const PRESET_FOR: Record<TFeaturePreset, TranslationKey> = {
  everything: 'features.presetFor.everything',
  player: 'features.presetFor.player',
  audio: 'features.presetFor.audio',
  headphone: 'features.presetFor.headphone',
};

/** What each part stops when it is off, said under its name or over it. */
export const FEATURE_STOPS: Record<TFeature, TranslationKey> = {
  dsp: 'features.stops.dsp',
  mic: 'features.stops.mic',
  games: 'features.stops.games',
  library: 'features.stops.library',
  karaoke: 'features.stops.karaoke',
  video: 'features.stops.video',
  share: 'features.stops.share',
};

interface IFeaturesFace {
  /** The parts switched off. */
  off: TFeaturesOff;
  /** Asked for another set of parts off. */
  onChange: (next: TFeaturesOff) => void;
}

const FeatureRow = ({
  feature,
  off,
  onChange,
}: IFeaturesFace & { feature: TFeature }) => {
  const { t } = useTranslation();
  const id = useId();
  const isOn = !off.includes(feature);
  const { label } = WORKSPACE_PLACES[feature];
  const name = t(label);
  return (
    <div className="menu-preference" title={t(FEATURE_STOPS[feature])}>
      <PlaceIcon
        place={feature}
        className={`menu-preference__icon features-menu__glyph${isOn ? '' : ' is-off'}`}
      />
      <label
        htmlFor={id}
        className={`menu-preference__label${isOn ? '' : ' features-menu__off'}`}
      >
        {name}
      </label>
      <span className="menu-preference__switch">
        <Switch
          id={id}
          isOn={isOn}
          isDisabled={false}
          handleToggle={() => onChange(withFeature(off, feature, !isOn))}
          ariaLabel={name}
        />
      </span>
    </div>
  );
};

/**
 * The main menu's third column: which parts of FluidEQ run (a GitHub request
 * for switching off what is never used, 2026-12-14; Ivan's pick A of the
 * options sheet, 2026-12-15). The three presets first, as the menu's own
 * radio rows; then a switch for each part, grouped as the bar groups them —
 * the sound, the players, the shared places; then the two that never go off.
 *
 * A switch takes effect as it moves, and the menu stays open: somebody
 * trimming the app flicks several in a row.
 */
export const FeaturesColumn = ({ off, onChange }: IFeaturesFace) => {
  const { t } = useTranslation();
  const chosen = presetOfFeatures(off);
  let group: string | undefined;
  return (
    <div className="actions-menu__column is-look is-features">
      <div
        className="actions-menu__prefs"
        role="group"
        aria-label={t('features.title')}
      >
        <span className="worn-looks__title">{t('features.title')}</span>
        {FEATURE_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            role="menuitemradio"
            aria-checked={chosen === preset}
            title={t(PRESET_FOR[preset])}
            className={`features-menu__preset${chosen === preset ? ' is-chosen' : ''}`}
            onClick={() => onChange(PRESET_FEATURES_OFF[preset])}
          >
            <span className="features-menu__radio" aria-hidden="true" />
            <span className="features-menu__preset-name">
              {t(PRESET_NAMES[preset])}
            </span>
          </button>
        ))}
        {/* A fourth choice that is not pressed but arrived at: lit while
            the switches match no preset. Always drawn, so nothing under it
            moves when a switch stops matching one. No menu role: the
            arrow keys walk only what can be pressed. */}
        <div
          className={`features-menu__preset is-own${chosen === undefined ? ' is-chosen' : ''}`}
        >
          <span className="features-menu__radio" aria-hidden="true" />
          <span className="features-menu__preset-name">
            {t('features.preset.own')}
          </span>
        </div>
        {shownFeatures().map((feature) => {
          const isNewGroup = FEATURE_GROUPS[feature] !== group;
          group = FEATURE_GROUPS[feature];
          return (
            <Fragment key={feature}>
              {isNewGroup && (
                <div className="worn-looks__rule" aria-hidden="true" />
              )}
              <FeatureRow feature={feature} off={off} onChange={onChange} />
            </Fragment>
          );
        })}
        <div className="worn-looks__rule" aria-hidden="true" />
        <div className="menu-preference features-menu__fixed">
          <MenuIcon name="lock" className="menu-preference__icon" />
          <span className="menu-preference__label">{t('features.fixed')}</span>
          <span className="features-menu__always">{t('features.always')}</span>
        </div>
      </div>
    </div>
  );
};

/**
 * The column on this window's own parts: what is switched off, and the
 * switches that change it. What's New draws `FeaturesColumn` on parts of its
 * own choosing, never the listener's.
 */
const FeaturesSection = () => (
  <FeaturesColumn off={useFeaturesOff()} onChange={setFeaturesOff} />
);

export default FeaturesSection;
