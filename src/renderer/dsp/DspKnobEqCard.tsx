/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IKnobEqSettings } from '../../common/dsp/knobEqStage';
import { engineRunsKnobEq } from '../../common/engineHealth';
import DeviceNotice from '../device/DeviceNotice';
import { requestEngineUpdate } from '../utils/engineUpdateRequest';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import { ProcessorCard } from './DspControls';
import DspKnobEqBar from './DspKnobEqBar';
import DspKnobEqFace from './DspKnobEqFace';
import DspKnobEqIsolate from './DspKnobEqIsolate';

interface IDspKnobEqCardProps {
  knobEq: IKnobEqSettings;
  onPatch: (next: IKnobEqSettings) => void;
  onCommit: () => void;
  onToggle: () => void;
}

/**
 * THE KNOB EQ (Ivan, 2026-12-11: "an awesome new EQ filter that instead of
 * being parametric it shall use circular knobs"): a stage of the rack right
 * after the Equaliser, with its profiles, Reset and switch as every stage
 * has them, and its plate under them (`DspKnobEqFace`).
 *
 * An engine installed before the stage plays the rest of the rack without
 * it (`lineForEngine`), so the page says so and offers the update, rather
 * than showing knobs that turn nothing.
 */
const DspKnobEqCard = ({
  knobEq,
  onPatch,
  onCommit,
  onToggle,
}: IDspKnobEqCardProps) => {
  const { t } = useTranslation();
  const status = useKnownAudioEngineStatus();
  const isHeard =
    status?.engine !== 'fluid' || engineRunsKnobEq(status.fluid?.dllVersion);

  return (
    <ProcessorCard
      id="dsp-knob-eq"
      titleKey="dsp.knobEq.title"
      isEnabled={knobEq.enabled}
      onToggle={onToggle}
      toolbar={
        <DspKnobEqBar knobEq={knobEq} onChange={onPatch} onCommit={onCommit} />
      }
      beforePower={
        <DspKnobEqIsolate
          knobEq={knobEq}
          onPatch={onPatch}
          onCommit={onCommit}
        />
      }
    >
      {isHeard ? null : (
        <DeviceNotice>
          <div className="dsp-footsteps-engine">
            <p>{t('dsp.knobEq.engineOld')}</p>
            {status?.fluidUpdateReady === true ? (
              <button
                type="button"
                className="button small"
                onClick={requestEngineUpdate}
              >
                {t('engineUpdate.action')}
              </button>
            ) : null}
          </div>
        </DeviceNotice>
      )}
      <DspKnobEqFace knobEq={knobEq} onPatch={onPatch} onCommit={onCommit} />
    </ProcessorCard>
  );
};

export default DspKnobEqCard;
