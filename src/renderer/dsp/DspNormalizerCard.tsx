/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DSP_DEFAULTS,
  IInputNormalizerSettings,
  TNormalizerMode,
} from '../../common/dsp/chain';
import { DeviceHand } from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';
import { Dial, ProcessorCard } from './DspControls';
import DspNormalizerDevice, {
  NORMALIZER_DIALS,
  OwnReadouts,
} from './DspNormalizerDevice';
import {
  DspNormalizerLiveMeter,
  DspNormalizerLiveState,
  DspNormalizerStats,
} from './DspNormalizerReadouts';
import { normalizerGainBreakdown, TNormalizerLimit } from './inputNormalizer';
import { IDspInputAnalysisState } from './store';
import { useRackGate } from './rackPlacement';

interface IDspNormalizerCardProps {
  normalizer: IInputNormalizerSettings;
  analysisState: IDspInputAnalysisState;
  onPatch: (next: IInputNormalizerSettings) => void;
  onCommit: () => void;
  /** The stage's power switch, the same edit as the rail's (`dspStageSwitch`). */
  onToggle: () => void;
}

const MODES: readonly {
  mode: TNormalizerMode;
  label:
    | 'dsp.normalizer.off'
    | 'dsp.normalizer.truePeak'
    | 'dsp.normalizer.loudness';
}[] = [
  { mode: 'off', label: 'dsp.normalizer.off' },
  { mode: 'truePeak', label: 'dsp.normalizer.truePeak' },
  { mode: 'loudness', label: 'dsp.normalizer.loudness' },
];

/**
 * The widest figure the limit's sentence is written with, for the room it
 * keeps.
 */
const WIDEST_REQUEST = '+88.8';

/**
 * `as const` and not an annotation: `t` is typed against the literal union of
 * every shipped key, so widening these to `string` loses the one check that
 * catches a key that was never added to the locale files.
 */
const LIMIT_LABELS = {
  ceiling: 'dsp.normalizer.limitedByCeiling',
  maxGain: 'dsp.normalizer.limitedByMaxGain',
  minGain: 'dsp.normalizer.limitedByMinGain',
  gate: 'dsp.normalizer.limitedByGate',
} as const satisfies Record<Exclude<TNormalizerLimit, 'none'>, string>;

const LIVE_MODES = {
  off: 'dsp.normalizer.off',
  truePeak: 'dsp.normalizer.livePeak',
  loudness: 'dsp.normalizer.liveLeveling',
} as const;

/** Signed, because the whole point is that the sign was not what was asked for. */
const signedDb = (value: number) =>
  `${value > 0 ? '+' : ''}${value.toFixed(1)} dB`;

/**
 * The card for one source: a live one, whose level the engine learns as it
 * plays, or a Library file measured whole. Which of the two plays is the
 * caller's to say, so the guide draws a Library file's whatever this
 * computer is playing (`help/live/dspLevelFigures.tsx`).
 */
