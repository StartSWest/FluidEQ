/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DSP_DEFAULTS, IMasterSettings } from '../../common/dsp/chain';
import DevicePicture from '../device/DevicePicture';
import { DeviceHand, useDeviceControl } from '../device/deviceStage';
import startMasterReader from '../device/readers/master';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import { Dial, ProcessorCard } from './DspControls';
import DspMasterBar from './DspMasterBar';
import DspMasterGraph from './DspMasterGraph';
import {
  type IMasterLoudnessBreakdown,
  type TMasterLoudnessLimit,
} from './inputNormalizer';

/** The numbers a device knows these by. */
const LIMITED_BY = {
  none: 0,
  limiting: 1,
  maxGain: 2,
  gate: 3,
  noTrack: 4,
} as const satisfies Record<TMasterLoudnessLimit, number>;

/**
 * The makeup and why it is that number, for a device's own sentences. A
 * control's value and not a reading: a device writes them in the part of its
 * picture that is drawn again only when something is set, and they change with
 * a dial or with the track, not with the music.
 */
const MasterMakeup = ({ loudness }: { loudness: IMasterLoudnessBreakdown }) => {
  useDeviceControl('makeup', { value: loudness.appliedDb });
  useDeviceControl('limitedBy', { value: LIMITED_BY[loudness.limitedBy] });
  useDeviceControl('requested', { value: loudness.requestedDb });
  useDeviceControl('room', { value: loudness.peakRoomDb });
  useDeviceControl('allowed', { value: loudness.limitingDb });
  return undefined;
};

/** Every sentence the line under LUFS Maximize can be, for the room it keeps. */
const MASTER_LIMITS = ['limiting', 'maxGain', 'gate', 'noTrack'] as const;
/** The widest figures those sentences are written with. */
const WIDEST_LIMIT = { requested: '-88.8', room: '-88.8', limiting: '88.8' };

interface IDspMasterCardProps {
  master: IMasterSettings;
  /**
   * The makeup AND why it is that number.
   *
   * One value would leave the card recomputing the explanation beside an
   * engine that computed the value, which is how two derivations of one number
   * drift until the readout contradicts the dial above it.
   */
  loudness: IMasterLoudnessBreakdown;
  onPatch: (next: IMasterSettings) => void;
  onCommit: () => void;
  /** The stage's power switch, the same edit as the rail's (`dspStageSwitch`). */
  onToggle: () => void;
}

