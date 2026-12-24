/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import type { ILookFrame } from '../../common/lookFrame';
import type { IDevicePlan } from './devicePiece';

type TOutside = Pick<IDevicePlan, 'width' | 'height'>;

interface IBox {
  inset: number;
  radius: number;
}

/** A box with round corners, drawn clockwise from its top left. */
const roundBox = (
  { width, height }: TOutside,
  { inset, radius }: IBox,
): string => {
  const across = width - 2 * inset - 2 * radius;
  const down = height - 2 * inset - 2 * radius;
  const turn = `a${radius} ${radius} 0 0 1`;
  return [
    `M${inset + radius} ${inset}`,
    `h${across}${turn} ${radius} ${radius}`,
    `v${down}${turn} ${-radius} ${radius}`,
    `h${-across}${turn} ${-radius} ${-radius}`,
    `v${-down}${turn} ${radius} ${-radius}z`,
  ].join('');
};

/** A picture's address for as long as it is shown. */
const useAddress = (bytes: ArrayBuffer | undefined): string | undefined => {
  const [address, setAddress] = useState<string>();
  useEffect(() => {
    if (!bytes) {
      return undefined;
    }
    const made = URL.createObjectURL(new Blob([bytes]));
    setAddress(made);
    return () => {
      setAddress(undefined);
      URL.revokeObjectURL(made);
    };
  }, [bytes]);
  return address;
};

interface IDeviceFrameProps {
  frame: ILookFrame;
  /** Its picture's own bytes, where it has one. */
  image?: ArrayBuffer;
  plan: IDevicePlan;
}

/**
 * The theme's edge over a page's drawing (`common/lookFrame.ts`), and round it
 * by its depth. Laid over and not under: a corner may hang a little way into
 * the page, and its shadow falls on it.
 */
const DeviceFrame = ({ frame, image, plan }: IDeviceFrameProps) => {
  const { depth, radius, rim, line, picture } = frame;
  const address = useAddress(image);
  const outside = {
    width: plan.width + depth.left + depth.right,
    height: plan.height + depth.top + depth.bottom,
  };
  // A stroke is drawn on both sides of its path: the path is its middle.
  const middle = line && {
    inset: line.inset + line.width / 2,
    radius: Math.max(0, line.radius - line.width / 2),
  };
  return (
    <div className="device-frame" aria-hidden="true">
      {picture && address && (
        <div
          className="device-frame__picture"
          style={{
            borderImageSource: `url("${address}")`,
            borderImageSlice: `${(100 * picture.slice) / picture.size}%`,
            borderImageWidth: `calc(${picture.slice} * var(--hand-unit))`,
            borderImageRepeat: picture.repeat,
          }}
        />
      )}
      {line && middle && (
        <svg viewBox={`0 0 ${outside.width} ${outside.height}`}>
          {rim && (
            <path
              d={`${roundBox(outside, { inset: 0, radius })}${roundBox(outside, middle)}`}
              fill={rim}
              fillRule="evenodd"
            />
          )}
          <path
            d={roundBox(outside, middle)}
            fill="none"
            stroke={line.colour}
            strokeWidth={line.width}
          />
        </svg>
      )}
    </div>
  );
};

export default DeviceFrame;
