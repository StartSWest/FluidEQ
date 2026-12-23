/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  IKnobEqBand,
  IKnobEqSettings,
  KNOB_EQ_DEFAULTS,
  KNOB_EQ_LIMITS,
  KNOB_EQ_RANGES,
  KNOB_EQ_SWEEPS,
  KNOB_EQ_VOICES,
  TKnobEqRange,
  TKnobEqVoice,
} from '../../common/dsp/knobEqStage';
import type { TranslationKey } from '../../common/i18n/en';
import type { TStagePlace } from '../../common/stagePlaces';
import LabelledKnob from '../components/LabelledKnob';
import {
  DeviceHand,
  useDeviceControl,
  useIsDevice,
} from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';
import DspKnobEqNeedles from './DspKnobEqNeedles';
import DspKnobEqReadings from './DspKnobEqReadings';

const RANGE_NAMES: Readonly<Record<TKnobEqRange, TranslationKey>> = {
  bass: 'eq.tone.bass',
  mid: 'eq.tone.mid',
  treble: 'eq.tone.treble',
};

const VOICE_NAMES: Readonly<Record<TKnobEqVoice, TranslationKey>> = {
  valve: 'dsp.knobEq.voice.valve',
  tape: 'dsp.knobEq.voice.tape',
  iron: 'dsp.knobEq.voice.iron',
  transistor: 'dsp.knobEq.voice.transistor',
  silk: 'dsp.knobEq.voice.silk',
};

const VOICE_HINTS: Readonly<Record<TKnobEqVoice, TranslationKey>> = {
  valve: 'dsp.knobEq.voiceHint.valve',
  tape: 'dsp.knobEq.voiceHint.tape',
  iron: 'dsp.knobEq.voiceHint.iron',
  transistor: 'dsp.knobEq.voiceHint.transistor',
  silk: 'dsp.knobEq.voiceHint.silk',
};

/** What each range covers, beside its name. A sweep in Hz reads alike everywhere. */
const SPANS: Readonly<Record<TKnobEqRange, string>> = {
  bass: '30–300 Hz',
  mid: '200 Hz–6 kHz',
  treble: '2–20 kHz',
};

interface IKnobEqDialProps {
  label: string;
  value: number;
  place: TStagePlace;
  min: number;
  max: number;
  step: number;
  unit: string;
  defaultValue: number;
  isDisabled: boolean;
  onChange: (next: number) => void;
  onCommit: () => void;
}

/** A dial of the plate: the rack's own, in a column as wide as its share. */
const KnobEqDial = (dial: IKnobEqDialProps) => (
  <div className="dsp-knob-eq__dial">
    {/* eslint-disable-next-line react/jsx-props-no-spreading -- the dial's own props, handed on whole */}
    <LabelledKnob {...dial} />
  </div>
);

interface IDspKnobEqFaceProps {
  knobEq: IKnobEqSettings;
  onPatch: (next: IKnobEqSettings) => void;
  onCommit: () => void;
}

/**
 * THE KNOB EQ'S PLATE: two needles, then bass, mid and treble, each with
 * how much, where and how focused, and Texture with the lamps of its five
 * sound textures. No curve: it is played by ear (`DspKnobEqNeedles`).
 *
 * One plate on the stage's card, each section a card of its own
 * (`_dspKnobEq.scss`).
 *
 * A profile's name goes at the first turn of any dial, as on every stage:
 * what plays is no longer what the name says.
 */
