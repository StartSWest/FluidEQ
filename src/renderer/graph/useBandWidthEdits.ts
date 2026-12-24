/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback } from 'react';
import type { IFilter } from '../../common/constants';
import { bandLayoutDefaults } from '../eq/bandLayoutDefaults';
import { useFluidEqContext } from '../utils/FluidEqContext';
import type { IBandWidthEdit } from './ChartController';
import type { IResponseCurves } from './useResponseCurves';

/**
 * How each band of the main graph has its Q set by the grips at its node's
 * sides (`BandWidthGrips.tsx`). `write` shows a Q at once and sends it on, as
 * Ctrl+scroll on the node does.
 */
const useBandWidthEdits = (
  playedWidthOf: IResponseCurves['playedWidthOf'],
  write: (filterId: string, quality: number) => void,
): ((filter: IFilter) => IBandWidthEdit) => {
  const { filters, eqBandDesign } = useFluidEqContext();
  return useCallback(
    (filter) => ({
      ...playedWidthOf(filter),
      onChange: (quality) => write(filter.id, quality),
      onHome: () => {
        // Asked for only here: it pairs every band with its layout's.
        const home = bandLayoutDefaults(
          Object.values(filters),
          eqBandDesign,
        ).get(filter.id);
        if (home && home.quality !== filter.quality) {
          write(filter.id, home.quality);
        }
      },
    }),
    [eqBandDesign, filters, playedWidthOf, write],
  );
};

export default useBandWidthEdits;
