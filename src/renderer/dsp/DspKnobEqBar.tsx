/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  IKnobEqPreset,
  KNOB_EQ_PRESET_GROUPS,
} from '../../common/dsp/knobEqPresets';
import {
  IKnobEqSettings,
  KNOB_EQ_DEFAULTS,
  KNOB_EQ_RANGES,
} from '../../common/dsp/knobEqStage';
import { KNOB_EQ_CATALOGUE } from '../../common/dsp/stageCatalogues';
import { TranslationKey } from '../../common/i18n/en';
import { pickedControl } from '../device/deviceDial';
import { DeviceHand } from '../device/deviceStage';
import VoicingIcon from '../icons/VoicingIcon';
import { useTranslation } from '../utils/I18nContext';
import RichPick, { IRichPickEntry } from '../widgets/RichPick';
import DspBarIcon from './DspBarIcon';
import { scopedGroups, useDspPresetScope } from './presetScope';
import useStagePresets from './useStagePresets';

interface IDspKnobEqBarProps {
  knobEq: IKnobEqSettings;
  onChange: (next: IKnobEqSettings) => void;
  onCommit: () => void;
}

const signed = (db: number) => `${db > 0 ? '+' : ''}${db}`;

/**
 * What a profile does, from its own numbers so it cannot go stale: each
 * range's gain, low to high, then how much texture.
 */
const profileHint = (preset: IKnobEqPreset): string => {
  const gains = KNOB_EQ_RANGES.map((range) =>
    signed(preset.settings[range].gainDb),
  ).join(' / ');
  return `${gains} dB · ${Math.round(preset.settings.texture * 100)} %`;
};

/** The knob EQ's profiles on the picker every stage has. */
const DspKnobEqBar = ({ knobEq, onChange, onCommit }: IDspKnobEqBarProps) => {
  const { t } = useTranslation();
  const saved = useStagePresets('knobEq', knobEq, onChange, onCommit);
  const scope = useDspPresetScope();
  const factoryEntries: IRichPickEntry[] = scopedGroups(
    KNOB_EQ_PRESET_GROUPS,
    scope,
  ).flatMap((group) =>
    KNOB_EQ_CATALOGUE.profiles
      .filter((preset) => preset.group === group)
      .map((preset) => ({
        id: preset.id,
        name: t(preset.labelKey as TranslationKey),
        hint: profileHint(preset),
        group,
        icon: (
          <VoicingIcon profileId={preset.id} className="rich-pick__glyph" />
        ),
      })),
  );
  // Saved profiles first, as the EQ lists its own.
  const entries: IRichPickEntry[] = [...saved.entries, ...factoryEntries];
  const ordered = entries.map((entry) => entry.id);

  const applyPreset = (id: string) => {
    if (saved.apply(id)) {
      return;
    }
    const next = KNOB_EQ_CATALOGUE.settings(id, true);
    if (next === undefined) {
      return;
    }
    onChange(next);
    onCommit();
  };

  const step = (direction: -1 | 1) => {
    if (ordered.length === 0) {
      return;
    }
    const current = ordered.indexOf(knobEq.presetId);
    const id =
      current < 0
        ? ordered[direction > 0 ? 0 : ordered.length - 1]
        : ordered[(current + direction + ordered.length) % ordered.length];
    if (id) {
      applyPreset(id);
    }
  };

  return (
    <>
      <div className="dsp-eq-bar dsp-knob-eq-bar">
        <div className="dsp-eq-preset dsp-eq-preset-first">
          <span className="dsp-eq-preset-label">{t('dsp.eqPreset.label')}</span>
          <DeviceHand
            id="preset.menu"
            control={pickedControl(
              entries,
              knobEq.presetId,
              t('dsp.eqPreset.custom'),
            )}
          >
            <RichPick
              entries={entries}
              groupLabel={(group) =>
                saved.savedGroupLabel(group) ??
                (group ? t(`dsp.eqPresetGroup.${group}` as TranslationKey) : '')
              }
              activeId={knobEq.presetId}
              onPick={applyPreset}
              placeholder={t('dsp.eqPreset.custom')}
              placeholderIcon={<VoicingIcon className="rich-pick__glyph" />}
              triggerAriaLabel={t('dsp.eqPreset.label')}
              triggerTitle={t('dsp.eqPreset.label')}
            />
          </DeviceHand>
          <DeviceHand id="preset.prev">
            <button
              type="button"
              className="dsp-eq-step"
              aria-label={t('dsp.eqPreset.previous')}
              title={t('dsp.eqPreset.previous')}
              onClick={() => step(-1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" />
              </svg>
            </button>
          </DeviceHand>
          <DeviceHand id="preset.next">
            <button
              type="button"
              className="dsp-eq-step"
              aria-label={t('dsp.eqPreset.next')}
              title={t('dsp.eqPreset.next')}
              onClick={() => step(1)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </button>
          </DeviceHand>
        </div>

        {/* Reset is every range flat and no texture: the stage doing
            nothing, its switch left as it is. */}
        <div className="dsp-eq-transfer">
          <DeviceHand id="preset.reset">
            <button
              type="button"
              className="button small subtle"
              title={t('dsp.eqPreset.reset')}
              onClick={() => {
                onChange({ ...KNOB_EQ_DEFAULTS, enabled: knobEq.enabled });
                onCommit();
              }}
            >
              <DspBarIcon name="reset" />
              {t('dsp.eqPreset.reset')}
            </button>
          </DeviceHand>
          {saved.buttons}
        </div>
      </div>

      <p className="dsp-dynamics-note">{t('dsp.knobEq.description')}</p>
      {saved.notice}
      {saved.dialog}
    </>
  );
};

export default DspKnobEqBar;
