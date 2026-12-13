/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import EqPresetsPanel from '../EqPresetsPanel';
import ActiveLayerChips from '../components/ActiveLayerChips';
import { useTranslation } from '../utils/I18nContext';
import useHeadsetSwitch from './useHeadsetSwitch';

/**
 * The Gaming Lab's headphone correction: which one plays under this game's
 * curve, if any (Ivan, 2026-12-13: "I think you removed the headset
 * correction feature that we used to have for choosing if he wants to set
 * the curve or not", "add a new headset correction filter").
 *
 * The correction playing now is the EQ page's own chip, with its switch,
 * its strength and its × to take it away; under it, the EQ page's library,
 * My curves and the headphones' corrections, to choose one. All of it works
 * on the sound playing, which here is the game's copy: a pick is saved into
 * the game's sound and leaves the listener's own alone.
 */
const GamingHeadsetStage = () => {
  const { t } = useTranslation();
  const headset = useHeadsetSwitch();
  const correction = {
    ...headset.active,
    layers: headset.active.layers.filter(({ key }) => key === 'headphone'),
  };
  return (
    <div className="gaming-headset">
      <p className="gaming-headset__note">
        {t(
          headset.hasCorrection
            ? 'gaming.headset.playing'
            : 'gaming.headset.none',
        )}
      </p>
      {headset.hasCorrection && (
        <div className="active-layers__menu gaming-headset__chip">
          <ActiveLayerChips active={correction} />
        </div>
      )}
      <EqPresetsPanel />
    </div>
  );
};

export default GamingHeadsetStage;
