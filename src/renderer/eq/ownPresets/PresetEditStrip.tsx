/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../../utils/I18nContext';
import EditSessionStrip from './EditSessionStrip';
import KeptDraftBar from './KeptDraftBar';
import { usePresetEditSession } from './presetEditSession';
import usePresetEditActions from './usePresetEditActions';

/**
 * What stands over the DSP page while one of the listener's presets is open
 * (Ivan, 2026-11-20, own presets, Direction A): which preset, whether there
 * is anything to keep, and Discard and Save.
 *
 * Over the DSP page alone (2026-12-02, "One Curve filter"): the preset's
 * curve and its rack are both filters on that page's rail, so the strip's
 * Curve | Rack switch, which jumped between the EQ page and this one, went
 * with the EQ page's draft view. A Gaming profile open in the Lab has its
 * own bar there (`GamingProfileEditStrip`) and none here: a copy's bar
 * standing where its copy is not edited was the bug the mockup opened with.
 */
const PresetEditStrip = () => {
  const { t } = useTranslation();
  const session = usePresetEditSession();
  const { discard, save, isBusy } = usePresetEditActions();
  if (!session || session.gaming) {
    return null;
  }
  // Parked by a preset picked over it: the page shows the pick, and the
  // draft waits in its own bar (`KeptDraftBar`).
  if (session.parked) {
    return <KeptDraftBar />;
  }
  return (
    <EditSessionStrip
      session={session}
      saveLabel={t('eq.own.save')}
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

export default PresetEditStrip;
