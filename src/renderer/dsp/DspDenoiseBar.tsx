/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IDenoiseSettings } from '../../common/dsp/chain';
import {
  DENOISE_PRESETS,
  DENOISE_PRESET_GROUPS,
  denoisePresetSettings,
  isDenoisePresetId,
} from '../../common/dsp/denoisePresets';
import { TranslationKey } from '../../common/i18n/en';
import { pickedControl } from '../device/deviceDial';
import { DeviceHand } from '../device/deviceStage';
import VoicingIcon from '../icons/VoicingIcon';
import { useTranslation } from '../utils/I18nContext';
import RichPick, { IRichPickEntry } from '../widgets/RichPick';
import DspBarIcon from './DspBarIcon';
import { denoiseFigures } from './stageFigures';
import useStagePresets from './useStagePresets';
import { scopedGroups, useDspPresetScope } from './presetScope';

interface IDspDenoiseBarProps {
  denoise: IDenoiseSettings;
  onChange: (next: IDenoiseSettings) => void;
  onCommit: () => void;
}

const DspDenoiseBar = ({
  denoise,
  onChange,
  onCommit,
}: IDspDenoiseBarProps) => {
  const { t } = useTranslation();
  const saved = useStagePresets('denoise', denoise, onChange, onCommit);
  const scope = useDspPresetScope();
  const factoryEntries: IRichPickEntry[] = scopedGroups(
    DENOISE_PRESET_GROUPS,
    scope,
  ).flatMap((group) =>
    DENOISE_PRESETS.filter((preset) => preset.group === group).map(
      (preset) => ({
        id: preset.id,
        name: t(preset.labelKey as TranslationKey),
        hint: denoiseFigures(preset.settings, t),
        group,
        icon: (
          <VoicingIcon profileId={preset.id} className="rich-pick__glyph" />
        ),
      }),
    ),
  );
  // Saved profiles first, as the EQ lists its own.
  const entries: IRichPickEntry[] = [...saved.entries, ...factoryEntries];
  const ordered = entries.map((entry) => entry.id);

  const applyPreset = (id: string, enable = true) => {
    if (saved.apply(id)) {
      return;
    }
    if (!isDenoisePresetId(id)) {
      return;
    }
    onChange(denoisePresetSettings(id, enable ? true : denoise.enabled));
    onCommit();
  };

  const step = (direction: -1 | 1) => {
    const current = ordered.indexOf(denoise.presetId);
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
      <div className="dsp-eq-bar dsp-denoise-bar">
        <div className="dsp-eq-preset dsp-eq-preset-first">
          <span className="dsp-eq-preset-label">{t('dsp.eqPreset.label')}</span>
          <DeviceHand
            id="preset.menu"
            control={pickedControl(
              entries,
              denoise.presetId,
              t('dsp.eqPreset.custom'),
            )}
          >
            <RichPick
              entries={entries}
              groupLabel={(group) =>
                saved.savedGroupLabel(group) ??
                (group ? t(`dsp.eqPresetGroup.${group}` as TranslationKey) : '')
              }
              activeId={denoise.presetId}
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
        <div className="dsp-eq-transfer">
          <DeviceHand id="preset.reset">
            <button
              type="button"
              className="button small subtle"
              title={t('dsp.eqPreset.reset')}
              onClick={() => applyPreset('default', false)}
            >
              <DspBarIcon name="reset" />
              {t('dsp.eqPreset.reset')}
            </button>
          </DeviceHand>
          {saved.buttons}
        </div>
      </div>
      {saved.notice}
      {saved.dialog}
    </>
  );
};

export default DspDenoiseBar;
