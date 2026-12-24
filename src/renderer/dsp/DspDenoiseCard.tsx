/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DENOISE_HUM_MODES,
  DSP_DEFAULTS,
  IDenoiseSettings,
  TDenoiseHumMode,
  TDenoiseProfileSource,
} from '../../common/dsp/chain';
import { NOISE_HUM_MAX_HARMONICS } from '../../common/dsp/noiseProfile';
import { DeviceHand } from '../device/deviceStage';
import Switch from '../widgets/Switch';
import { useTranslation } from '../utils/I18nContext';
import { Dial, ProcessorCard } from './DspControls';
import DspDenoiseBar from './DspDenoiseBar';
import DspDenoiseDevice, {
  type IDenoiseModelWords,
  type IDenoiseNotes,
} from './DspDenoiseDevice';
import DspDenoiseGraph from './DspDenoiseGraph';
import { DspDenoiseLiveFloor, DspDenoiseLiveStats } from './DspDenoiseReadouts';
import { OwnReadouts } from './DspNormalizerDevice';
import { useRackGate } from './rackPlacement';
import {
  IDspInputAnalysisState,
  useDspDenoiseMeterFlag,
  useDspNativeState,
} from './store';

/** What the Voice model's download is doing, as the card needs to show it. */
export interface IDspVoiceModelState {
  state: 'missing' | 'downloading' | 'ready';
  fraction: number;
}

interface IDspDenoiseCardProps {
  denoise: IDenoiseSettings;
  /** The selected playback engine; Library still owns its own restoration. */
  isSystemWide: boolean;
  analysisState: IDspInputAnalysisState;
  model: IDspVoiceModelState;
  onDownloadModel: () => void;
  onCancelModel: () => void;
  onRescan: () => void;
  onPatch: (next: IDenoiseSettings) => void;
  onCommit: () => void;
  /** The stage's power switch, the same edit as the rail's (`dspStageSwitch`). */
  onToggle: () => void;
}

const PROFILE_SOURCES: readonly {
  source: TDenoiseProfileSource;
  label: 'dsp.denoise.scanned' | 'dsp.denoise.adaptive';
}[] = [
  { source: 'scanned', label: 'dsp.denoise.scanned' },
  { source: 'adaptive', label: 'dsp.denoise.adaptive' },
];

const HUM_MODE_LABELS = {
  auto: 'dsp.denoise.humAuto',
  fifty: 'dsp.denoise.humFifty',
  sixty: 'dsp.denoise.humSixty',
} as const satisfies Record<TDenoiseHumMode, string>;