const DspKnobEqFace = ({ knobEq, onPatch, onCommit }: IDspKnobEqFaceProps) => {
  const { t } = useTranslation();
  const isDevice = useIsDevice();
  const isOff = !knobEq.enabled;
  useDeviceControl('texture.voice', {
    value: knobEq.voice,
    text: { off: isOff },
  });
  const edit = (part: Partial<IKnobEqSettings>) =>
    onPatch({ ...knobEq, ...part, presetId: '' });
  const turn = (range: TKnobEqRange, part: Partial<IKnobEqBand>) =>
    edit({ [range]: { ...knobEq[range], ...part } });

  return (
    <div className={`dsp-knob-eq${isOff ? ' is-off' : ''}`}>
      {isDevice ? (
        <DspKnobEqReadings isOn={knobEq.enabled} />
      ) : (
        <DspKnobEqNeedles isOn={knobEq.enabled} glow={knobEq.texture} />
      )}
      <div className="dsp-knob-eq__deck">
        {KNOB_EQ_RANGES.map((range) => {
          const sweep = KNOB_EQ_SWEEPS[range];
          // Treble reads in kHz: five figures and a unit do not fit under
          // a small dial.
          const per = range === 'treble' ? 1000 : 1;
          return (
            <section key={range} className="dsp-knob-eq__range">
              <header className="dsp-band-head">
                <span className="dsp-band-title">{t(RANGE_NAMES[range])}</span>
                <span className="dsp-band-spec">{SPANS[range]}</span>
              </header>
              <div className="dsp-knob-eq__dials">
                <KnobEqDial
                  place={`knobEq.${range}.gain`}
                  label={t('dsp.eq.gain')}
                  value={knobEq[range].gainDb}
                  min={KNOB_EQ_LIMITS.gainDb.min}
                  max={KNOB_EQ_LIMITS.gainDb.max}
                  step={0.1}
                  unit="dB"
                  defaultValue={KNOB_EQ_DEFAULTS[range].gainDb}
                  isDisabled={isOff}
                  onChange={(gainDb) => turn(range, { gainDb })}
                  onCommit={onCommit}
                />
                <KnobEqDial
                  place={`knobEq.${range}.freq`}
                  label={t('dsp.exciter.bandFreq')}
                  value={knobEq[range].frequencyHz / per}
                  min={sweep.min / per}
                  max={sweep.max / per}
                  step={per === 1 ? 1 : 0.1}
                  unit={per === 1 ? 'Hz' : 'kHz'}
                  defaultValue={KNOB_EQ_DEFAULTS[range].frequencyHz / per}
                  isDisabled={isOff}
                  onChange={(value) =>
                    turn(range, { frequencyHz: value * per })
                  }
                  onCommit={onCommit}
                />
                <KnobEqDial
                  place={`knobEq.${range}.focus`}
                  label={t('dsp.knobEq.focus')}
                  value={Math.round(knobEq[range].focus * 100)}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  defaultValue={KNOB_EQ_DEFAULTS[range].focus * 100}
                  isDisabled={isOff}
                  onChange={(value) => turn(range, { focus: value / 100 })}
                  onCommit={onCommit}
                />
              </div>
            </section>
          );
        })}
        <section className="dsp-knob-eq__range dsp-knob-eq__range--texture">
          <header className="dsp-band-head">
            <span className="dsp-band-title">{t('dsp.exciter.texture')}</span>
          </header>
          <div className="dsp-knob-eq__texture">
            <div className="dsp-knob-eq__dial">
              <LabelledKnob
                place="knobEq.texture.texture"
                label={t('dsp.exciter.texture')}
                value={Math.round(knobEq.texture * 100)}
                min={0}
                max={100}
                step={1}
                unit="%"
                defaultValue={0}
                isDisabled={isOff}
                onChange={(value) => edit({ texture: value / 100 })}
                onCommit={onCommit}
              />
            </div>
            {/* The sound textures, one lit at a time: a lamp beside each
                name, the lit one as bright as Texture is turned up. */}
            <div
              className="dsp-knob-eq__voices"
              role="radiogroup"
              aria-label={t('dsp.knobEq.voices')}
            >
              {KNOB_EQ_VOICES.map((voice) => (
                <DeviceHand key={voice} id={`texture.voice=${voice}`}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={voice === knobEq.voice}
                    className={`dsp-knob-eq__voice${voice === knobEq.voice ? ' is-on' : ''}`}
                    title={t(VOICE_HINTS[voice])}
                    disabled={isOff}
                    onClick={() => {
                      if (voice !== knobEq.voice) {
                        edit({ voice });
                        onCommit();
                      }
                    }}
                  >
                    <span
                      className="dsp-knob-eq__lamp"
                      style={{
                        opacity:
                          voice === knobEq.voice
                            ? 0.35 + 0.65 * knobEq.texture
                            : undefined,
                      }}
                      aria-hidden="true"
                    />
                    {t(VOICE_NAMES[voice])}
                  </button>
                </DeviceHand>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default DspKnobEqFace;
