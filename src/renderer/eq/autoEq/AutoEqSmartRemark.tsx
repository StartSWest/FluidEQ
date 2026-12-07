/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import { endSmartEqStatus, useSmartEqStatus } from '../../utils/smartEqRun';
import {
  endCorrectionFlash,
  useCorrectionFlash,
} from '../../utils/correctionFlash';
import isOwnAnimationEnd from '../../utils/ownAnimationEnd';

/**
 * What Smart correction just said — a run finishing, a range too short to
 * measure, a correction made — in Auto EQ's panel, under its Smart part.
 *
 * It was said by the pet in a bubble floating off the Auto EQ button, which
 * Ivan took out (2026-12-06: "remove the floating listing pet and bubble from
 * the app of smart eq"). The running phase was the bubble's other half and
 * already has its own line here (`AutoEqSmartStatus`) and the graph's chip;
 * the remarks had no other place, and Measure once is pressed in this panel,
 * so its answer is said where the press was.
 *
 * Mounted only while the panel is open, and a remark said to nobody is over
 * (`setSmartEqStatus`): nothing waits to come up over the panel when it next
 * opens. The line turns to the "on" colour for the moment its correction
 * reaches the sound (`correctionFlash.ts`); both moments are ended by their
 * own animation, never a timer.
 */
const AutoEqSmartRemark = () => {
  const remark = useSmartEqStatus();
  const flash = useCorrectionFlash();
  // A landing with no remark up to show it is shown to nobody, and kept it
  // would turn the next remark green over a write minutes old.
  const flashId = flash?.id;
  const hasRemark = remark !== undefined;
  useEffect(() => {
    if (flashId !== undefined && !hasRemark) {
      endCorrectionFlash(flashId);
    }
  }, [flashId, hasRemark]);

  if (!remark) {
    return null;
  }
  return (
    <p
      className={`eq-auto-smart__remark${flash ? ' is-applied' : ''}`}
      role="status"
    >
      {/* Keyed on the landing, so a second correction arriving while the
        first is still lit holds the colour for its own full moment. */}
      <span
        key={flash?.id ?? 'resting'}
        className="eq-auto-smart__remark-face"
        onAnimationEnd={(event) => {
          if (flash && isOwnAnimationEnd(event, 'eq-remark-applied')) {
            endCorrectionFlash(flash.id);
          }
        }}
      >
        {/* Keyed on the remark, so each new one is held for its own full
          moment; the hold's end is what ends it. */}
        <span
          key={remark.id}
          className="eq-auto-smart__remark-text"
          onAnimationEnd={(event) => {
            if (isOwnAnimationEnd(event, 'smart-eq-status-hold')) {
              endSmartEqStatus(remark.id);
            }
          }}
        >
          {remark.text}
        </span>
      </span>
    </p>
  );
};

export default AutoEqSmartRemark;
