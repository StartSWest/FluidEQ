/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import {
  clampDynamicsSettings,
  DYNAMICS_DEFAULTS,
  DYNAMICS_RANGES,
  type IDynamicsBand,
  type IDynamicsSettings,
} from '../../common/dsp/dynamicsStage';
import type { TranslationKey } from '../../common/i18n/en';
import type { IDeviceControl } from '../device/deviceDesk';
import {
  DeviceHand,
  useDeviceControl,
  useDeviceDesk,
  useDeviceDrag,
  useDeviceReader,
  useDeviceTrack,
} from '../device/deviceStage';
import startDynamicsReader, {
  DYNAMICS_BAND_IDS,
} from '../device/readers/dynamics';
import { useTranslation } from '../utils/I18nContext';
import useHeldValue from '../utils/useHeldValue';
import Knob from '../widgets/Knob';
import { DYNAMICS_BAND_META } from './DspDynamicsBand';
import DspDynamicsCell from './DspDynamicsCell';
import { bandHolds, bandLifts } from './dynamicsCurve';
import type { IDynamicsBus } from './useDynamicsLive';

/**
 * Dynamics' three bands where a theme's device draws the page: the readings
 * it is given, the curves worked on its own picture, and the fifteen values
 * laid where it wrote them. The timing's dials and the bar find their places
 * by themselves (`LabelledKnob`, `DspDynamicsBar`).
 */

type TBandId = (typeof DYNAMICS_BAND_IDS)[number];

interface IField {
  /** The device's name for it, after its band's. */
  id: string;
  field: keyof IDynamicsBand;
  side: TranslationKey;
  name: TranslationKey;
  unit: string;
  step: number;
  acts: (band: IDynamicsBand) => boolean;
}

const LIFT = { side: 'dsp.dynamics.lift', acts: bandLifts } as const;
const HOLD = { side: 'dsp.dynamics.hold', acts: bandHolds } as const;

/** The table's five values (`DspDynamicsValues`), by the device's names. */
const FIELDS: readonly IField[] = [
  {
    ...LIFT,
    id: 'liftStart',
    field: 'upThresholdDb',
    name: 'dsp.dynamics.upThreshold',
    unit: 'dB',
    step: 1,
  },
  {
    ...LIFT,
    id: 'liftRatio',
    field: 'upRatio',
    name: 'dsp.dynamics.upRatio',
    unit: ':1',
    step: 0.1,
  },
  {
    ...LIFT,
    id: 'liftMost',
    field: 'upMaxDb',
    name: 'dsp.dynamics.upMax',
    unit: 'dB',
    step: 0.5,
  },
  {
    ...HOLD,
    id: 'holdStart',
    field: 'downThresholdDb',
    name: 'dsp.dynamics.downThreshold',
    unit: 'dB',
    step: 1,
  },
  {
    ...HOLD,
    id: 'holdRatio',
    field: 'downRatio',
    name: 'dsp.dynamics.downRatio',
    unit: ':1',
    step: 0.1,
  },
];

interface IValueProps {
  bandId: TBandId;
  bandName: string;
  band: IDynamicsBand;
  spec: IField;
  /** The value before any profile: where Ctrl+click takes a dial. */
  rest: number;
  isDisabled: boolean;
  onValue: (next: number) => void;
  onCommit: () => void;
}

/**
 * One value of a band: typed where the device wrote it in a window, turned or
 * slid where it drew a knob or a fader for it.
 */
