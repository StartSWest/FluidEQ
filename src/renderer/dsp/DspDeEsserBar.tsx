/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IDeEsserSettings } from '../../common/dsp/deEsser';
import {
  DE_ESSER_PRESET_GROUPS,
  TDeEsserPresetGroup,
} from '../../common/dsp/deEsserPresets';
import { DE_ESSER_CATALOGUE } from '../../common/dsp/stageCatalogues';
import { TranslationKey } from '../../common/i18n/en';
import { pickedControl } from '../device/deviceDial';
import { DeviceHand } from '../device/deviceStage';
import VoicingIcon from '../icons/VoicingIcon';
import { useTranslation } from '../utils/I18nContext';
import RichPick, { IRichPickEntry } from '../widgets/RichPick';
import DspBarIcon from './DspBarIcon';
import { deEsserFigures } from './stageFigures';
import useStagePresets from './useStagePresets';
import { scopedGroups, useDspPresetScope } from './presetScope';

interface IDspDeEsserBarProps {
  deEsser: IDeEsserSettings;
  onChange: (next: IDeEsserSettings) => void;
  onCommit: () => void;
}

/** Written out whole: the dead-keys guard reads keys, not templates. */
const GROUP_KEYS: Record<TDeEsserPresetGroup, TranslationKey> = {
  music: 'dsp.deEsserPresetGroup.music',
  speech: 'dsp.deEsserPresetGroup.speech',
  genre: 'dsp.eqPresetGroup.genre',
  gaming: 'dsp.deEsserPresetGroup.gaming',
  mic: 'dsp.eqPresetGroup.mic',
};

const isGroup = (group: string | undefined): group is TDeEsserPresetGroup =>
  (DE_ESSER_PRESET_GROUPS as readonly string[]).includes(group ?? '');

/**
 * Processor-local profiles, on the same picker as every other stage.
 *
 * Choosing one starts the stage as well as loading its sound; the chains
 * that set this stage decide for themselves whether it runs.
 */
const DspDeEsserBar = ({
  deEsser,
  onChange,
  onCommit,
}: IDspDeEsserBarProps) => {
  const { t } = useTranslation();
  const saved = useStagePresets('deEsser', deEsser, onChange, onCommit);

  const scope = useDspPresetScope();
  const factoryEntries: IRichPickEntry[] = scopedGroups(
    DE_ESSER_PRESET_GROUPS,
    scope,
  ).flatMap((group) =>
    DE_ESSER_CATALOGUE.profiles
      .filter((preset) => preset.group === group)
      .map((preset) => ({
        id: preset.id,
        name: t(preset.labelKey as TranslationKey),
        hint: deEsserFigures(preset.settings, t),
        group,
        icon: <VoicingIcon className="rich-pick__glyph" />,
      })),
  );
  // Saved profiles first, as the EQ lists its own.
  const entries: IRichPickEntry[] = [...saved.entries, ...factoryEntries];
  const ordered = entries.map((entry) => entry.id);

  const applyPreset = (id: string, enable = true) => {
    if (saved.apply(id)) {
      return;
    }
    const next = DE_ESSER_CATALOGUE.settings(
      id,
      enable ? true : deEsser.enabled,
    );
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
    const current = ordered.indexOf(deEsser.presetId);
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
      <div className="dsp-eq-bar dsp-de-esser-bar">
        <div className="dsp-eq-preset dsp-eq-preset-first">
          <span className="dsp-eq-preset-label">{t('dsp.eqPreset.label')}</span>
          <DeviceHand
            id="preset.menu"
            control={pickedControl(
              entries,
              deEsser.presetId,
              t('dsp.eqPreset.custom'),
            )}
          >
            <RichPick
              entries={entries}
              groupLabel={(group) =>
                saved.savedGroupLabel(group) ??
                (isGroup(group) ? t(GROUP_KEYS[group]) : '')
              }
              activeId={deEsser.presetId}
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

        {/* Reset goes to Vocal music, which is the stage's own defaults: the
            sound switching the stage on gives. It keeps the switch as it is. */}
        <div className="dsp-eq-transfer">
          <DeviceHand id="preset.reset">
            <button
              type="button"
              className="button small subtle"
              title={t('dsp.eqPreset.reset')}
              onClick={() => applyPreset('vocalMusic', false)}
            >
              <DspBarIcon name="reset" />
              {t('dsp.eqPreset.reset')}
            </button>
          </DeviceHand>
          {saved.buttons}
        </div>
      </div>

      <p className="dsp-de-esser-note">{t('dsp.deEsser.description')}</p>

      {saved.notice}

      {saved.dialog}
    </>
  );
};

export default DspDeEsserBar;
