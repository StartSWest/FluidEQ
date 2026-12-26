/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IKnobEqSettings } from '../../common/dsp/knobEqStage';
import { DeviceHand } from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';

interface IDspKnobEqIsolateProps {
  knobEq: IKnobEqSettings;
  onPatch: (next: IKnobEqSettings) => void;
  onCommit: () => void;
}

/**
 * The knob EQ's Isolate: the labelled switch the EQ, the Exciter and Bass
 * Forge have, in the same place beside the stage's own, in the EQ's own
 * words, because it asks the same question: what this equaliser changes.
 * Through `onPatch` as it stands, so the profile keeps its name: listening
 * to a stage is not editing it.
 *
 * Its own component so that the page's card (`DspKnobEqCard`) and Help's
 * picture of it (`help/live/knobEqFigure`) draw the same switch.
 */
const DspKnobEqIsolate = ({
  knobEq,
  onPatch,
  onCommit,
}: IDspKnobEqIsolateProps) => {
  const { t } = useTranslation();
  return (
    <div
      className="dsp-monitor-isolate"
      title={knobEq.isolate ? t('dsp.eq.isolateOn') : t('dsp.eq.isolateHint')}
    >
      <span
        className={`dsp-monitor-isolate-label${knobEq.isolate ? ' is-on' : ''}`}
        aria-hidden="true"
      >
        {t('dsp.eq.isolate')}
      </span>
      <DeviceHand
        id="stage.isolate"
        control={{ value: knobEq.isolate, text: { off: !knobEq.enabled } }}
      >
        <Switch
          id="dsp-knob-eq-isolate"
          isOn={knobEq.isolate}
          isDisabled={!knobEq.enabled}
          handleToggle={() => {
            onPatch({ ...knobEq, isolate: !knobEq.isolate });
            onCommit();
          }}
          ariaLabel={t('dsp.eq.isolate')}
        />
      </DeviceHand>
    </div>
  );
};

export default DspKnobEqIsolate;
