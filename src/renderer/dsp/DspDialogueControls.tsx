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
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import type { IDspVoiceModelState } from './DspDenoiseCard';
import { Dial } from './DspControls';
import DspDialogueScene from './DspDialogueScene';

interface IDspDialogueControlsProps {
  dialogue: IDialogueSettings;
  /** The voice model's download, shared with the Voice module's. */
  model: IDspVoiceModelState;
  /** Off, or on an engine that does not play it: its dials rest. */
  isOff: boolean;
  onEdit: (next: Partial<IDialogueSettings>) => void;
  onCommit: () => void;
  onDownloadModel: () => void;
  onCancelModel: () => void;
}

/**
 * Dialogue's picture, its two dials and the voice model's switch: the card's
 * body, apart from what the card asks of the engine, so Help and What's New
 * draw the same controls on made-up settings.
 */
const DspDialogueControls = ({
  dialogue,
  model,
  isOff,
  onEdit,
  onCommit,
  onDownloadModel,
  onCancelModel,
}: IDspDialogueControlsProps) => {
  const { t } = useTranslation();
  const hasModel = model.state === 'ready';

  return (
    <div className="dsp-dialogue">
      <DspDialogueScene dialogue={dialogue} />
      <div className="dsp-dialogue-parts">
        <section className="dsp-band dsp-dialogue-part">
          <span className="dsp-band-title">
            {t('dsp.dialogue.clarityTitle')}
          </span>
          <div className="dsp-band-dials">
            <Dial
              place="dialogue.voices.clarity"
              labelKey="dsp.dialogue.clarity"
              value={Math.round(dialogue.clarity * 100)}
              defaultValue={DIALOGUE_DEFAULTS.clarity * 100}
              min={0}
              max={100}
              unit="%"
              step={1}
              isDisabled={isOff}
              onCommit={onCommit}
              onChange={(value) => onEdit({ clarity: value / 100 })}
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
          <span className="dsp-band-title">{t('dsp.dialogue.guardTitle')}</span>
          <div className="dsp-band-dials">
            <Dial
              place="dialogue.guard.guard"
              labelKey="dsp.dialogue.guard"
              value={Math.round(dialogue.guard * 100)}
              defaultValue={DIALOGUE_DEFAULTS.guard * 100}
              min={0}
              max={100}
              unit="%"
              step={1}
              isDisabled={isOff}
              onCommit={onCommit}
              onChange={(value) => onEdit({ guard: value / 100 })}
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
                onEdit({ ai: !dialogue.ai });
                onCommit();
              }}
              ariaLabel={t('dsp.dialogue.ai')}
            />
          </div>
          <p className="dsp-band-hint">
            {hasModel ? t('dsp.dialogue.aiHint') : t('dsp.dialogue.aiMissing')}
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
  );
};

export default DspDialogueControls;
