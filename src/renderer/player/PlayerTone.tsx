/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback } from 'react';
import { MAX_GAIN, PREAMP_MIN_GAIN } from 'common/constants';
import { ErrorDescription } from 'common/errors';
import { toneTravel } from 'common/tone';
import useAutoPreAmp from '../components/useAutoPreAmp';
import EqToolGroup from '../eq/EqToolGroup';
import ToneTiltEnds from '../eq/ToneTiltEnds';
import { isToneInUse, resetToneAndCuts } from '../eq/toneCuts';
import useLayerWake from '../eq/useLayerWake';
import useTone, { TONE_CONTROLS } from '../eq/useTone';
import MenuIcon from '../icons/MenuIcon';
import { useCurrentEngine } from '../utils/audioEngineContext';
import { useEnginePreamp, useEnginePreampReader } from '../utils/enginePreamp';
import { setMainPreAmp } from '../utils/equalizerApi';
import { useFluidEqContext, useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import Button from '../widgets/Button';
import ToneKnob from '../widgets/ToneKnob';
import type { TPlayerPage } from './PlayerMarkMenu';
import PlayerPunch from './PlayerPunch';
import PlayerToolRow from './PlayerToolRow';
import PlayerViewTools from './PlayerViewTools';

/**
 * The equalizer's other face: Bass, Mid and Treble, the EQ page's own three
 * dials with the EQ page's own values — one copy of them for the window
 * (`useTone`), so a dial turned here stands where it was left when the full
 * app comes back — and the preamp before them, the side bar's own (Ivan,
 * 2026-10-25, the one amp: "your three tone knobs and the preamp").
 * Ctrl+click puts one back to flat. Under them Punch's line, as under the
 * faders (`PlayerPunch`), and then the EQ page's Tone tools:
 * Reset Tone, which puts the three dials and the cuts back together, as the
 * page's does, where the faders' face has its band tools, and then the same
 * right half as under the faders (Ivan, 2026-11-28: "en tone muestra lo
 * mismo ... las curvas y eq mode y auto eq same icons to the right").
 *
 * The preamp is the side bar's dial in every way: -60 to +20 with unity at
 * the top of its sweep, and under Auto normalize set for the listener —
 * drawn where it stands, reading AUTO, and not turnable until its name, which
 * is the Auto switch, hands it back.
 */
const PlayerTone = ({
  onOpenPage,
}: {
  onOpenPage: (page: TPlayerPage) => void;
}) => {
  const { t } = useTranslation();
  const { tone, isDisabled, turnTone, resetTone, resetAllTone } = useTone();
  const eq = useFluidEqContext();
  const { isAutoPreAmpOn, isEnabled, preAmp, setGlobalError, setPreAmp } = eq;
  // With the equalizer switched off nothing here is heard, so nothing here
  // turns: the faders' face locks the same way (`MiniBands`). The dials
  // turned with the power off (Ivan, 2026-12-18: "if engine is off I cannot
  // change tone, it needs to be disabled").
  const isLocked = !isEnabled || isDisabled;
  const { eqCuts, refreshState } = useFluidEqLayers();
  const auto = useAutoPreAmp();
  // The four dials are the Tone, the preamp is not: switched off in the
  // curves menu they go quiet and a press on one switches it back on, as on
  // the EQ page's Tone tab (`useLayerWake`).
  const toneWake = useLayerWake('tone');
  const isFluid = useCurrentEngine() === 'fluid';
  useEnginePreampReader(isFluid && isAutoPreAmpOn, eq);
  const livePreamp = useEnginePreamp();
  const automaticPreamp = livePreamp?.enabled ? livePreamp.gainDb : 0;
  const shownPreamp = isFluid && isAutoPreAmpOn ? automaticPreamp : preAmp;
  // Shown first, written second, as the side bar's dial does: a drag that
  // waited on every write froze the knob a moment behind the hand.
  const setGain = useCallback(
    async (gain: number) => {
      setPreAmp(gain);
      try {
        await setMainPreAmp(gain);
      } catch (e) {
        setGlobalError(e as ErrorDescription);
      }
    },
    [setGlobalError, setPreAmp],
  );

  const resetToneTab = async () => {
    try {
      await resetToneAndCuts(resetAllTone, eqCuts);
    } catch (e) {
      setGlobalError(e as ErrorDescription);
    }
    await refreshState();
  };

  return (
    <>
      <div className={`player-tone${isLocked ? ' is-locked' : ''}`}>
        {/* The preamp first, at the left, and its name is its Auto switch, as
          the word under the faders' preamp is (Ivan, 2026-10-25: "no sense
          showing preamp if not able to set it as manual, and put it on the
          left"): its reading's AUTO lit while the app sets it, and a press
          hands it to the dial. The lit AUTO stands in the reading, not
          beside the name: beside it, the name's line needed up to 136px and
          held five dials to 64px (Ivan, 2026-11-30: "put these controls bit
          bigger"). */}
        <ToneKnob
          name={t('sidebar.preamp')}
          label={
            <button
              type="button"
              className={`player-tone__auto${auto.isOn ? ' is-on' : ''}`}
              aria-pressed={auto.isOn}
              disabled={auto.isDisabled}
              title={
                auto.isOn ? t('sidebar.preampAuto') : t('player.eq.autoHint')
              }
              onClick={() => {
                auto.toggle().catch(() => undefined);
              }}
            >
              {t('sidebar.preamp')}
            </button>
          }
          value={shownPreamp}
          min={PREAMP_MIN_GAIN}
          max={MAX_GAIN}
          centre={0}
          isDisabled={isLocked || isAutoPreAmpOn}
          step={0.1}
          unit={isAutoPreAmpOn ? t('sidebar.autoLabel') : 'dB'}
          defaultValue={0}
          handleChange={setGain}
        />
        <div
          className={`player-tone__layer${toneWake.isOff ? ' is-layer-off' : ''}`}
          onPointerDownCapture={toneWake.onPointerDownCapture}
          onWheelCapture={toneWake.onWheelCapture}
          onKeyDownCapture={toneWake.onKeyDownCapture}
        >
          {TONE_CONTROLS.map(({ knob, labelKey }) => {
            const dial = (
              <ToneKnob
                key={knob}
                name={t(labelKey)}
                value={tone[knob]}
                min={-toneTravel(knob)}
                max={toneTravel(knob)}
                isDisabled={isLocked}
                step={0.1}
                unit="dB"
                defaultValue={0}
                onReset={() => resetTone(knob)}
                handleChange={(value) => turnTone(knob, value)}
              />
            );
            return knob === 'tilt' ? (
              <ToneTiltEnds key={knob} value={tone.tilt} isDisabled={isLocked}>
                {dial}
              </ToneTiltEnds>
            ) : (
              dial
            );
          })}
        </div>
      </div>
      <PlayerPunch />
      <PlayerToolRow>
        <EqToolGroup caption={t('eq.tone')}>
          <Button
            ariaLabel={t('eq.tone.reset')}
            title={t('eq.tone.reset')}
            isDisabled={isLocked || !isToneInUse(tone, eqCuts)}
            className="small subtle"
            handleChange={() => {
              resetToneTab().catch(() => undefined);
            }}
          >
            <MenuIcon name="reset" className="eq-toolbar__icon" />
            <span className="eq-toolbar__word">{t('eq.tone.reset')}</span>
          </Button>
        </EqToolGroup>
        <PlayerViewTools onOpenPage={onOpenPage} />
      </PlayerToolRow>
    </>
  );
};

export default PlayerTone;
