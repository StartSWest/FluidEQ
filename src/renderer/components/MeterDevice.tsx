/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect, useMemo, useState, type CSSProperties } from 'react';
import DevicePanel from '../device/DevicePanel';
import type { IDevicePiece, IDevicePlan } from '../device/devicePiece';
import { useDeviceControl, useDevicePlan } from '../device/deviceStage';
import { meterFit, meterPlaceOf } from '../device/meterWindow';
import startFrontColumnReader from '../device/readers/frontColumn';
import { leaveDevice } from '../device/wornDevices';
import {
  FRONT_COLUMN,
  FrontReadings,
  useFrontSound,
} from '../shell/frontSound';
import '../styles/FrontDevices.scss';

/** The column's other hands, told at rest: they are drawn, and never seen. */
const AT_REST = {
  power: { value: true },
  preamp: { value: 0, text: { text: '0.00', unit: 'dB', min: -60, max: 20 } },
  autoNormalize: { value: true },
  punch: { value: 0, text: { text: '0.0', unit: 'dB', min: 0, max: 9 } },
  'punch.kind': { value: 'tight' },
  graph: { value: true },
};

function RestingHand({ id }: { id: keyof typeof AT_REST }) {
  useDeviceControl(id, AT_REST[id]);
  return undefined;
}

/** Hears where the drawing's parts stand, each time it is drawn to a size. */
function HearPlan({ onPlan }: { onPlan: (plan: IDevicePlan) => void }) {
  const plan = useDevicePlan();
  useLayoutEffect(() => {
    if (plan) {
      onPlan(plan);
    }
  }, [plan, onPlan]);
  return undefined;
}

/** The window over the drawing, for the stylesheet: the meter's own place. */
const windowOf = (plan: IDevicePlan | undefined): CSSProperties | undefined => {
  const place = plan && meterPlaceOf(plan);
  return place
    ? ({
        '--meter-x': place.x,
        '--meter-y': place.y,
        '--meter-w': place.w,
        '--meter-h': place.h,
        '--meter-right': plan.width - place.x - place.w,
        '--meter-foot': plan.height - place.y - place.h,
      } as CSSProperties)
    : undefined;
};

/**
 * The output meter as a theme draws it, in FluidEQ's own column: a meter of
 * the Store worn alone, or a theme's with another knob beside it.
 */
export default function MeterDevice({ piece }: { piece: IDevicePiece }) {
  const { sound, isSounding } = useFrontSound();
  // Of the drawing it was said by: the last one's place is not this one's.
  const [said, setSaid] = useState<{
    piece: IDevicePiece;
    plan: IDevicePlan;
  }>();
  const plan = said?.piece === piece ? said.plan : undefined;
  // What stands over the meter, from the first plan: later ones are drawn to
  // a height worked out from it, and must not move it.
  const [over, setOver] = useState<{ piece: IDevicePiece; height: number }>();
  const known = over?.piece === piece ? over.height : undefined;
  const fit = useMemo(() => meterFit(known), [known]);
  const hear = useMemo(
    () => (next: IDevicePlan) => {
      setSaid({ piece, plan: next });
      const place = meterPlaceOf(next);
      setOver((was) =>
        was?.piece === piece || !place
          ? was
          : { piece, height: next.height - place.h },
      );
    },
    [piece],
  );
  return (
    <div className="side-bar__meter-device" style={windowOf(plan)}>
      <DevicePanel
        piece={piece}
        fit={fit}
        isSounding={isSounding}
        isOn
        onFailed={(why) => leaveDevice('meter', FRONT_COLUMN, why)}
      >
        <FrontReadings start={() => startFrontColumnReader(sound)} />
        <HearPlan onPlan={hear} />
        <RestingHand id="power" />
        <RestingHand id="preamp" />
        <RestingHand id="autoNormalize" />
        <RestingHand id="punch" />
        <RestingHand id="punch.kind" />
        <RestingHand id="graph" />
      </DevicePanel>
    </div>
  );
}
