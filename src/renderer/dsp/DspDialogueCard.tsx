/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DIALOGUE_DEFAULTS,
  dialogueHeadroomDb,
  dialogueRoomDb,
  IDialogueSettings,
} from '../../common/dsp/dialogueStage';
import { engineRunsDialogue } from '../../common/engineHealth';
import { requestEngineUpdate } from '../utils/engineUpdateRequest';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import Switch from '../widgets/Switch';
import type { IDspVoiceModelState } from './DspDenoiseCard';
import { Dial, ProcessorCard } from './DspControls';
import DspDialogueBar from './DspDialogueBar';
import DspDialogueScene from './DspDialogueScene';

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
  const hasModel = model.state === 'ready';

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
        </div>
      }
    >
      {isHeard ? null : (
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
      )}
      <div className="dsp-dialogue">
        <DspDialogueScene dialogue={dialogue} />
        <div className="dsp-dialogue-parts">
          <section className="dsp-band dsp-dialogue-part">
            <span className="dsp-band-title">
              {t('dsp.dialogue.clarityTitle')}
            </span>
            <div className="dsp-band-dials">
              <Dial
                labelKey="dsp.dialogue.clarity"
                value={Math.round(dialogue.clarity * 100)}
                defaultValue={DIALOGUE_DEFAULTS.clarity * 100}
                min={0}
                max={100}
                unit="%"
                step={1}
                isDisabled={isOff}
                onCommit={onCommit}
                onChange={(value) => edit({ clarity: value / 100 })}
              />
            </div>
            <p className="dsp-band-hint">
              {t('dsp.dialogue.clarityHint')}{' '}
              <b className="dsp-dialogue-figure">
                {t('dsp.dialogue.clarityFigure', {
                  db: dialogueRoomDb(dialogue.clarity, dialogue.ai).toFixed(1),
                })}
              </b>
            </p>
          </section>
          <section className="dsp-band dsp-dialogue-part">
            <span className="dsp-band-title">
              {t('dsp.dialogue.guardTitle')}
            </span>
            <div className="dsp-band-dials">
              <Dial
                labelKey="dsp.dialogue.guard"
                value={Math.round(dialogue.guard * 100)}
                defaultValue={DIALOGUE_DEFAULTS.guard * 100}
                min={0}
                max={100}
                unit="%"
                step={1}
                isDisabled={isOff}
                onCommit={onCommit}
                onChange={(value) => edit({ guard: value / 100 })}
              />
            </div>
            <p className="dsp-band-hint">
              {t('dsp.dialogue.guardHint')}{' '}
              <b className="dsp-dialogue-figure">
                {t('dsp.dialogue.guardFigure', {
                  db: dialogueHeadroomDb(dialogue.guard).toFixed(1),
                })}
              </b>
            </p>
          </section>
          <section className="dsp-band dsp-dialogue-part is-ai">
            <div className="dsp-band-head">
              <span className="dsp-band-title">{t('dsp.dialogue.ai')}</span>
              <Switch
                id="dsp-dialogue-ai"
                isOn={dialogue.ai}
                isDisabled={isOff || !hasModel}
                handleToggle={() => {
                  edit({ ai: !dialogue.ai });
                  onCommit();
                }}
                ariaLabel={t('dsp.dialogue.ai')}
              />
            </div>
            <p className="dsp-band-hint">
              {hasModel
                ? t('dsp.dialogue.aiHint')
                : t('dsp.dialogue.aiMissing')}
            </p>
            {/* The row keeps its height whether the model is there or not:
                its download stands in it until then. */}
            <div
              className={`dsp-denoise-model dsp-dialogue-model${
                hasModel ? ' is-hidden' : ''
              }`}
              aria-hidden={hasModel}
            >
              <button
                type="button"
                className="button small"
                disabled={hasModel || model.state === 'downloading'}
                onClick={onDownloadModel}
              >
                {t('dsp.denoise.voiceDownload')}
              </button>
              {model.state === 'downloading' ? (
                <>
                  <span className="dsp-band-spec">
                    {t('dsp.denoise.voiceDownloading', {
                      progress: Math.round(model.fraction * 100),
                    })}
                  </span>
                  <div
                    className="dsp-normalizer-progress"
                    role="progressbar"
                    aria-label={t('dsp.denoise.voiceDownload')}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(model.fraction * 100)}
                  >
                    <span style={{ width: `${model.fraction * 100}%` }} />
                  </div>
                  <button
                    type="button"
                    className="button small subtle"
                    onClick={onCancelModel}
                  >
                    {t('dsp.denoise.voiceCancel')}
                  </button>
                </>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    </ProcessorCard>
  );
};

export default DspDialogueCard;
