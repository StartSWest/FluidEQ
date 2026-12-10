/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { IDspSettings, IEqSettings } from '../../common/dsp/chain';
import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import type { ErrorDescription } from '../../common/errors';
import { isSoundDraftId } from '../../common/soundChat/soundChat';
import { keepSoundPlaying, useSoundChat } from '../soundChat/soundChatStore';
import { useTranslation } from '../utils/I18nContext';
import DspBarIcon from './DspBarIcon';
import DspPresetUpdateDialog from './DspPresetUpdateDialog';
import {
  type IUserDspPreset,
  findUserDspPreset,
  putUserDspPresetAt,
} from './userDspPresets';

interface IDspChainUpdateProps {
  settings: IDspSettings;
  /** The tone that is heard, as Save keeps it. */
  heardCurve: IEqSettings | undefined;
  disabled: boolean;
  /** The preset now holds the sound playing: it is picked, as itself. */
  onUpdated: (saved: IUserDspPreset) => void;
  onError: (error: ErrorDescription) => void;
}

/**
 * Update, in the DSP page's bar: one of the listener's own presets, playing
 * changed - by hand, or as Tune with AI's draft of it - takes the sound that
 * is playing and no longer reads "modified" (Ivan, 2026-12-09: "it will be
 * the final preset default setting after update but this is only for users
 * preset we never override our factory presets"). Drawn only while there is
 * such a preset: a factory one is not theirs to write over, and Save keeps a
 * copy of it. It asks first, because what the preset held is replaced.
 */
export default function DspChainUpdate({
  settings,
  heardCurve,
  disabled,
  onUpdated,
  onError,
}: IDspChainUpdateProps) {
  const { t } = useTranslation();
  const { kept } = useSoundChat();
  const [isAsking, setIsAsking] = useState(false);
  const isDraft = isSoundDraftId(settings.presetId);
  const draftOf = kept?.kind === 'draft' ? kept.profile.tunedFrom : undefined;
  const origin = isDraft ? draftOf : rackModifiedFrom(settings);
  const preset = origin === undefined ? undefined : findUserDspPreset(origin);
  // A source change can disable the rack with the question still open.
  if (isAsking && (disabled || !preset)) {
    setIsAsking(false);
  }
  if (!preset) {
    return null;
  }

  const update = async () => {
    setIsAsking(false);
    try {
      const { modifiedFrom: _from, ...rack } = settings;
      const saved = await putUserDspPresetAt(
        preset.id,
        preset.name,
        { ...rack, presetId: preset.id },
        heardCurve,
      );
      if (isDraft) {
        // The draft is the preset now: nothing of it is left to keep.
        keepSoundPlaying(undefined);
      }
      onUpdated(saved);
    } catch (error) {
      onError(error as ErrorDescription);
    }
  };

  return (
    <>
      <button
        type="button"
        className="button small subtle"
        title={t('dsp.chainUpdate.hint', { name: preset.name })}
        disabled={disabled}
        onClick={() => setIsAsking(true)}
      >
        <DspBarIcon name="revert" />
        {t('dsp.chainUpdate.button')}
      </button>
      {isAsking && (
        <DspPresetUpdateDialog
          name={preset.name}
          onUpdate={() => {
            update().catch(() => undefined);
          }}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  );
}
