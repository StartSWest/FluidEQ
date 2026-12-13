/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type { IKnobRecipe, IKnobStroke } from '../../common/controlsPack';
import type { ILookPack } from '../../common/lookPack';
import ControlLayers from '../store/ControlLayers';
import type { IKnobDialProps } from './KnobDial';

/** The sweep runs 270° from the lower left, as the app's own knob's does. */
const SWEEP_START_DEG = 135;
const SWEEP_DEG = 270;
const CENTRE = 36;
/** A ring's length is 100; its travel is the first 75 of it. */
const TRAVEL = 75;

const pointAt = (share: number, radius: number) => {
  const angle = ((SWEEP_START_DEG + (share / 100) * SWEEP_DEG) * Math.PI) / 180;
  return {
    x: CENTRE + radius * Math.cos(angle),
    y: CENTRE + radius * Math.sin(angle),
  };
};

const round = (value: number) => Math.round(value * 1000) / 1000;

/** How long a stroke's lamp is, along the ring's hundred. */
const lampLength = ({ count, fill }: NonNullable<IKnobStroke['lamps']>) =>
  round((TRAVEL / (count - 1)) * fill);

/**
 * A stroke's lamps, as a dash: one at each even step from the travel's start
 * to its end, the last gap running on over the rest of the ring, so no lamp
 * stands where the travel is not. The stroke is turned back by half a lamp
 * (`Stroke`), so each lamp is centred on its step.
 */
const lampDash = (lamps: NonNullable<IKnobStroke['lamps']>) => {
  const lamp = lampLength(lamps);
  const gap = round(TRAVEL / (lamps.count - 1) - lamp);
  return [
    ...Array.from({ length: lamps.count - 1 }, () => `${lamp} ${gap}`),
    `${lamp} 100`,
  ].join(' ');
};

interface IStrokeProps {
  stroke: IKnobStroke;
  r: number;
  colour: string;
  /** The stretch of the ring drawn; unset, its group's. */
  dash?: string;
}

/** One stroke round the ring, turned onto the sweep's start as the app's own knob's are. */
const Stroke = ({ stroke, r, colour, dash }: IStrokeProps) => (
  <circle
    cx={CENTRE}
    cy={CENTRE}
    r={stroke.r ?? r}
    fill="none"
    pathLength="100"
    strokeWidth={stroke.width}
    strokeOpacity={stroke.opacity}
    strokeLinecap={stroke.ends}
    strokeDasharray={stroke.lamps ? lampDash(stroke.lamps) : dash}
    style={{ stroke: colour }}
    transform={`rotate(${
      stroke.lamps
        ? round(SWEEP_START_DEG - (lampLength(stroke.lamps) / 2) * 3.6)
        : SWEEP_START_DEG
    } ${CENTRE} ${CENTRE})`}
  />
);

/**
 * The lamps a lamp ring's value lights, whole: each the value's stretch
 * reaches, so a lamp lights as a printed mark under a lit stretch would and
 * is never cut in half where the stretch ends. The one the dial points at
 * lights too on a dial showing no stretch, to say where it stands, and on a
 * ring that lifts its head (`lift`), which is where the dial stands.
 */
export const litLamps = (
  { count, fill, lift }: NonNullable<IKnobStroke['lamps']>,
  progress: number,
  from: number,
  length: number,
  showsArc: boolean,
) => {
  const step = 100 / (count - 1);
  // Half a lamp, along the travel's hundred.
  const half = (step * fill) / 2;
  const head = Math.round((progress / 100) * (count - 1));
  if (!showsArc) {
    return [head];
  }
  return Array.from({ length: count }, (_, index) => index).filter(
    (index) =>
      (lift !== undefined && index === head) ||
      (index * step + half >= from && index * step - half <= from + length),
  );
};

interface ILampProps {
  stroke: IKnobStroke;
  lamps: NonNullable<IKnobStroke['lamps']>;
  index: number;
  r: number;
  /** The stroke's colour variable; its run's end is the same name with `-to`. */
  colour: string;
  /** Whether the dial points at this lamp. */
  isHead: boolean;
}

/**
 * One lit lamp of a lamp stroke, at its place along the travel, centred on
 * it: in the colour its place along the run gives it, lifted towards white
 * where the dial points at it and the pack says so.
 */
