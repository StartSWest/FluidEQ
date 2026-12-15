/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { withFeature } from '../../../common/features';
import MenuIcon from '../../icons/MenuIcon';
import { setFeaturesOff, useFeaturesOff } from '../../utils/features';
import { useTranslation } from '../../utils/I18nContext';

/**
 * Over a preset's rack while the DSP part is switched off in the main menu
 * (Ivan, 2026-12-15: "make sure when DSP is off to show that and offering to
 * enable that feature and DSP filters to enjoy the full experience"): the
 * rack listed under it is not playing, the curve still is, and one press
 * switches DSP back on, which plays the rack at once.
 */
const DspOffNotice = () => {
  const { t } = useTranslation();
  const off = useFeaturesOff();
  return (
    <div className="preset-notes__dsp-off" role="note">
      <p>
        <MenuIcon name="info" />
        <span>{t('features.dspOff.notes')}</span>
      </p>
      <button
        type="button"
        className="button small"
        onClick={() => setFeaturesOff(withFeature(off, 'dsp', true))}
      >
        {t('features.dspOff.turnOn')}
      </button>
    </div>
  );
};

export default DspOffNotice;
