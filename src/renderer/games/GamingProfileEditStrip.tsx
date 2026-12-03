/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import EditSessionStrip from '../eq/ownPresets/EditSessionStrip';
import { usePresetEditSession } from '../eq/ownPresets/presetEditSession';
import { useTranslation } from '../utils/I18nContext';
import useGamingProfileEdit from './useGamingProfileEdit';

/**
 * The violet bar over the Gaming Lab's rail while a copy of a Gaming profile
 * is open on this game (frame 5 of the approved "One Curve filter" mockup):
 * the preset copy's bar, saving a profile. A preset left open on the DSP page
 * shows nothing here, and this bar nothing there.
 */
const GamingProfileEditStrip = ({ gameId }: { gameId: string }) => {
  const { t } = useTranslation();
  const session = usePresetEditSession();
  const { discard, save, isBusy } = useGamingProfileEdit();
  if (session?.gaming?.gameId !== gameId) {
    return null;
  }
  return (
    <EditSessionStrip
      session={session}
      saveLabel={t('gaming.edit.save')}
      isBusy={isBusy}
      onDiscard={() => {
        discard().catch(() => undefined);
      }}
      onSave={() => {
        save().catch(() => undefined);
      }}
    />
  );
};

export default GamingProfileEditStrip;
