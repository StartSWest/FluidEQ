/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { KeyboardEvent } from 'react';
import type { ICrossfadeSettings } from '../../common/dsp/chain';
import {
  clampCrossfadeShape,
  type ICrossfadePoint,
  type ICrossfadeShape,
} from '../../common/dsp/crossfadeShape';
import {
  DeviceHand,
  useDeviceControl,
  useDeviceDesk,
  useDeviceDrag,
} from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';
import type { IDspCrossfadeMeter } from './deckCrossfade';
import {
  CROSSFADE_HANDLE_LABELS,
  CROSSFADE_SIDES,
  crossfadeNudge,
  movedCrossfadeShape,
  type TCrossfadeSide,
} from './crossfadeHandles';
import '../styles/CrossfadeDevice.scss';

interface IProps {
  crossfade: ICrossfadeSettings;
  meter: IDspCrossfadeMeter;
  onShape: (next: ICrossfadeShape) => void;
  onCommit: () => void;
}

/**
 * The Crossfade where a theme's device draws the page: what no control on the
 * page says of itself (the curve in force, the shape's eight points), and the
 * points worked on the device's own picture. Nothing on a page with no device.
 */
const DspCrossfadeDevice = ({
  crossfade,
  meter,
  onShape,
  onCommit,
}: IProps) => {
  const { t } = useTranslation();
  const desk = useDeviceDesk();
  const { curve, shape, enabled } = crossfade;
  useDeviceControl('fade.curve', { value: curve });
  useDeviceControl('shape.points', { value: shape });
  // The curve a crossing was begun with, and nothing while none runs. The
  // device has it as a reading too, but only a control that says something
  // new has the still part of its picture drawn again, and that part is the
  // crossing's own while one runs.
  useDeviceControl('fade.running', {
    value: meter.active ? meter.curve : '',
  });
  useDeviceDrag('shape.points', {
    onDrag: (value) => onShape(clampCrossfadeShape(value)),
    onEnd: onCommit,
  });

  if (!desk || !enabled || curve !== 'custom') {
    return undefined;
  }

  const onKeyDown = (
    event: KeyboardEvent<HTMLSpanElement>,
    side: TCrossfadeSide,
    index: number,
    point: ICrossfadePoint,
  ) => {
    const nudge = crossfadeNudge(event.key, event.shiftKey);
    if (!nudge) {
      return;
    }
    event.preventDefault();
    onShape(
      movedCrossfadeShape(
        shape,
        side,
        index,
        point.at + nudge[0],
        point.gain + nudge[1],
      ),
    );
    onCommit();
  };

  // The pointer works the points on the picture itself (`DeviceDrags`), so
  // these are for the keyboard and a screen reader alone.
  return (
    <DeviceHand id="shape.points">
      <div>
        {CROSSFADE_SIDES.flatMap((side) =>
          shape[side].map((point, index) => (
            <span
              // The index is the identity here: a point never passes another.
              // eslint-disable-next-line react/no-array-index-key
              key={`${side}-${index}`}
              role="slider"
              tabIndex={0}
              aria-label={t(CROSSFADE_HANDLE_LABELS[side])}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(point.gain * 100)}
              onFocus={(event) => {
                // Which of the eight, before the hand round them says "one".
                event.stopPropagation();
                desk.near(`shape.points#${side}.${index}`);
              }}
              onKeyDown={(event) => onKeyDown(event, side, index, point)}
            />
          )),
        )}
      </div>
    </DeviceHand>
  );
};

export default DspCrossfadeDevice;
