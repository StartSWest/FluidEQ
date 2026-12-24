/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DIALOGUE_PRESET_GROUPS,
  IDialoguePreset,
} from '../../common/dsp/dialoguePresets';
import {
  DIALOGUE_DEFAULTS,
  dialogueHeadroomDb,
  dialogueRoomDb,
  IDialogueSettings,
} from '../../common/dsp/dialogueStage';
import { DIALOGUE_CATALOGUE } from '../../common/dsp/stageCatalogues';
import { TranslationKey } from '../../common/i18n/en';
import { pickedControl } from '../device/deviceDial';
import { DeviceHand } from '../device/deviceStage';
import VoicingIcon from '../icons/VoicingIcon';
import { useTranslation } from '../utils/I18nContext';
import RichPick, { IRichPickEntry } from '../widgets/RichPick';
import DspBarIcon from './DspBarIcon';
import { scopedGroups, useDspPresetScope } from './presetScope';
import useStagePresets from './useStagePresets';

interface IDspDialogueBarProps {
  dialogue: IDialogueSettings;
  onChange: (next: IDialogueSettings) => void;
  onCommit: () => void;
}

/**
 * What a profile does, from its own numbers so it cannot go stale: how far
 * the rest steps back while a voice speaks, then how far over the voices
 * the loud moments may stand.
 */
const profileHint = (preset: IDialoguePreset): string =>
  `−${dialogueRoomDb(preset.settings.clarity, false).toFixed(1)} dB · +${dialogueHeadroomDb(
    preset.settings.guard,
  ).toFixed(1)} dB`;

/** Dialogue's profiles on the picker every stage has. */
const DspDialogueBar = ({
  dialogue,
  onChange,
  onCommit,
}: IDspDialogueBarProps) => {
  const { t } = useTranslation();
  const saved = useStagePresets('dialogue', dialogue, onChange, onCommit);
  const scope = useDspPresetScope();
  const factoryEntries: IRichPickEntry[] = scopedGroups(
    DIALOGUE_PRESET_GROUPS,
    scope,
  ).flatMap((group) =>
    DIALOGUE_CATALOGUE.profiles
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
    const next = DIALOGUE_CATALOGUE.settings(id, true);
    if (next === undefined) {
      return;
    }
    // A factory profile leaves the voice model off, as every factory pick
    // leaves off what costs processor time (Ivan, 2026-10-17).
    onChange(next);
    onCommit();
  };

  const step = (direction: -1 | 1) => {
    if (ordered.length === 0) {
      return;
    }
    const current = ordered.indexOf(dialogue.presetId);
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
      <div className="dsp-eq-bar dsp-dialogue-bar">
        <div className="dsp-eq-preset dsp-eq-preset-first">
          <span className="dsp-eq-preset-label">{t('dsp.eqPreset.label')}</span>
          <DeviceHand
            id="preset.menu"
            control={pickedControl(
              entries,
              dialogue.presetId,
              t('dsp.eqPreset.custom'),
            )}
          >
            <RichPick
              entries={entries}
              groupLabel={(group) =>
                saved.savedGroupLabel(group) ??
                (group ? t(`dsp.eqPresetGroup.${group}` as TranslationKey) : '')
              }
              activeId={dialogue.presetId}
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

        {/* Reset is the Movie profile, the stage's switch left as it is and
            the voice model off, as a factory pick leaves it. */}
        <div className="dsp-eq-transfer">
          <DeviceHand id="preset.reset">
            <button
              type="button"
              className="button small subtle"
              title={t('dsp.eqPreset.reset')}
              onClick={() => {
                onChange({ ...DIALOGUE_DEFAULTS, enabled: dialogue.enabled });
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

      <p className="dsp-dynamics-note">{t('dsp.dialogue.description')}</p>
      {saved.notice}
      {saved.dialog}
    </>
  );
};

export default DspDialogueBar;