/** The final level, deliberately last in the visible chain. */
const DspMasterCard = ({
  master,
  loudness,
  onPatch,
  onCommit,
  onToggle,
}: IDspMasterCardProps) => {
  const { t } = useTranslation();
  // No headroom meter on this component: it changes with every host frame,
  // so the graph reads it itself and this page's dials are not redrawn a
  // hundred times a second.
  const loudnessGainDb = loudness.appliedDb;
  /**
   * Any change to a delivery number makes the result Custom; the rest do not.
   *
   * The same rule as the Exciter's and the Maximizer's pages. Output gain,
   * release and matched listen are how the stage is being used rather than
   * where the result is going, so moving one of those must not make the picker
   * stop naming the destination that is still selected.
   */
  const patchDelivery = (next: Partial<IMasterSettings>) =>
    onPatch({ ...master, ...next, presetId: '' });

  return (
    <ProcessorCard
      id="dsp-master"
      titleKey="dsp.master.title"
      isEnabled={master.enabled}
      onToggle={onToggle}
      toolbar={
        <DspMasterBar master={master} onChange={onPatch} onCommit={onCommit} />
      }
    >
      <DevicePicture read={startMasterReader}>
        <DspMasterGraph master={master} loudnessGainDb={loudnessGainDb} />
      </DevicePicture>
      <MasterMakeup loudness={loudness} />
      <p className="dsp-band-hint">{t('dsp.master.independent')}</p>
      <div className="dsp-crossovers">
        <Dial
          place="master.level.trim"
          labelKey="dsp.master.outputTrim"
          value={master.outputTrimDb}
          defaultValue={DSP_DEFAULTS.master.outputTrimDb}
          min={-24}
          max={6}
          unit="dB"
          step={0.1}
          isDisabled={!master.enabled}
          onCommit={onCommit}
          onChange={(outputTrimDb) => onPatch({ ...master, outputTrimDb })}
        />
        <Dial
          place="master.level.ceiling"
          labelKey="dsp.master.ceiling"
          value={master.ceilingDb}
          defaultValue={DSP_DEFAULTS.master.ceilingDb}
          min={-12}
          max={-0.1}
          unit="dBTP"
          step={0.1}
          isDisabled={!master.enabled || !master.loudnessMaximize}
          onCommit={onCommit}
          onChange={(ceilingDb) => patchDelivery({ ceilingDb })}
        />
        <Dial
          place="master.level.loudness"
          labelKey="dsp.master.loudnessTarget"
          value={master.loudnessTargetLufs}
          defaultValue={DSP_DEFAULTS.master.loudnessTargetLufs}
          min={-24}
          max={-6}
          unit="LUFS"
          step={0.5}
          isDisabled={!master.enabled || !master.loudnessMaximize}
          onCommit={onCommit}
          onChange={(loudnessTargetLufs) =>
            patchDelivery({ loudnessTargetLufs })
          }
        />
        {/* The control that decides whether the target is reached at all.
            Beside the target rather than under a heading of its own, because
            the two are one decision: how loud, and what it may cost. */}
        <Dial
          place="master.level.limiting"
          labelKey="dsp.master.peakLimiting"
          value={master.peakLimitingDb}
          defaultValue={DSP_DEFAULTS.master.peakLimitingDb}
          min={0}
          max={12}
          unit="dB"
          step={0.5}
          isDisabled={!master.enabled || !master.loudnessMaximize}
          onCommit={onCommit}
          onChange={(peakLimitingDb) => patchDelivery({ peakLimitingDb })}
        />
        {/* Shipped as a setting, a wire parameter and a translated string, and
            never as a control. It is the difference between limiting that is
            heard and limiting that is not, which matters far more now that the
            target actually engages the limiter. */}
        <Dial
          place="master.level.release"
          labelKey="dsp.master.release"
          value={master.releaseMs}
          defaultValue={DSP_DEFAULTS.master.releaseMs}
          min={40}
          max={400}
          unit="ms"
          step={5}
          isDisabled={!master.enabled || !master.loudnessMaximize}
          onCommit={onCommit}
          onChange={(releaseMs) => onPatch({ ...master, releaseMs })}
        />
      </div>

      <div className="dsp-band dsp-master-option">
        <div className="dsp-band-head">
          <span className="dsp-band-title">
            {t('dsp.master.loudnessMaximize')}
          </span>
          <DeviceHand
            id="option.maximize"
            control={{ value: master.loudnessMaximize }}
          >
            <Switch
              id="dsp-master-loudness-maximize"
              isOn={master.loudnessMaximize}
              isDisabled={!master.enabled}
              handleToggle={() => {
                onPatch({
                  ...master,
                  loudnessMaximize: !master.loudnessMaximize,
                });
                onCommit();
              }}
              ariaLabel={t('dsp.master.loudnessMaximize')}
            />
          </DeviceHand>
        </div>
        <p className="dsp-band-hint">
          {t('dsp.master.loudnessMaximizeHint', {
            gain: loudnessGainDb.toFixed(1),
          })}
        </p>
        {/* Which term produced that number, when it was not the target.
            Without it the dial says -9 LUFS, the hint says +2.5 dB, and there
            is nothing on the page connecting the two.

            It comes and goes with the music, several times a song, so its
            place is kept whether or not there is anything to say: each of its
            sentences lies there unseen and the one that holds is shown over
            them. Mounted only when it had something to say, it pushed the
            pane's foot up and down under the hand (Ivan, 2026-12-23: "it
            shows and hides and screws with the UI shifting it"). */}
        <div className="dsp-limit-place">
          {MASTER_LIMITS.map((limit) => (
            <p key={limit} className="dsp-normalizer-limit" aria-hidden="true">
              {t(`dsp.master.limit.${limit}`, WIDEST_LIMIT)}
            </p>
          ))}
          <p className="dsp-normalizer-limit is-said" aria-live="polite">
            {master.enabled &&
            master.loudnessMaximize &&
            loudness.limitedBy !== 'none'
              ? t(`dsp.master.limit.${loudness.limitedBy}`, {
                  requested: loudness.requestedDb.toFixed(1),
                  room: loudness.peakRoomDb.toFixed(1),
                  limiting: loudness.limitingDb.toFixed(1),
                })
              : undefined}
          </p>
        </div>
      </div>

      {/* Keeping this listening option below LUFS Maximize made one bottom
          surface twice as tall as its neighbours and forced the DSP workspace
          to scroll at Full HD. It remains adjacent and dependent, but as a
          sibling the three bottom surfaces share one compact row. */}
      <div className="dsp-band dsp-master-option">
        <div className="dsp-band-head">
          <span className="dsp-band-title">
            {t('dsp.master.matchedBypass')}
          </span>
          <DeviceHand
            id="option.match"
            control={{ value: master.matchedBypass }}
          >
            <Switch
              id="dsp-master-matched-bypass"
              isOn={master.matchedBypass}
              isDisabled={!master.enabled || !master.loudnessMaximize}
              handleToggle={() => {
                onPatch({ ...master, matchedBypass: !master.matchedBypass });
                onCommit();
              }}
              ariaLabel={t('dsp.master.matchedBypass')}
            />
          </DeviceHand>
        </div>
        <p className="dsp-band-hint">
          {t('dsp.master.matchedBypassHint', {
            gain: loudnessGainDb.toFixed(1),
          })}
        </p>
      </div>
    </ProcessorCard>
  );
};

export default DspMasterCard;
