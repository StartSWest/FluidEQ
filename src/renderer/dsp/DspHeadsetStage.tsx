/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import EqPresetsPanel from '../EqPresetsPanel';
import ActiveLayerChips from '../components/ActiveLayerChips';
import useActiveLayers from '../components/useActiveLayers';
import DevicePicture from '../device/DevicePicture';
import { DeviceOnly } from '../device/deviceStage';
import startHeadsetReader from '../device/readers/headset';
import { ProcessorCard } from './DspControls';
import HeadsetHands from './headset/HeadsetHands';
import useHeadsetSwitch from './useHeadsetSwitch';

/**
 * The headphone correction page, on the DSP page and in the Gaming Lab:
 * which correction plays under the curve, if any (Ivan, 2026-12-13: "I think you removed the headset
 * correction feature that we used to have for choosing if he wants to set
 * the curve or not", "add a new headset correction filter").
 *
 * The correction playing now is the EQ page's own chip, with its switch,
 * its strength and its × to take it away; under it, the EQ page's library,
 * My curves and the headphones' corrections, to choose one. All of it works
 * on the sound playing: the listener's own on the DSP page, the game's copy
 * in the Lab, where a pick is saved into the game's sound alone.
 *
 * A stage's card like every other (Ivan, 2026-12-16, every stage dressed
 * alike under a theme): its name on the skin's plate, its sentence, and the
 * switch the rail's row has, which turns the correction on and off and is
 * held while none is chosen.
 *
 * On a theme's device the same library stands behind the drawing: its list
 * and its search field are seen where the device drew them, its buttons are
 * laid over their drawings, and the chip gives way to `HeadsetHands`.
 */
const DspHeadsetStage = ({ isGame = false }: { isGame?: boolean }) => {
  const headset = useHeadsetSwitch();
  const active = useActiveLayers();
  const correction = {
    ...active,
    layers: active.layers.filter(({ key }) => key === 'headphone'),
  };
  const hasCorrection = correction.layers.length > 0;
  let note: TranslationKey = isGame
    ? 'gaming.headset.none'
    : 'dsp.headset.none';
  if (hasCorrection) {
    note = isGame ? 'gaming.headset.playing' : 'dsp.headset.playing';
  }
  return (
    <ProcessorCard
      titleKey="gaming.stage.headset"
      descriptionKey={note}
      id={isGame ? 'gaming-headset' : 'dsp-headset'}
      isEnabled={headset.isOn}
      isPowerDisabled={!headset.hasCorrection}
      onToggle={headset.toggle}
    >
      <DevicePicture read={startHeadsetReader}>
        <div className="gaming-headset">
          {hasCorrection && (
            <div className="active-layers__menu gaming-headset__chip">
              <ActiveLayerChips active={correction} />
            </div>
          )}
          <EqPresetsPanel />
        </div>
      </DevicePicture>
      <DeviceOnly>
        <HeadsetHands active={correction} />
        <EqPresetsPanel />
      </DeviceOnly>
    </ProcessorCard>
  );
};

export default DspHeadsetStage;