const Lamp = ({ stroke, lamps, index, r, colour, isHead }: ILampProps) => {
  const lamp = lampLength(lamps);
  const along = index / (lamps.count - 1);
  const at = along * TRAVEL - lamp / 2;
  const own = `color-mix(in oklab, var(${colour}), var(${colour}-to) ${round(along * 100)}%)`;
  const lift = isHead ? (lamps.lift ?? 0) : 0;
  return (
    <circle
      cx={CENTRE}
      cy={CENTRE}
      r={stroke.r ?? r}
      fill="none"
      pathLength="100"
      strokeWidth={stroke.width}
      strokeOpacity={stroke.opacity}
      strokeLinecap={stroke.ends}
      strokeDasharray={`${lamp} 100`}
      style={{
        stroke:
          lift > 0
            ? `color-mix(in oklab, ${own}, white ${round(lift * 100)}%)`
            : own,
      }}
      transform={`rotate(${round(SWEEP_START_DEG + at * 3.6)} ${CENTRE} ${CENTRE})`}
    />
  );
};

interface IPackDialProps extends IKnobDialProps {
  pack: ILookPack;
  knob: IKnobRecipe;
}

/**
 * A KNOB FROM THE STORE (`controlsPack.ts`), drawn by the app on the same
 * 72-unit box, with the value at the same place on the same sweep, as the
 * app's own knob (`KnobDial`), so nothing round it moves when the choice
 * changes. Its ring and marks are strokes of the pack's colours; its body
 * is the pack's pictures, each turning with the value or lighting with it
 * as the pack says (`ControlLayers`, `ControlsPack.scss`). The gesture, the
 * reading and the focus are the knob's own (`KnobView`).
 *
 * A lamp stroke is cut into lamps along the whole travel; its value lights
 * whole lamps, the ones the value covers (`litLamps`), so a lamp is never
 * cut in half by where the value ends.
 */
const PackDial = ({
  pack,
  knob,
  progress,
  arcStart,
  arcLength,
  showsArc,
  detents,
}: IPackDialProps) => {
  const { ring, marks } = knob;
  const dash = `${(TRAVEL * arcLength) / 100} 100`;
  // Negative, because a dash pattern offset backwards begins that far along
  // the path: the value of a bipolar dial starts at its middle.
  const offset = -(TRAVEL * arcStart) / 100;
  const turn = ((progress - 50) / 100) * SWEEP_DEG;
  const layersStyle = {
    '--ctl-turn': `${Math.round(turn * 100) / 100}deg`,
    '--ctl-lit': Math.round(progress) / 100,
  } as CSSProperties;
  const hasUnder = knob.layers.some((layer) => layer.place === 'under');
  return (
    <>
      {hasUnder && (
        <span className="knob__layers knob__layers--under" style={layersStyle}>
          <ControlLayers
            pack={pack}
            part="k"
            layers={knob.layers}
            place="under"
          />
        </span>
      )}
      <svg className="knob__dial" viewBox="0 0 72 72" aria-hidden="true">
        {marks &&
          detents.map((at) => {
            const { x, y } = pointAt(at, marks.r);
            return (
              <circle
                key={at}
                cx={x}
                cy={y}
                r={marks.size}
                style={{ fill: 'var(--ctl-m)' }}
              />
            );
          })}
        {ring?.track.map((stroke, index) => (
          <Stroke
            // A stroke is its place in the pack's own list, which never reorders.
            // eslint-disable-next-line react/no-array-index-key -- see above
            key={`t${index}`}
            stroke={stroke}
            r={ring.r}
            colour={`var(--ctl-t${index})`}
            dash={`${TRAVEL} ${100 - TRAVEL}`}
          />
        ))}
        {showsArc && ring && (
          <g strokeDasharray={dash} strokeDashoffset={offset}>
            {ring.value
              .filter((stroke) => !stroke.lamps)
              .map((stroke) => (
                <Stroke
                  key={`v${ring.value.indexOf(stroke)}`}
                  stroke={stroke}
                  r={ring.r}
                  colour={`var(--ctl-v${ring.value.indexOf(stroke)})`}
                />
              ))}
          </g>
        )}
        {ring?.value.map((stroke, place) => {
          const { lamps } = stroke;
          return (
            lamps &&
            litLamps(lamps, progress, arcStart, arcLength, showsArc).map(
              (index) => (
                <Lamp
                  // A lamp is its stroke's place in the pack's list and its own along the ring.
                  // eslint-disable-next-line react/no-array-index-key -- see above
                  key={`l${place}-${index}`}
                  stroke={stroke}
                  lamps={lamps}
                  index={index}
                  r={ring.r}
                  colour={`--ctl-v${place}`}
                  isHead={
                    index === Math.round((progress / 100) * (lamps.count - 1))
                  }
                />
              ),
            )
          );
        })}
      </svg>
      <span className="knob__layers" style={layersStyle}>
        <ControlLayers pack={pack} part="k" layers={knob.layers} place="over" />
      </span>
    </>
  );
};

export default PackDial;