export const DspNormalizerView = ({
  isLive,
  normalizer,
  analysisState,
  onPatch,
  onCommit,
  onToggle,
}: IDspNormalizerCardProps & { isLive: boolean }) => {
  const { t } = useTranslation();
  const { analysis } = analysisState;
  // The live meter is not read here: see `DspNormalizerReadouts`.
  const gain = normalizerGainBreakdown(normalizer, analysis);
  const enabled = normalizer.mode !== 'off';

  const selectMode = (mode: TNormalizerMode) => {
    onPatch({ ...normalizer, mode });
    onCommit();
  };

  return (
    <ProcessorCard
      id="dsp-normalizer"
      titleKey={isLive ? 'dsp.normalizer.liveTitle' : 'dsp.normalizer.title'}
      descriptionKey={
        isLive ? 'dsp.normalizer.liveDescription' : 'dsp.normalizer.description'
      }
      isEnabled={enabled}
      onToggle={onToggle}
    >
      <DspNormalizerDevice
        isLive={isLive}
        normalizer={normalizer}
        analysisState={analysisState}
        onPatch={onPatch}
        onCommit={onCommit}
      />
      <div className="dsp-normalizer-dashboard">
        <section className="dsp-normalizer-control-surface">
          <div className="dsp-band-head">
            <span className="dsp-band-title">{t('dsp.normalizer.mode')}</span>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label={t('dsp.normalizer.mode')}
          >
            {MODES.map(({ mode, label }) => (
              <DeviceHand key={mode} id={`mode.kind=${mode}`}>
                <button
                  type="button"
                  className={`segmented__option${
                    normalizer.mode === mode ? ' is-selected' : ''
                  }`}
                  aria-pressed={normalizer.mode === mode}
                  onClick={() => selectMode(mode)}
                >
                  {t(isLive ? LIVE_MODES[mode] : label)}
                </button>
              </DeviceHand>
            ))}
          </div>
          <p className="dsp-band-hint">{t('dsp.normalizer.independent')}</p>
          <div className="dsp-normalizer-dials">
            <Dial
              place="normalizer.mode.ceiling"
              labelKey="dsp.normalizer.ceiling"
              value={normalizer.truePeakDbtp}
              defaultValue={DSP_DEFAULTS.normalizer.truePeakDbtp}
              min={NORMALIZER_DIALS.ceiling.min}
              max={NORMALIZER_DIALS.ceiling.max}
              unit={NORMALIZER_DIALS.ceiling.unit}
              step={NORMALIZER_DIALS.ceiling.step}
              isDisabled={!enabled}
              onCommit={onCommit}
              onChange={(truePeakDbtp) =>
                onPatch({ ...normalizer, truePeakDbtp })
              }
            />
            <Dial
              place="normalizer.mode.target"
              labelKey="dsp.normalizer.target"
              value={normalizer.targetLufs}
              defaultValue={DSP_DEFAULTS.normalizer.targetLufs}
              min={NORMALIZER_DIALS.target.min}
              max={NORMALIZER_DIALS.target.max}
              unit={NORMALIZER_DIALS.target.unit}
              step={NORMALIZER_DIALS.target.step}
              isDisabled={normalizer.mode !== 'loudness'}
              onCommit={onCommit}
              onChange={(targetLufs) => onPatch({ ...normalizer, targetLufs })}
            />
          </div>
        </section>

        <section className="dsp-normalizer-analysis" aria-live="polite">
          <div className="dsp-band-head">
            <span className="dsp-band-title">
              {t(
                isLive
                  ? 'dsp.normalizer.liveAnalysis'
                  : 'dsp.normalizer.analysis',
              )}
            </span>
            <span
              className={`dsp-normalizer-status is-${analysisState.status}`}
            >
              {isLive ? <DspNormalizerLiveState /> : undefined}
              {!isLive && analysisState.status === 'analyzing'
                ? t('dsp.normalizer.analyzing', {
                    progress: Math.round(analysisState.fraction * 100),
                  })
                : undefined}
              {!isLive && analysisState.status === 'unavailable'
                ? t('dsp.normalizer.unavailable')
                : undefined}
              {!isLive && analysisState.status === 'idle' && !analysis
                ? t('dsp.normalizer.waiting')
                : undefined}
              {!isLive && analysisState.status === 'ready'
                ? t('dsp.normalizer.analysis')
                : undefined}
            </span>
          </div>
          {!isLive && (
            <div
              className="dsp-normalizer-progress"
              role="progressbar"
              aria-label={t('dsp.normalizer.analysis')}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(analysisState.fraction * 100)}
            >
              <span style={{ width: `${analysisState.fraction * 100}%` }} />
            </div>
          )}
          <OwnReadouts>
            <DspNormalizerStats isLive={isLive} analysis={analysis} />
          </OwnReadouts>
          {/* Under all three numbers, because it is the sentence that
              reconciles them. A loudness target asking for a boost on a track
              already at the rails is answered with attenuation, and both dials
              beside it still read as obeyed — so the control that actually won
              is named rather than left to be inferred. */}
          <div className="dsp-limit-place">
            {Object.values(LIMIT_LABELS).map((label) => (
              <p
                key={label}
                className="dsp-band-hint dsp-normalizer-limit"
                aria-hidden="true"
              >
                {t(label, { requested: WIDEST_REQUEST })}
              </p>
            ))}
            <p className="dsp-band-hint dsp-normalizer-limit is-said">
              {!isLive && analysis && gain.limitedBy !== 'none'
                ? t(LIMIT_LABELS[gain.limitedBy], {
                    requested: signedDb(gain.requestedDb),
                  })
                : undefined}
            </p>
          </div>
        </section>
      </div>

      <OwnReadouts>
        <DspNormalizerLiveMeter
          ceilingDbtp={normalizer.truePeakDbtp}
          targetLufs={normalizer.targetLufs}
        />
      </OwnReadouts>
      <p className="dsp-band-hint dsp-normalizer-honesty">
        {t(isLive ? 'dsp.normalizer.liveGuidance' : 'dsp.normalizer.honesty')}
      </p>
    </ProcessorCard>
  );
};

const DspNormalizerCard = ({
  normalizer,
  analysisState,
  onPatch,
  onCommit,
  onToggle,
}: IDspNormalizerCardProps) => {
  const gate = useRackGate();
  return (
    <DspNormalizerView
      isLive={gate.engine === 'fluid' && !gate.libraryAudible}
      normalizer={normalizer}
      analysisState={analysisState}
      onPatch={onPatch}
      onCommit={onCommit}
      onToggle={onToggle}
    />
  );
};

export default DspNormalizerCard;
