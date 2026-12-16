/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import DspCurveStage from '../../dsp/DspCurveStage';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import PresetEditStrip from './PresetEditStrip';
import usePresetEditActions from './usePresetEditActions';

/**
 * A preset's copy opened with the DSP part switched off, in place of the
 * presets on the Preset tab where Edit was pressed: the same violet bar the
 * DSP page wears while a preset is open, with Discard and Save, then a line
 * saying only the curve is edited, then the curve (Ivan, 2026-12-15: "how do
 * we save the change?? no button to save and hide again the curve pane").
 * Save and Discard both close it back into the presets as they were.
 *
 * Browse presets puts it aside without losing anything: the draft keeps
 * playing, the presets come back with its bar over them, and picking one
 * there keeps the draft, parked, for later ("keep the draft but be able to
 * navigate").
 */
const PresetCurveEdit = () => {
  const { t } = useTranslation();
  const { putAside } = usePresetEditActions();

  return (
    <div className="eq-preset-tab__curve-edit">
      <PresetEditStrip />
      <div className="eq-preset-tab__curve-note">
        <MenuIcon name="info" />
        <span role="note">{t('features.dspOff.editing')}</span>
        <button
          type="button"
          className="button small subtle"
          onClick={putAside}
        >
          {t('features.dspOff.browse')}
        </button>
      </div>
      <DspCurveStage id="eq-preset-curve" />
    </div>
  );
};

export default PresetCurveEdit;
