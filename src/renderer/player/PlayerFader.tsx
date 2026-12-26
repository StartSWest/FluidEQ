/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { CSSProperties, PointerEvent, ReactNode } from 'react';
import WornCapLayers from '../store/WornCapLayers';
import ArrowButton from '../widgets/ArrowButton';
import faderTravel, {
  decimalsOf,
  gainText,
  type IFaderRange,
} from './faderTravel';

/**
 * One fader on the player's equalizer, drawn from zero.
 *
 * The player's own, not the EQ page's slider: what a listener reads off a
 * graphic equalizer at a glance is how far each band is from flat and which
 * way (Ivan, 2026-09-21), so the lit part of the track runs between the zero
 * line and the cap — up for a lift, down for a cut — rather than filling from
 * the bottom of the travel, which draws a full bar for a band doing nothing.
 *
 * The travel is the input's own: Chromium puts the cap's centre half a cap in
 * from each end of a range, so the two ends of the lit part are worked out
 * the same way in CSS (`--player-fader-cap` in `_miniPlayerEq.scss`) and the
 * cap and the fill cannot drift apart at any length.
 */
interface IPlayerFaderProps extends IFaderRange {
  /** What the fader is called, for assistive tech and the hover. */
  ariaLabel: string;
  /**
   * What goes over the fader: a band's frequency, or — for the preamp —
   * the key that switches Auto normalize (`MiniBands`).
   */
  label: ReactNode;
  value: number;
  /** The band's own colour, or the accent for the preamp. */
  colour: string;
  isDisabled: boolean;
  /** A bypassed band: its fader stays, without its colour. */
  isOff?: boolean;
  title?: string;
  /** Held, so the screen can read out what is being moved; false on release. */
  onHold: (isHeld: boolean) => void;
  onChange: (value: number) => void;
}

const PlayerFader = ({
  ariaLabel,
  label,
  value,
  min,
  max,
  step,
  zero,
  colour,
  isDisabled,
  isOff = false,
  title,
  onHold,
  onChange,
}: IPlayerFaderProps) => {
  const { toPosition, toStep, positionStep } = faderTravel({
    min,
    max,
    step,
    zero,
  });
  const decimals = decimalsOf(step);

  // One step up or down from where the band stands, as far as its travel goes.
  const nudge = (delta: number) =>
    onChange(
      Math.min(max, Math.max(min, Number((value + delta).toFixed(decimals)))),
    );

  // Ctrl+click puts a band back to flat, the gesture the EQ page's own
  // controls answer to.
  const onPointerDown = (event: PointerEvent<HTMLInputElement>) => {
    // A disabled input still hears a pointer go down, unlike a mouse: Ctrl+click
    // wrote a preamp that Auto normalize was setting.
    if (isDisabled) {
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      onChange(zero);
      return;
    }
    onHold(true);
  };

  return (
    <div
      className={`player-band${isOff ? ' is-off' : ''}`}
      style={
        {
          '--player-fader-colour': colour,
          '--player-fader-v': toPosition(value),
          '--player-fader-zero': toPosition(zero),
        } as CSSProperties
      }
      title={title}
    >
      <span className="player-band__hz">{label}</span>
      {/* The EQ page's own step arrows, held to repeat: a band moved a
          tenth of a decibel at a time, which the fader's travel is too short
          to do by hand. */}
      <ArrowButton
        name={ariaLabel}
        type="up"
        isDisabled={isDisabled}
        handleChange={() => nudge(step)}
      />
      <div className="player-band__slot">
        <span className="player-band__fill" aria-hidden="true" />
        {/* The cap is drawn, not the input's own: a range turned on its side
            is composited on its own layer, and each one rounds its thumb to
            the screen's pixels by itself — so a row of them drifts, two caps
            touching here and a hole there, however evenly the row was laid
            out (Ivan, 2026-09-21). Drawn here it stands on the same figure
            the lit part ends at, and rounds with the track behind it. */}
        <input
          type="range"
          className="player-band__input"
          aria-label={ariaLabel}
          // The input moves a position; assistive tech still hears the level.
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value > 0 ? '+' : ''}${value.toFixed(1)} dB`}
          min={0}
          max={1}
          step={positionStep}
          value={toPosition(value)}
          disabled={isDisabled}
          onChange={(event) => onChange(toStep(Number(event.target.value)))}
          onPointerDown={onPointerDown}
          onPointerUp={() => onHold(false)}
          onPointerCancel={() => onHold(false)}
          onFocus={() => onHold(true)}
          onBlur={() => onHold(false)}
        />
        <span className="player-band__cap" aria-hidden="true">
          <WornCapLayers />
        </span>
      </div>
      <ArrowButton
        name={ariaLabel}
        type="down"
        isDisabled={isDisabled}
        handleChange={() => nudge(-step)}
      />
      {/* What the band is set to, under it: the figure a graphic equalizer
          is read by, which the fader alone only draws. */}
      <span
        className={`player-band__value${value === zero ? ' is-flat' : ''}`}
        aria-hidden="true"
      >
        {gainText(value)}
      </span>
    </div>
  );
};

export default PlayerFader;
