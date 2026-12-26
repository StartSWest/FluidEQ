/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useState } from 'react';
import SceneLookIcon from '../icons/SceneLookIcon';
import { drawnStyleThumbnail, type IDrawnStyle } from '../utils/drawnStyles';
import { useLookThumbnail } from './lookThumbnails';

/**
 * The picture of a graph style with its own drawing on the picker's tiles:
 * one frame of it, drawn by the scene engine as a scene's is, once for each
 * version.
 */
export default function DrawnStyleStill({ style }: { style: IDrawnStyle }) {
  const [element, setElement] = useState<HTMLSpanElement | null>(null);
  const picture = useMemo(() => drawnStyleThumbnail(style), [style]);
  const thumbnail = useLookThumbnail(picture, element);
  return (
    <span
      ref={setElement}
      className={`look-picker__thumb look-picker__thumb--${thumbnail.state}`}
      aria-hidden="true"
    >
      {thumbnail.state === 'ready' ? (
        <img src={thumbnail.url} alt="" draggable={false} />
      ) : (
        <SceneLookIcon
          className="look-picker__thumb-glyph"
          swatch={style.pack.swatch}
          lookId={style.lookId}
        />
      )}
    </span>
  );
}