const DeviceValue = ({
  bandId,
  bandName,
  band,
  spec,
  rest,
  isDisabled,
  onValue,
  onCommit,
}: IValueProps) => {
  const { t } = useTranslation();
  const desk = useDeviceDesk();
  const id = `${bandId}.${spec.id}`;
  const { min, max } = DYNAMICS_RANGES[spec.field];
  const slot = useDeviceTrack(id, min, max);
  const { value, change } = useHeldValue(band[spec.field], onValue);
  const label = `${bandName} · ${t(spec.side)} · ${t(spec.name)}`;
  const control: IDeviceControl = {
    value,
    text: { label, unit: spec.unit, min, max, off: isDisabled },
  };
  const kind = desk?.placeOf(id)?.kind;
  if (kind === 'turn' || kind === 'slide') {
    return (
      <DeviceHand id={id} control={control}>
        {/* Not a control itself: where the knob's gesture is seen to end, as
            in `LabelledKnob`, whose places are the page's own dials only. */}
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div
          className="labelled-knob"
          onPointerUp={onCommit}
          onKeyUp={onCommit}
        >
          <Knob
            name={label}
            value={value}
            min={min}
            max={max}
            step={spec.step}
            unit={spec.unit}
            defaultValue={rest}
            isDisabled={isDisabled}
            track={slot.track}
            run={slot.run}
            sweep={slot.sweep}
            isRolled={slot.isRolled}
            handleChange={async (next: number) => change(next)}
          />
        </div>
      </DeviceHand>
    );
  }
  const isWhole = spec.step >= 0.5 && Number.isInteger(value);
  return (
    <DeviceHand id={id} control={control}>
      <DspDynamicsCell
        label={label}
        value={value}
        unit={spec.unit}
        min={min}
        max={max}
        step={spec.step}
        decimals={isWhole ? 0 : 1}
        isIdle={!spec.acts(band)}
        isDisabled={isDisabled}
        onValue={onValue}
        onCommit={onCommit}
      />
    </DeviceHand>
  );
};

/** A point in the hand: whose it is, and its band as it was taken. */
interface IHeldPoint {
  id: string;
  was: IDynamicsBand;
}

interface ICurveProps {
  bandId: TBandId;
  band: IDynamicsBand;
  onDrag: (value: unknown, part: unknown) => void;
  onEnd: () => void;
}

/** One band's curve as the device is told of it, and what a drag on it does. */
const DeviceCurve = ({ bandId, band, onDrag, onEnd }: ICurveProps) => {
  const id = `${bandId}.curve`;
  useDeviceControl(id, { value: band });
  useDeviceDrag(id, { onDrag, onEnd });
  return undefined;
};

interface IProps {
  dynamics: IDynamicsSettings;
  bus: IDynamicsBus;
  onBand: (index: number, next: IDynamicsBand) => void;
  onCommit: () => void;
}

const DspDynamicsDevice = ({ dynamics, bus, onBand, onCommit }: IProps) => {
  const { t } = useTranslation();
  const [held, setHeld] = useState<IHeldPoint>();
  const isDisabled = !dynamics.enabled;
  useDeviceReader(() => startDynamicsReader(bus));
  // Said by the page: the device's own word for what is in the hand is the
  // zone it was taken in, and where three curves lie on one another a zone
  // answers for the points of all three.
  useDeviceControl('curve.held', { value: held });

  /**
   * A point moved on the device's picture. The value comes from a theme's own
   * code, so it is held to the engine's ranges before it is anybody's setting.
   */
  const onDrag = (value: unknown, part: unknown) => {
    const id = (part as { id?: unknown } | null)?.id;
    const index =
      typeof id === 'string'
        ? DYNAMICS_BAND_IDS.findIndex((band) => id.startsWith(`${band}.`))
        : -1;
    if (isDisabled || typeof id !== 'string' || index < 0) {
      return;
    }
    if (held?.id !== id) {
      setHeld({ id, was: dynamics.bands[index] });
    }
    const bands: unknown[] = [...dynamics.bands];
    bands[index] = value;
    onBand(index, clampDynamicsSettings({ ...dynamics, bands }).bands[index]);
  };
  const onEnd = () => {
    setHeld(undefined);
    onCommit();
  };

  return DYNAMICS_BAND_IDS.map((bandId, index) => {
    const band = dynamics.bands[index];
    return (
      <div key={bandId}>
        <DeviceCurve
          bandId={bandId}
          band={band}
          onDrag={onDrag}
          onEnd={onEnd}
        />
        {FIELDS.map((spec) => (
          <DeviceValue
            key={spec.id}
            bandId={bandId}
            bandName={t(DYNAMICS_BAND_META[index].title)}
            band={band}
            spec={spec}
            rest={DYNAMICS_DEFAULTS.bands[index][spec.field]}
            isDisabled={isDisabled}
            onValue={(next) => onBand(index, { ...band, [spec.field]: next })}
            onCommit={onCommit}
          />
        ))}
      </div>
    );
  });
};

export default DspDynamicsDevice;
