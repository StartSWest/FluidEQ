/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId } from 'react';
import { KNOB_EQ_PRESET_BY_ID } from 'common/dsp/knobEqPresets';
import type { IKnobEqSettings } from 'common/dsp/knobEqStage';
import { ProcessorCard } from '../../dsp/DspControls';
import DspKnobEqBar from '../../dsp/DspKnobEqBar';
import DspKnobEqFace from '../../dsp/DspKnobEqFace';
import DspKnobEqIsolate from '../../dsp/DspKnobEqIsolate';
import HelpMusic from './HelpMusic';
import '../../styles/Dsp.scss';

const nothing = () => undefined;

/**
 * Warm vinyl, the first profile: every range turned, and Texture far enough
 * up that the Valve lamp is lit, so each part the chapter names shows doing
 * something.
 */
const WARM_VINYL: IKnobEqSettings = {
  ...KNOB_EQ_PRESET_BY_ID.warmVinyl.settings,
  enabled: true,
  presetId: KNOB_EQ_PRESET_BY_ID.warmVinyl.id,
  isolate: false,
};

/**
 * The Knob EQ chapter's card (`helpChapters/dspStages.ts`): the page's own
 * bar and plate in the card every stage has, the needles moving with the
 * made-up music (`HelpMusic`), never the reader's output.
 *
 * Not `DspKnobEqCard`: that one asks the reader's engine whether it plays
 * the stage, and on an engine older than 1.35 the figure would carry the
 * page's "needs the newest engine" notice instead of showing the knobs. The
 * bar lists saved profiles in its menu, which a figure never opens. The
 * card's Isolate is its own component, drawn here off.
 */
export default function KnobEqDrawing() {
  const id = useId();
  return (
    <HelpMusic>
      <div className="dsp-panel">
        <div className="dsp-stage">
          <ProcessorCard
            id={`help-knob-eq-${id}`}
            titleKey="dsp.knobEq.title"
            isEnabled
            onToggle={nothing}
            toolbar={
              <DspKnobEqBar
                knobEq={WARM_VINYL}
                onChange={nothing}
                onCommit={nothing}
              />
            }
            beforePower={
              <DspKnobEqIsolate
                knobEq={WARM_VINYL}
                onPatch={nothing}
                onCommit={nothing}
              />
            }
          >
            <DspKnobEqFace
              knobEq={WARM_VINYL}
              onPatch={nothing}
              onCommit={nothing}
            />
          </ProcessorCard>
        </div>
      </div>
    </HelpMusic>
  );
}
