/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type {
  IKnobRecipe,
  IKnobStroke,
  IKnobTurned,
} from '../../common/controlsPack';
import type { ILookPack } from '../../common/lookPack';
import ControlLayers from '../store/ControlLayers';
import type { IKnobDialProps } from './KnobDial';
import PackLampShapes from './PackLampShapes';
import {
  CENTRE,
  SWEEP_DEG,
  SWEEP_START_DEG,
  TRAVEL,
  headLamp,
  litLampColour,
  litLamps,
  pointAt,
  round,
} from './packDialLamps';

export { litLamps } from './packDialLamps';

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
 * where the dial points at it and the pack says so (`litLampColour`).
 */
const Lamp = ({ stroke, lamps, index, r, colour, isHead }: ILampProps) => {
  const lamp = lampLength(lamps);
  const at = (index / (lamps.count - 1)) * TRAVEL - lamp / 2;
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
      style={{ stroke: litLampColour(lamps, index, colour, isHead) }}
      transform={`rotate(${round(SWEEP_START_DEG + at * 3.6)} ${CENTRE} ${CENTRE})`}
    />
  );
};

/**
 * Where a turned body's picture stands for an angle of the dial: the nearest
 * of its steps through one flute, as a `background-position`.
 */
export const turnedStep = (
  { frames, period }: IKnobTurned,
  turn: number,
): string => {
  const flute = ((turn % period) + period) % period;
  const step = Math.round((flute / period) * frames) % frames;
  return `${round((step / (frames - 1)) * 100)}%`;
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
  const { ring, marks, turned } = knob;
  const dash = `${(TRAVEL * arcLength) / 100} 100`;
  // Negative, because a dash pattern offset backwards begins that far along
  // the path: the value of a bipolar dial starts at its middle.
  const offset = -(TRAVEL * arcStart) / 100;
  const turn = ((progress - 50) / 100) * SWEEP_DEG;
  const layersStyle = {
    '--ctl-turn': `${Math.round(turn * 100) / 100}deg`,
    '--ctl-lit': Math.round(progress) / 100,
    ...(turned && { '--ctl-step': turnedStep(turned, turn) }),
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
            isTurned={turned !== undefined}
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
        {ring?.track.map((stroke, index) =>
          stroke.lamps?.shape ? null : (
            <Stroke
              // A stroke is its place in the pack's own list, which never reorders.
              // eslint-disable-next-line react/no-array-index-key -- see above
              key={`t${index}`}
              stroke={stroke}
              r={ring.r}
              colour={`var(--ctl-t${index})`}
              dash={`${TRAVEL} ${100 - TRAVEL}`}
            />
          ),
        )}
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
            !lamps.shape &&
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
                  isHead={index === headLamp(lamps, progress)}
                />
              ),
            )
          );
        })}
      </svg>
      {ring && (
        <PackLampShapes
          id={pack.id}
          ring={ring}
          progress={progress}
          arcStart={arcStart}
          arcLength={arcLength}
          showsArc={showsArc}
        />
      )}
      <span className="knob__layers" style={layersStyle}>
        <ControlLayers
          pack={pack}
          part="k"
          layers={knob.layers}
          place="over"
          isTurned={turned !== undefined}
        />
      </span>
    </>
  );
};

export default PackDial;
