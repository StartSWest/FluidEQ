/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type {
  IKnobRing,
  IKnobStroke,
  ILampShape,
} from '../../common/controlsPack';
import { lampShapeClass } from '../store/controlsPackCss';
import {
  CENTRE,
  headLamp,
  litLampColour,
  litLamps,
  pointAt,
  round,
  sweepAngle,
} from './packDialLamps';

/** A knob's box is 72 units; a lamp stands at its share of it. */
const share = (units: number) => `${round((units / (CENTRE * 2)) * 100)}%`;

interface ILampPictureProps {
  id: string;
  run: 't' | 'v';
  place: number;
  stroke: IKnobStroke;
  lamps: NonNullable<IKnobStroke['lamps']>;
  shape: ILampShape;
  r: number;
  index: number;
  colour: string;
}

/**
 * One lamp drawn as the pack's picture, a stencil filled with its colour,
 * centred on its step: its top facing out from the knob's centre, or upright
 * as printed words stand.
 */
const LampPicture = ({
  id,
  run,
  place,
  stroke,
  lamps,
  shape,
  r,
  index,
  colour,
}: ILampPictureProps) => {
  const at = (index / (lamps.count - 1)) * 100;
  const { x, y } = pointAt(at, stroke.r ?? r);
  // The picture's top turned to point along the radius: the sweep's angle and a quarter.
  const turn = shape.face === 'out' ? round(sweepAngle(at) + 90) : 0;
  const style: CSSProperties = {
    left: share(x),
    top: share(y),
    width: share(shape.size),
    height: share(shape.size),
    opacity: stroke.opacity,
    backgroundColor: colour,
    transform: `translate(-50%, -50%) rotate(${turn}deg)`,
  };
  return (
    <span
      className={`knob__lamp ${lampShapeClass(id, run, place)}`}
      style={style}
    />
  );
};

interface IPackLampShapesProps {
  id: string;
  ring: IKnobRing;
  progress: number;
  arcStart: number;
  arcLength: number;
  showsArc: boolean;
}

/**
 * The lamps a pack draws as pictures (`controlsPack.ts`, `lamps.shape`):
 * every lamp of a track, and the lit ones of a value, the same ones a lamp
 * stroke drawn as stretches lights (`litLamps`), so the two read alike.
 */
const PackLampShapes = ({
  id,
  ring,
  progress,
  arcStart,
  arcLength,
  showsArc,
}: IPackLampShapesProps) => {
  const shaped = (stroke: IKnobStroke) => stroke.lamps?.shape !== undefined;
  if (!ring.track.some(shaped) && !ring.value.some(shaped)) {
    return null;
  }
  return (
    <span className="knob__lamps" aria-hidden="true">
      {ring.track.map((stroke, place) => {
        const { lamps } = stroke;
        const shape = lamps?.shape;
        if (!lamps || !shape) {
          return null;
        }
        return Array.from({ length: lamps.count }, (_, index) => (
          <LampPicture
            // A lamp is its stroke's place in the pack's list and its own along the ring.
            // eslint-disable-next-line react/no-array-index-key -- see above
            key={`t${place}-${index}`}
            id={id}
            run="t"
            place={place}
            stroke={stroke}
            lamps={lamps}
            shape={shape}
            r={ring.r}
            index={index}
            colour={`var(--ctl-t${place})`}
          />
        ));
      })}
      {ring.value.map((stroke, place) => {
        const { lamps } = stroke;
        const shape = lamps?.shape;
        if (!lamps || !shape) {
          return null;
        }
        const head = headLamp(lamps, progress);
        return litLamps(lamps, progress, arcStart, arcLength, showsArc).map(
          (index) => (
            <LampPicture
              // A lamp is its stroke's place in the pack's list and its own along the ring.
              // eslint-disable-next-line react/no-array-index-key -- see above
              key={`v${place}-${index}`}
              id={id}
              run="v"
              place={place}
              stroke={stroke}
              lamps={lamps}
              shape={shape}
              r={ring.r}
              index={index}
              colour={litLampColour(
                lamps,
                index,
                `--ctl-v${place}`,
                index === head,
              )}
            />
          ),
        );
      })}
    </span>
  );
};

export default PackLampShapes;