const DspDenoiseCard = ({
  denoise,
  isSystemWide,
  analysisState,
  model,
  onDownloadModel,
  onCancelModel,
  onRescan,
  onPatch,
  onCommit,
  onToggle,
}: IDspDenoiseCardProps) => {
  const { t } = useTranslation();
  // Two flags, not the meter: the meter moves every host frame and its live
  // numbers are drawn by `DspDenoiseReadouts`, so this page redraws only when
  // a scan lands or the Voice model loads.
  const profileReady = useDspDenoiseMeterFlag('profileReady');
  const voiceModelLoaded = useDspDenoiseMeterFlag('voiceModelLoaded');
  const nativeState = useDspNativeState();
  const gate = useRackGate();
  const isLive = isSystemWide && !gate.libraryAudible;
  // A paused Library track is not a measurement of the external source.
  const profile = isLive ? undefined : analysisState.analysis?.noise;
  const profileSource = isLive ? 'adaptive' : denoise.profileSource;

  /**
   * The whole card goes inert when the native engine is not carrying audio.
   *
   * There is no worklet fallback any more — `useDspEngine` stands the worklet
   * down unconditionally — so a failed host means every control here is
   * connected to nothing. `DspPanel` now makes the entire rack inert for the
   * same reason; this stays because it also drives `isEnabled`, and a stage
   * that reports itself enabled while nothing runs is the lie the panel's
   * dimming cannot reach.
   */
  const isBypassedByEngine = !isLive && nativeState === 'failed';
  const isEnabled = denoise.enabled && !isBypassedByEngine;

  const patch = (next: Partial<IDenoiseSettings>) => {
    onPatch({ ...denoise, ...next, presetId: '' });
  };
  const commitPatch = (next: Partial<IDenoiseSettings>) => {
    patch(next);
    onCommit();
  };

  /** Scanned stays transparent until the user deliberately measures a floor. */
  const isScanning = analysisState.status === 'analyzing';
  const isWaitingForScan =
    denoise.profileSource === 'scanned' && !profileReady && !isScanning;

  const canRescan =
    isEnabled &&
    denoise.profileSource === 'scanned' &&
    !isScanning &&
    Boolean(analysisState.trackId);

  const value = (input: number | undefined, unit: string, digits = 1) =>
    input === undefined ? '—' : `${input.toFixed(digits)} ${unit}`;

  /**
   * Three different statements, and they must not collapse into two.
   *
   * "Not measured" and "measured, no hum present" are different facts about
   * the track, and a card that showed a dash for both would make an unscanned
   * file look like a clean one.
   */
  let humReading = '—';
  if (profile !== undefined) {
    humReading =
      profile.humHz > 0
        ? `${profile.humHz.toFixed(1)} Hz`
        : t('dsp.denoise.noHum');
  }

  let voiceHint = t('dsp.denoise.voiceModelMissing');
  if (model.state === 'ready') {
    voiceHint = t('dsp.denoise.voiceReady');
  }
  if (voiceModelLoaded) {
    voiceHint = t('dsp.denoise.voiceHint');
  }
  if (isLive) {
    voiceHint = t('dsp.denoise.voiceLibraryOnly');
  }

  const progress = Math.round(analysisState.fraction * 100);
  const isModelReady = model.state === 'ready' || voiceModelLoaded;
  const isAutoHumWaiting =
    isEnabled &&
    denoise.hum.enabled &&
    denoise.hum.mode === 'auto' &&
    profile !== undefined &&
    profile.humHz === 0;

  /* What a theme's device is told in sentences: the page's own ones. */
  let modelWords: IDenoiseModelWords | undefined;
  if (isModelReady) {
    modelWords = { text: t('dsp.denoise.voiceReady'), state: 'ready' };
  } else if (model.state === 'downloading') {
    modelWords = {
      text: t('dsp.denoise.voiceDownloading', {
        progress: Math.round(model.fraction * 100),
      }),
      state: 'downloading',
    };
  } else {
    modelWords = { text: t('dsp.denoise.voiceDownload'), state: 'missing' };
  }
  let stageNote: string | undefined;
  if (isLive) {
    stageNote = t('dsp.denoise.liveHint');
  } else if (isScanning) {
    stageNote = t('dsp.denoise.analyzing', { progress });
  } else if (isEnabled && isWaitingForScan) {
    stageNote = t(
      analysisState.trackId
        ? 'dsp.denoise.scanRequired'
        : 'dsp.denoise.waiting',
    );
  }
  const notes: IDenoiseNotes = {
    stage: stageNote,
    hum: isAutoHumWaiting ? t('dsp.denoise.humAutoWaiting') : undefined,
    voice: voiceHint,
  };

  return (
    <ProcessorCard
      id="dsp-denoise"
      titleKey="dsp.denoise.title"
      descriptionKey="dsp.denoise.description"
      isEnabled={isEnabled}
      onToggle={onToggle}
      toolbar={
        <DspDenoiseBar
          denoise={denoise}
          onChange={onPatch}
          onCommit={onCommit}
        />
      }
      beforePower={
        /* The labelled switch the EQ and the Exciter already use for Isolate.
           It is the same control, doing the same job, in the same place on the
           header row — a button here read as a different kind of thing. */
        <div
          className="dsp-monitor-isolate"
          title={
            denoise.isolate
              ? t('dsp.denoise.isolateOn')
              : t('dsp.denoise.isolateHint')
          }
        >
          <span
            className={`dsp-monitor-isolate-label${
              denoise.isolate ? ' is-on' : ''
            }`}
            aria-hidden="true"
          >
            {t('dsp.denoise.isolate')}
          </span>
          <DeviceHand
            id="stage.isolate"
            control={{
              value: denoise.isolate,
              text: { off: !isEnabled },
            }}
          >
            <Switch
              id="dsp-denoise-isolate"
              isOn={denoise.isolate}
              isDisabled={!isEnabled}
              handleToggle={() => {
                onPatch({ ...denoise, isolate: !denoise.isolate });
                onCommit();
              }}
              ariaLabel={t('dsp.denoise.isolate')}
            />
          </DeviceHand>
        </div>
      }
    >
      {isLive ? (
        <p className="dsp-band-hint">{t('dsp.denoise.liveHint')}</p>
      ) : undefined}

      <DspDenoiseDevice
        source={{ denoise, isEnabled, isLive, profile }}
        model={isLive ? undefined : modelWords}
        notes={notes}
      />

      {/* Above the numbers, because it is the reading that makes them mean
          something: a floor and a spectrum in the same units on the same
          axes. "Reducing: -4 dB" is the same number whether the stage is
          taking hiss or taking the vocal. */}
      <OwnReadouts>
        <DspDenoiseGraph
          profile={profile}
          profileSource={profileSource}
          hiss={denoise.hiss}
          hum={denoise.hum}
          click={denoise.click}
          isEnabled={isEnabled}
        />
      </OwnReadouts>

      {isLive ? (
        <OwnReadouts>
          <DspDenoiseLiveFloor isEnabled={isEnabled} />
        </OwnReadouts>
      ) : (
        <section className="dsp-denoise-analysis" aria-live="polite">
          {/* The source mode describes this analysis, so a separate full-width
            card for the same decision spent a complete row without adding a
            second task. Keeping them together removes that dead height. */}
          <div className="dsp-denoise-analysis-head">
            <div className="dsp-denoise-analysis-label">
              <span className="dsp-band-title">
                {t('dsp.denoise.analysis')}
              </span>
              <span
                className={`dsp-normalizer-status is-${analysisState.status}`}
              >
                {analysisState.status === 'analyzing'
                  ? t('dsp.denoise.analyzing', { progress })
                  : undefined}
                {analysisState.status === 'idle' && !profile
                  ? t('dsp.denoise.waiting')
                  : undefined}
              </span>
            </div>
            <div className="dsp-denoise-analysis-actions">
              <div
                className="segmented"
                role="group"
                aria-label={t('dsp.denoise.profileSource')}
              >
                {PROFILE_SOURCES.map(({ source, label }) => (
                  <DeviceHand key={source} id={`source.profile=${source}`}>
                    <button
                      type="button"
                      className={`segmented__option${
                        denoise.profileSource === source ? ' is-selected' : ''
                      }`}
                      aria-pressed={denoise.profileSource === source}
                      disabled={!isEnabled}
                      onClick={() => commitPatch({ profileSource: source })}
                    >
                      {t(label)}
                    </button>
                  </DeviceHand>
                ))}
              </div>
              <DeviceHand
                id="source.rescan"
                control={{ text: { off: !canRescan } }}
              >
                <button
                  type="button"
                  className="button small"
                  disabled={!canRescan}
                  onClick={onRescan}
                >
                  {t('dsp.denoise.rescan')}
                </button>
              </DeviceHand>
            </div>
          </div>
          {/* Kept in its place while it has nothing to say: mounted only while
              a scan was owed, it pushed the bar and the figures under it down
              and back at every press of Scanned. */}
          <p
            className={`dsp-band-hint${
              isEnabled && isWaitingForScan ? '' : ' is-unsaid'
            }`}
            aria-hidden={!(isEnabled && isWaitingForScan)}
          >
            {t('dsp.denoise.scanRequired')}
          </p>
          <div
            className="dsp-normalizer-progress"
            role="progressbar"
            aria-label={t('dsp.denoise.analysis')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <span style={{ width: `${analysisState.fraction * 100}%` }} />
          </div>
          <dl className="dsp-normalizer-stats">
            <div>
              <dt>{t('dsp.denoise.measuredFloor')}</dt>
              <dd>{value(profile?.floorDbfs, 'dBFS')}</dd>
            </div>
            <div>
              <dt>{t('dsp.denoise.measuredHum')}</dt>
              <dd>{humReading}</dd>
            </div>
            <div>
              <dt>{t('dsp.denoise.measuredClicks')}</dt>
              <dd>
                {profile === undefined
                  ? '—'
                  : t('dsp.denoise.perMinute', {
                      count: profile.clicksPerMinute.toFixed(1),
                    })}
              </dd>
            </div>
          </dl>
        </section>
      )}

      <div className="dsp-denoise-modules">
        <div className="dsp-band dsp-denoise-module is-hiss">
          <div className="dsp-band-head">
            <span
              className="dsp-band-title"
              title={t('dsp.denoise.reductionLimitHint')}
            >
              {t('dsp.denoise.hiss')}
            </span>
            <DeviceHand id="hiss.on" control={{ value: denoise.hiss.enabled }}>
              <Switch
                id="dsp-denoise-hiss"
                isOn={denoise.hiss.enabled}
                isDisabled={!isEnabled}
                handleToggle={() =>
                  commitPatch({
                    hiss: { ...denoise.hiss, enabled: !denoise.hiss.enabled },
                  })
                }
                ariaLabel={t('dsp.denoise.hiss')}
              />
            </DeviceHand>
          </div>
          <div className="dsp-band-dials">
            <Dial
              place="denoise.hiss.amount"
              labelKey="dsp.denoise.amount"
              value={denoise.hiss.amount}
              defaultValue={DSP_DEFAULTS.denoise.hiss.amount}
              min={0}
              max={1}
              unit=""
              step={0.01}
              isDisabled={!isEnabled || !denoise.hiss.enabled}
              onCommit={onCommit}
              onChange={(amount) =>
                patch({ hiss: { ...denoise.hiss, amount } })
              }
            />
            <Dial
              place="denoise.hiss.limit"
              labelKey="dsp.denoise.reductionLimit"
              value={denoise.hiss.floorDb}
              defaultValue={DSP_DEFAULTS.denoise.hiss.floorDb}
              min={-40}
              max={-3}
              unit="dB"
              step={1}
              isDisabled={!isEnabled || !denoise.hiss.enabled}
              onCommit={onCommit}
              onChange={(floorDb) =>
                patch({ hiss: { ...denoise.hiss, floorDb } })
              }
            />
            <Dial
              place="denoise.hiss.sensitivity"
              labelKey="dsp.denoise.sensitivity"
              value={denoise.hiss.sensitivityDb}
              defaultValue={DSP_DEFAULTS.denoise.hiss.sensitivityDb}
              min={-6}
              max={12}
              unit="dB"
              step={0.5}
              isDisabled={!isEnabled || !denoise.hiss.enabled}
              onCommit={onCommit}
              onChange={(sensitivityDb) =>
                patch({ hiss: { ...denoise.hiss, sensitivityDb } })
              }
            />
            <Dial
              place="denoise.hiss.smoothing"
              labelKey="dsp.denoise.smoothing"
              value={denoise.hiss.smoothing}
              defaultValue={DSP_DEFAULTS.denoise.hiss.smoothing}
              min={0}
              max={1}
              unit=""
              step={0.01}
              isDisabled={!isEnabled || !denoise.hiss.enabled}
              onCommit={onCommit}
              onChange={(smoothing) =>
                patch({ hiss: { ...denoise.hiss, smoothing } })
              }
            />
          </div>
          <p className="dsp-band-hint">{t('dsp.denoise.reductionLimitHint')}</p>
        </div>

        <div className="dsp-band dsp-denoise-module is-hum">
          <div className="dsp-band-head">
            <span className="dsp-band-title" title={t('dsp.denoise.humHint')}>
              {t('dsp.denoise.hum')}
            </span>
            <DeviceHand id="hum.on" control={{ value: denoise.hum.enabled }}>
              <Switch
                id="dsp-denoise-hum"
                isOn={denoise.hum.enabled}
                isDisabled={!isEnabled}
                handleToggle={() =>
                  commitPatch({
                    hum: { ...denoise.hum, enabled: !denoise.hum.enabled },
                  })
                }
                ariaLabel={t('dsp.denoise.hum')}
              />
            </DeviceHand>
          </div>
          <div
            className="segmented"
            role="group"
            aria-label={t('dsp.denoise.humFrequency')}
          >
            {DENOISE_HUM_MODES.map((mode) => (
              <DeviceHand key={mode} id={`hum.mode=${mode}`}>
                <button
                  type="button"
                  className={`segmented__option${
                    denoise.hum.mode === mode ? ' is-selected' : ''
                  }`}
                  aria-pressed={denoise.hum.mode === mode}
                  disabled={!isEnabled || !denoise.hum.enabled}
                  onClick={() => commitPatch({ hum: { ...denoise.hum, mode } })}
                >
                  {t(HUM_MODE_LABELS[mode])}
                </button>
              </DeviceHand>
            ))}
          </div>
          <div className="dsp-band-dials">
            <Dial
              place="denoise.hum.harmonics"
              labelKey="dsp.denoise.harmonics"
              value={denoise.hum.harmonics}
              defaultValue={DSP_DEFAULTS.denoise.hum.harmonics}
              min={1}
              max={NOISE_HUM_MAX_HARMONICS}
              unit=""
              step={1}
              isDisabled={!isEnabled || !denoise.hum.enabled}
              onCommit={onCommit}
              onChange={(harmonics) =>
                patch({ hum: { ...denoise.hum, harmonics } })
              }
            />
            <Dial
              place="denoise.hum.depth"
              labelKey="dsp.denoise.depth"
              value={denoise.hum.depthDb}
              defaultValue={DSP_DEFAULTS.denoise.hum.depthDb}
              min={6}
              max={48}
              unit="dB"
              step={1}
              isDisabled={!isEnabled || !denoise.hum.enabled}
              onCommit={onCommit}
              onChange={(depthDb) =>
                patch({ hum: { ...denoise.hum, depthDb } })
              }
            />
            <Dial
              place="denoise.hum.width"
              labelKey="dsp.denoise.width"
              value={denoise.hum.quality}
              defaultValue={DSP_DEFAULTS.denoise.hum.quality}
              min={5}
              max={60}
              unit="Q"
              step={1}
              isDisabled={!isEnabled || !denoise.hum.enabled}
              onCommit={onCommit}
              onChange={(quality) =>
                patch({ hum: { ...denoise.hum, quality } })
              }
            />
          </div>
          {/* Auto measures; with nothing measured it places nothing. Said out
              loud, because a comb that has declined to build itself looks
              exactly like one that is working. */}
          {isAutoHumWaiting ? (
            <p className="dsp-band-hint">{t('dsp.denoise.humAutoWaiting')}</p>
          ) : (
            <p className="dsp-band-hint">{t('dsp.denoise.humHint')}</p>
          )}
        </div>

        <div className="dsp-band dsp-denoise-module is-clicks">
          <div className="dsp-band-head">
            <span className="dsp-band-title" title={t('dsp.denoise.clickHint')}>
              {t('dsp.denoise.click')}
            </span>
            <DeviceHand
              id="clicks.on"
              control={{ value: denoise.click.enabled }}
            >
              <Switch
                id="dsp-denoise-click"
                isOn={denoise.click.enabled}
                isDisabled={!isEnabled}
                handleToggle={() =>
                  commitPatch({
                    click: {
                      ...denoise.click,
                      enabled: !denoise.click.enabled,
                    },
                  })
                }
                ariaLabel={t('dsp.denoise.click')}
              />
            </DeviceHand>
          </div>
          <div className="dsp-band-dials">
            <Dial
              place="denoise.clicks.sensitivity"
              labelKey="dsp.denoise.sensitivity"
              value={denoise.click.sensitivity}
              defaultValue={DSP_DEFAULTS.denoise.click.sensitivity}
              min={0}
              max={1}
              unit=""
              step={0.01}
              isDisabled={!isEnabled || !denoise.click.enabled}
              onCommit={onCommit}
              onChange={(sensitivity) =>
                patch({ click: { ...denoise.click, sensitivity } })
              }
            />
            <Dial
              place="denoise.clicks.maxRepair"
              labelKey="dsp.denoise.maxRepair"
              value={denoise.click.maxRepairSamples}
              defaultValue={DSP_DEFAULTS.denoise.click.maxRepairSamples}
              min={8}
              max={128}
              unit="sp"
              step={1}
              isDisabled={!isEnabled || !denoise.click.enabled}
              onCommit={onCommit}
              onChange={(maxRepairSamples) =>
                patch({ click: { ...denoise.click, maxRepairSamples } })
              }
            />
          </div>
          <p className="dsp-band-hint">{t('dsp.denoise.clickHint')}</p>
        </div>

        <div className="dsp-band dsp-denoise-module is-voice">
          <div className="dsp-band-head">
            <span className="dsp-band-title" title={voiceHint}>
              {t('dsp.denoise.voice')}
            </span>
            <DeviceHand
              id="voice.on"
              control={{
                value: denoise.voice.enabled,
                // Not the stage's own switch, which is another matter.
                text: { off: isLive || !voiceModelLoaded },
              }}
            >
              <Switch
                id="dsp-denoise-voice"
                isOn={!isLive && denoise.voice.enabled}
                isDisabled={isLive || !isEnabled || !voiceModelLoaded}
                handleToggle={() =>
                  commitPatch({
                    voice: {
                      ...denoise.voice,
                      enabled: !denoise.voice.enabled,
                    },
                  })
                }
                ariaLabel={t('dsp.denoise.voice')}
              />
            </DeviceHand>
          </div>
          <div className="dsp-band-dials">
            <Dial
              place="denoise.voice.amount"
              labelKey="dsp.denoise.amount"
              value={denoise.voice.amount}
              defaultValue={DSP_DEFAULTS.denoise.voice.amount}
              min={0}
              max={1}
              unit=""
              step={0.01}
              isDisabled={
                isLive ||
                !isEnabled ||
                !denoise.voice.enabled ||
                !voiceModelLoaded
              }
              onCommit={onCommit}
              onChange={(amount) =>
                patch({ voice: { ...denoise.voice, amount } })
              }
            />
          </div>
          {/* The switch is disabled rather than merely ineffective, because a
              control that turns on and changes nothing is worse than one that
              says why it cannot. */}
          <p className="dsp-band-hint">{voiceHint}</p>
          {!isLive && !isModelReady ? (
            <div className="dsp-denoise-model">
              <DeviceHand id="voice.model">
                <button
                  type="button"
                  className="button small"
                  disabled={!isEnabled || model.state === 'downloading'}
                  onClick={onDownloadModel}
                >
                  {t('dsp.denoise.voiceDownload')}
                </button>
              </DeviceHand>
              {/* Progress from the first second, not after ten megabytes of
                  a button that looks like it did nothing. */}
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
                  {/* At the far end of the row, never where the download
                      button stood: a double press there would cancel. */}
                  <DeviceHand id="voice.cancel">
                    <button
                      type="button"
                      className="button small subtle"
                      onClick={onCancelModel}
                    >
                      {t('dsp.denoise.voiceCancel')}
                    </button>
                  </DeviceHand>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <OwnReadouts>
        <DspDenoiseLiveStats isEnabled={isEnabled} />
      </OwnReadouts>
    </ProcessorCard>
  );
};

export default DspDenoiseCard;
