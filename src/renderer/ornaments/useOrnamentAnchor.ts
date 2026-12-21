/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';

/**
 * The name a worn theme's ornaments find one dialog by (`DialogOrnaments`),
 * its own even with another dialog open over it: the dialog says it as its
 * `anchorName`. An id's punctuation is no CSS name's.
 */
export default function useOrnamentAnchor(): string {
  return `--dialog-${useId().replace(/\W/g, '')}`;
}
