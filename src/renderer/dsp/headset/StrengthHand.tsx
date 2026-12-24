/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ErrorDescription } from 'common/errors';
import type { TActiveLayers } from '../../components/useActiveLayers';
import { DeviceHand, useDeviceTrack } from '../../device/deviceStage';
import { setHeadphone } from '../../utils/equalizerApi';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { useTranslation } from '../../utils/I18nContext';
import Knob from '../../widgets/Knob';
import useHeldStrength from './useHeldStrength';

const STRENGTH = 'correction.strength';
const FULL = 100;

interface IStrengthHandProps {
  active: TActiveLayers;
  layer: TActiveLayers['layers'][number];
  isDisabled: boolean;
}

/**
 * How much of the correction plays. A component of its own: while it is
 * dragged it is drawn at every step, and nothing beside it is.
 */
const StrengthHand = ({ active, layer, isDisabled }: IStrengthHandProps) => {
  const { t } = useTranslation();
  const { setGlobalError } = useFluidEqLayers();
  const slot = useDeviceTrack(STRENGTH, 0, FULL);
  const { value, change, hold, letGo } = useHeldStrength({
    stored: Math.round((layer.strength ?? 0) * FULL),
    hear: (next) => setHeadphone(next / FULL),
    keep: (next) => active.setStrength(layer, next / FULL),
    onError: (error) => setGlobalError(error as ErrorDescription),
  });
  const label = t('voicing.strength');
  return (
    <DeviceHand
      id={STRENGTH}
      control={{
        value,
        text: {
          label,
          text: `${value}`,
          unit: '%',
          min: 0,
          max: FULL,
          off: isDisabled,
        },
      }}
    >
      {/* Not a control itself: where the knob's gesture is seen to begin and
          to end, as in `LabelledKnob`. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        className="labelled-knob"
        onPointerDownCapture={hold}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onKeyDownCapture={hold}
        onKeyUp={letGo}
        onBlur={({ currentTarget, relatedTarget }) => {
          // From the dial to its own typed box is not letting go.
          if (!currentTarget.contains(relatedTarget)) {
            letGo();
          }
        }}
      >
        <Knob
          name={label}
          value={value}
          min={0}
          max={FULL}
          step={5}
          unit="%"
          defaultValue={FULL}
          isDisabled={isDisabled}
          track={slot.track}
          run={slot.run}
          sweep={slot.sweep}
          isRolled={slot.isRolled}
          handleChange={async (next) => change(next)}
        />
      </div>
    </DeviceHand>
  );
};

export default StrengthHand;
