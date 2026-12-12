/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IKnobEqSettings } from '../../common/dsp/knobEqStage';
import { engineRunsKnobEq } from '../../common/engineHealth';
import { requestEngineUpdate } from '../utils/engineUpdateRequest';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import Switch from '../widgets/Switch';
import { ProcessorCard } from './DspControls';
import DspKnobEqBar from './DspKnobEqBar';
import DspKnobEqFace from './DspKnobEqFace';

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
        /* The labelled switch the EQ, the Exciter and Bass Forge have, in the
           same place, in the EQ's own words: it is the same question, what
           this equaliser changes. Through `onPatch` as it stands, so the
           profile keeps its name: listening to a stage is not editing it. */
        <div
          className="dsp-monitor-isolate"
          title={
            knobEq.isolate ? t('dsp.eq.isolateOn') : t('dsp.eq.isolateHint')
          }
        >
          <span
            className={`dsp-monitor-isolate-label${
              knobEq.isolate ? ' is-on' : ''
            }`}
            aria-hidden="true"
          >
            {t('dsp.eq.isolate')}
          </span>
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
        </div>
      }
    >
      {isHeard ? null : (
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
      )}
      <DspKnobEqFace knobEq={knobEq} onPatch={onPatch} onCommit={onCommit} />
    </ProcessorCard>
  );
};

export default DspKnobEqCard;
