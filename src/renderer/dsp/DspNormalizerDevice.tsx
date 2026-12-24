/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import {
  DSP_DEFAULTS,
  type IInputNormalizerSettings,
} from '../../common/dsp/chain';
import {
  DeviceHand,
  useDeviceControl,
  useDeviceDesk,
  useDeviceReader,
  useDeviceTrack,
  useIsDevice,
} from '../device/deviceStage';
import startNormalizerReader from '../device/readers/normalizer';
import { useTranslation } from '../utils/I18nContext';
import useHeldValue from '../utils/useHeldValue';
import Knob from '../widgets/Knob';
import {
  normalizerGainBreakdown,
  type TNormalizerLimit,
} from './inputNormalizer';
import type { IDspInputAnalysisState } from './store';

/** The two dials of the page, which a device's wheel turns as well. */
export const NORMALIZER_DIALS = {
  target: { min: -24, max: -5, step: 0.5, unit: 'LUFS' },
  ceiling: { min: -12, max: -0.1, step: 0.1, unit: 'dBTP' },
} as const;

/** The numbers a device knows these by (`needs.readings`). */
const FILE_STATUS = {
  idle: 0,
  analyzing: 1,
  ready: 2,
  unavailable: 3,
} as const;
const FILE_LIMIT = {
  none: 0,
  ceiling: 1,
  maxGain: 2,
  minGain: 3,
  gate: 4,
} as const satisfies Record<TNormalizerLimit, number>;

interface IProps {
  isLive: boolean;
  normalizer: IInputNormalizerSettings;
  analysisState: IDspInputAnalysisState;
  onPatch: (next: IInputNormalizerSettings) => void;
  onCommit: () => void;
}

/**
 * What a device is told of the Library file that plays, whole. A control's
 * value and not a reading: only a control that says something new has the
 * still part of a device's picture drawn again, and a file changes its words.
 */
const fileOf = (
  normalizer: IInputNormalizerSettings,
  { status, analysis }: IDspInputAnalysisState,
) => {
  const gain = normalizerGainBreakdown(normalizer, analysis);
  return {
    // Measured on an earlier play, and shown by the page as it stands.
    fileStatus: FILE_STATUS[status === 'idle' && analysis ? 'ready' : status],
    filePeak: analysis?.truePeakDbtp ?? NaN,
    fileForeground: analysis?.maxShortTermLufs ?? NaN,
    fileIntegrated: analysis?.integratedLufs ?? NaN,
    fileLimit: FILE_LIMIT[gain.limitedBy],
    fileAsked: gain.requestedDb,
  };
};

/**
 * One wheel for both values, where a device has it (the receiver's): it turns
 * the one the mode in force obeys.
 */
const DeviceWheel = ({
  normalizer,
  onPatch,
  onCommit,
}: Pick<IProps, 'normalizer' | 'onPatch' | 'onCommit'>) => {
  const { t } = useTranslation();
  const desk = useDeviceDesk();
  const isCeiling = normalizer.mode === 'truePeak';
  const { min, max, step, unit } =
    NORMALIZER_DIALS[isCeiling ? 'ceiling' : 'target'];
  const slot = useDeviceTrack('mode.wheel', min, max);
  const field = isCeiling ? 'truePeakDbtp' : 'targetLufs';
  const { value, change } = useHeldValue(normalizer[field], (next) =>
    onPatch({ ...normalizer, [field]: next }),
  );
  if (!desk?.placeOf('mode.wheel')) {
    return undefined;
  }
  return (
    <DeviceHand id="mode.wheel">
      {/* Not a control itself: where the knob's gesture is seen to end, as in
          `LabelledKnob`, whose places are the page's own dials only. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div className="labelled-knob" onPointerUp={onCommit} onKeyUp={onCommit}>
        <Knob
          name={t(
            isCeiling ? 'dsp.normalizer.ceiling' : 'dsp.normalizer.target',
          )}
          value={value}
          min={min}
          max={max}
          step={step}
          unit={unit}
          defaultValue={DSP_DEFAULTS.normalizer[field]}
          isDisabled={normalizer.mode === 'off'}
          sweep={slot.sweep}
          handleChange={async (next: number) => change(next)}
        />
      </div>
    </DeviceHand>
  );
};

/**
 * The Normalizer where a theme's device draws the page: its readings, what no
 * control on the page says of itself (the mode in force, the file that plays),
 * and the wheel only a device has. Nothing on a page with no device.
 */
const DspNormalizerDevice = ({
  isLive,
  normalizer,
  analysisState,
  onPatch,
  onCommit,
}: IProps) => {
  useDeviceReader(startNormalizerReader);
  useDeviceControl('mode.kind', { value: normalizer.mode });
  useDeviceControl('mode.source', {
    value: isLive ? 'live' : fileOf(normalizer, analysisState),
  });
  return (
    <DeviceWheel
      normalizer={normalizer}
      onPatch={onPatch}
      onCommit={onCommit}
    />
  );
};

/** The page's own meters and figures, which a device draws its own way. */
export const OwnReadouts = ({ children }: { children: ReactNode }) =>
  useIsDevice() ? undefined : children;

export default DspNormalizerDevice;
