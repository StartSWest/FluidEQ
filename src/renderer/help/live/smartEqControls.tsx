/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DSP_PRESETS } from 'common/dsp/presets';
import type { TranslationKey } from 'common/i18n';
import VoicingIcon from '../../icons/VoicingIcon';
import { useTranslation } from '../../utils/I18nContext';
import RichPick from '../../widgets/RichPick';
import '../../styles/SmartEq.scss';
import '../../styles/SoundCard.scss';

const nothing = () => undefined;

const RETOUCHES: readonly (readonly [
  TranslationKey,
  TranslationKey,
  TranslationKey,
])[] = [
  [
    'smartPreset.retouch.tone',
    'smartPreset.retouch.warmer',
    'smartPreset.retouch.brighter',
  ],
  [
    'smartPreset.retouch.bass',
    'smartPreset.retouch.lessBass',
    'smartPreset.retouch.moreBass',
  ],
  [
    'smartPreset.retouch.strength',
    'smartPreset.retouch.gentler',
    'smartPreset.retouch.stronger',
  ],
];

/** The style Smart EQ starts from, on its picker. */
const StylePick = () => {
  const { t } = useTranslation();
  return (
    <RichPick
      entries={DSP_PRESETS.filter(({ id }) => id === 'rock').map((preset) => ({
        id: preset.id,
        name: t(preset.labelKey as TranslationKey),
        hint: '',
        group: '',
        icon: (
          <VoicingIcon profileId={preset.id} className="rich-pick__glyph" />
        ),
      }))}
      groupLabel={() => ''}
      activeId="rock"
      onPick={nothing}
      placeholder={t('smartPreset.style.none')}
      triggerAriaLabel={t('smartPreset.style.label')}
      triggerTitle={t('smartPreset.style.hint')}
      placeholderIcon={<VoicingIcon className="rich-pick__glyph" />}
      className="smart-eq__style"
    />
  );
};

/**
 * Smart EQ's card of the style and the retouches, as `SmartEqPane` draws
 * it, for Help's pane and What's New's walk: the pane's own changes the
 * listener's run.
 */
export default function SmartEqControls({
  pressed,
}: {
  /** The retouch on, by its word's key. */
  pressed?: TranslationKey;
}) {
  const { t } = useTranslation();
  return (
    <div className="sound-card smart-eq__controls">
      <div className="smart-eq__row">
        <span className="smart-eq__label">{t('smartPreset.style.label')}</span>
        <StylePick />
        <small>{t('smartPreset.style.fromTags')}</small>
      </div>
      {RETOUCHES.map(([label, ...options]) => (
        <div key={label} className="smart-eq__row help-live-tune__retouch">
          <span className="smart-eq__label">{t(label)}</span>
          <div className="segmented">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                className={`segmented__option${option === pressed ? ' is-selected' : ''}`}
              >
                {t(option)}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="smart-eq__status">
        <small>{t('smartPreset.retouch.note')}</small>
      </div>
    </div>
  );
}
