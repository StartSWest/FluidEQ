/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import type { IDspSettings } from '../../common/dsp/chain';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import changedDspStages from './changedStages';
import { dspStagesOn, turnDspStage } from './dspStageSwitch';
import { dspSectionOf, OPEN_DSP_SECTION_EVENT } from './openSection';
import { isRackStage, type TDspSection } from './sections';
import useCurveSwitch from './useCurveSwitch';
import useHeadsetSwitch from './useHeadsetSwitch';

/**
 * What the DSP page's rail shows on each row: whether the filter is on,
 * whether it was changed since its preset was picked, and what its switch
 * does. The rack's stages turn through `patch`, as the card's own switch goes
 * (`DspStageCards`), so both switches always read the same; the Curve is the
 * Preset layer's own switch (`useCurveSwitch`), the one its card wears.
 */
export const useDspRail = (
  settings: IDspSettings,
  patch: (next: Partial<IDspSettings>, preservePreset: boolean) => void,
  onCommit: () => void,
) => {
  const curveSwitch = useCurveSwitch();
  const headsetSwitch = useHeadsetSwitch();
  const { voicing } = useFluidEqLayers();
  return {
    enabled: {
      ...dspStagesOn(settings),
      curve: curveSwitch.isOn,
      headset: headsetSwitch.isOn,
    },
    changed: changedDspStages(settings, voicing),
    onToggle: (stage: TDspSection) => {
      if (isRackStage(stage)) {
        turnDspStage(stage, settings, patch, onCommit);
      } else if (stage === 'headset') {
        headsetSwitch.toggle();
      } else {
        curveSwitch.toggle();
      }
    },
  };
};

/**
 * A section asked for from elsewhere while the page is open
 * (`openDspSection`): a preset begun from the EQ page opens on its Curve.
 * Handed to `select`, so the page does whatever a click on the rail does.
 */
export const useOpenSectionRequests = (
  select: (section: TDspSection) => void,
) => {
  const latest = useRef(select);
  latest.current = select;
  useEffect(() => {
    const open = (event: Event) => {
      const next = dspSectionOf(event);
      if (next) {
        latest.current(next);
      }
    };
    window.addEventListener(OPEN_DSP_SECTION_EVENT, open);
    return () => window.removeEventListener(OPEN_DSP_SECTION_EVENT, open);
  }, []);
};
