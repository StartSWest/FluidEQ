/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Knob from '../widgets/Knob';
import { toneTravel } from '../../common/tone';
import { useTranslation } from '../utils/I18nContext';
import EqCutKnob from './EqCutKnob';
import ToneTiltEnds from './ToneTiltEnds';
import { TONE_CONTROLS } from './useTone';
import useLayerWake from './useLayerWake';
import { type TEqPageActions } from './useEqPageActions';

/**
 * The Tone tab: the low cut, Bass, Mid, Treble and Tilt, and the high cut,
 * on dials across the tab, the cuts either side as they sit on the graph. It
 * stood in the band editor's row while no band was selected; with a tab of
 * its own it is there whether or not a band is, and says what it is: a layer
 * of its own, drawn as the Tone line, that leaves the bands alone.
 *
 * Tilt has no one place on the graph to name it by, so its dial carries the
 * two directions it turns the sound, at the ends of its travel.
 */
const EqToneTab = ({
  actions,
}: {
  /** What its dials read and turn: the page's, or Help's made-up Tone. */
  actions: Pick<
    TEqPageActions,
    'tone' | 'isToneDisabled' | 'turnTone' | 'resetTone'
  >;
}) => {
  const { t } = useTranslation();
  const { tone, isToneDisabled, turnTone, resetTone } = actions;
  // The six dials, cuts included, are the Tone (`eqCutsHeard`): switched off
  // in the curves menu they go quiet and the first press on one switches it
  // back on, as Your EQ's bands do (`useLayerWake`).
  const toneWake = useLayerWake('tone');
  return (
    <div className="eq-tone-tab">
      <div
        className={`eq-flat-editor eq-flat-editor--tone${
          toneWake.isOff ? ' is-layer-off' : ''
        }`}
        onPointerDownCapture={toneWake.onPointerDownCapture}
        onWheelCapture={toneWake.onWheelCapture}
        onKeyDownCapture={toneWake.onKeyDownCapture}
      >
        <EqCutKnob cut="low" />
        {TONE_CONTROLS.map(({ knob, labelKey }) => {
          const dial = (
            <Knob
              name={t(labelKey)}
              value={tone[knob]}
              min={-toneTravel(knob)}
              max={toneTravel(knob)}
              isDisabled={isToneDisabled}
              step={0.1}
              unit="dB"
              defaultValue={0}
              onReset={() => resetTone(knob)}
              handleChange={(newValue) => turnTone(knob, newValue)}
            />
          );
          return (
            <div
              key={knob}
              className="eq-flat-editor__control eq-flat-editor__control--centred"
              title={knob === 'tilt' ? t('eq.tone.tiltHint') : undefined}
            >
              <span>{t(labelKey)}</span>
              {knob === 'tilt' ? (
                <ToneTiltEnds value={tone.tilt} isDisabled={isToneDisabled}>
                  {dial}
                </ToneTiltEnds>
              ) : (
                dial
              )}
            </div>
          );
        })}
        <EqCutKnob cut="high" />
      </div>
      <p className="eq-tone-tab__note">
        <span className="eq-tone-tab__swatch" aria-hidden="true" />
        {t('eq.tone.note')}
      </p>
    </div>
  );
};

export default EqToneTab;
