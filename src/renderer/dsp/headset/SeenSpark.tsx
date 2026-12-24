/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { memo, useMemo } from 'react';
import { responseOfText } from '../../eq/correctionResponse';

const WIDTH = 67;
const HEIGHT = 26;
/** The least the scale reaches, as the app's own small curves: 6 dB. */
const LEAST_DB = 6;

/** A curve's shape on a row of a theme's device: one line, in its ink. */
const SeenSpark = memo(({ text }: { text: string }) => {
  const path = useMemo(() => {
    const response = responseOfText(text);
    if (!response) {
      return undefined;
    }
    const reach = response.reduce(
      (most, db) => Math.max(most, Math.ceil(Math.abs(db) / 3) * 3),
      LEAST_DB,
    );
    return response
      .map((db, index) => {
        const x = (index / (response.length - 1)) * WIDTH;
        const y = HEIGHT / 2 - (db / reach) * (HEIGHT / 2 - 1);
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join('');
  }, [text]);
  return (
    <svg
      className="seen-row__curve"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {path && <path d={path} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
});

export default SeenSpark;
