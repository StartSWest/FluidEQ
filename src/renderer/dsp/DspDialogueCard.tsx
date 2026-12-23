/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IDialogueSettings } from '../../common/dsp/dialogueStage';
import { engineRunsDialogue } from '../../common/engineHealth';
import DeviceNotice from '../device/DeviceNotice';
import { DeviceHand } from '../device/deviceStage';
import { requestEngineUpdate } from '../utils/engineUpdateRequest';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import Switch from '../widgets/Switch';
import type { IDspVoiceModelState } from './DspDenoiseCard';
import { ProcessorCard } from './DspControls';
import DspDialogueBar from './DspDialogueBar';
import DspDialogueControls from './DspDialogueControls';

interface IDspDialogueCardProps {
  dialogue: IDialogueSettings;
  /** The voice model's download, shared with the Voice module's. */
  model: IDspVoiceModelState;
  onDownloadModel: () => void;
  onCancelModel: () => void;
  onPatch: (next: IDialogueSettings) => void;
  onCommit: () => void;
  onToggle: () => void;
}

/**
 * DIALOGUE (Ivan, 2026-12-20: "que el volumen alto de los efectos y
 * explosiones nunca tape la voz y los diálogos"): a stage of the rack after
 * the De-esser, with its profiles, Reset and switch as every stage has them,
 * a picture of what its dials do to a scene, its two dials, and the voice
 * model's switch with the model's download beside it.
 *
 * An engine installed before the stage plays the rest of the rack without
 * it (`lineForEngine`), so the page says so and offers the update.
 */
const DspDialogueCard = ({
  dialogue,
  model,
  onDownloadModel,
  onCancelModel,
  onPatch,
  onCommit,
  onToggle,
}: IDspDialogueCardProps) => {
  const { t } = useTranslation();
  const status = useKnownAudioEngineStatus();
  const isHeard =
    status?.engine !== 'fluid' || engineRunsDialogue(status.fluid?.dllVersion);
  const isOff = !dialogue.enabled || !isHeard;
  const edit = (next: Partial<IDialogueSettings>) =>
    onPatch({ ...dialogue, ...next, presetId: '' });

  return (
    <ProcessorCard
      id="dsp-dialogue"
      titleKey="dsp.dialogue.title"
      isEnabled={dialogue.enabled}
      onToggle={onToggle}
      toolbar={
        <DspDialogueBar
          dialogue={dialogue}
          onChange={onPatch}
          onCommit={onCommit}
        />
      }
      beforePower={
        <div
          className="dsp-monitor-isolate"
          title={t('dsp.dialogue.isolateHint')}
        >
          <span
            className={`dsp-monitor-isolate-label${
              dialogue.isolate ? ' is-on' : ''
            }`}
            aria-hidden="true"
          >
            {t('dsp.dialogue.isolate')}
          </span>
          <DeviceHand
            id="stage.isolate"
            control={{
              value: dialogue.isolate,
              text: { off: !dialogue.enabled },
            }}
          >
            <Switch
              id="dsp-dialogue-isolate"
              isOn={dialogue.isolate}
              isDisabled={!dialogue.enabled}
              handleToggle={() => {
                // Listening to the stage is not editing it: the profile keeps
                // its name.
                onPatch({ ...dialogue, isolate: !dialogue.isolate });
                onCommit();
              }}
              ariaLabel={t('dsp.dialogue.isolate')}
            />
          </DeviceHand>
        </div>
      }
    >
      {isHeard ? null : (
        <DeviceNotice>
          <div className="dsp-footsteps-engine">
            <p>{t('dsp.dialogue.engineOld')}</p>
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
      <DspDialogueControls
        dialogue={dialogue}
        model={model}
        isOff={isOff}
        onEdit={edit}
        onCommit={onCommit}
        onDownloadModel={onDownloadModel}
        onCancelModel={onCancelModel}
      />
    </ProcessorCard>
  );
};

export default DspDialogueCard;
