/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import { isOrnamentEdge, isUprightEdge } from '../../common/lookPackOrnaments';
import type { IDrawnOrnament } from '../store/wornOrnaments';

/** The custom properties `ThemeOrnaments.scss` places an ornament by. */
type TOrnamentStyle = CSSProperties & Record<`--${string}`, string>;

const px = (value: number) => `${value}px`;

/**
 * One ornament: its picture, and the lights laid over it. Decoration alone:
 * it says nothing to a screen reader and lets every press through.
 */
export default function Ornament({
  ornament,
  anchor,
  yieldsToOutside = false,
}: {
  ornament: IDrawnOrnament;
  /** The name of the box it hangs on; none for the window's own top and the graph's. */
  anchor?: string;
  /** Not drawn while the window shows the same edge's outside. */
  yieldsToOutside?: boolean;
}) {
  const [x, y] = ornament.at ?? [0, 0];
  const style: TOrnamentStyle = {
    '--ornament-width': px(ornament.width),
    '--ornament-height': px(ornament.height),
    '--ornament-ratio': `${ornament.width / ornament.height}`,
    '--ornament-overlap': px(ornament.overlap ?? 0),
    '--ornament-past': px(ornament.past ?? 0),
    '--ornament-x': px(x),
    '--ornament-y': px(y),
    ...(anchor === undefined ? {} : { positionAnchor: anchor }),
  };
  return (
    <span
      className={`theme-ornament theme-ornament--${isOrnamentEdge(ornament.place) ? 'edge' : 'corner'}`}
      data-place={ornament.place}
      data-upright={isUprightEdge(ornament.place) || undefined}
      data-window={ornament.window}
      data-yields={yieldsToOutside || undefined}
      style={style}
      aria-hidden="true"
    >
      <span style={{ backgroundImage: `url("${ornament.url}")` }} />
      {ornament.lightUrls.map((url) => (
        <span
          key={url}
          className="theme-ornament__light"
          style={{ backgroundImage: `url("${url}")` }}
        />
      ))}
    </span>
  );
}
