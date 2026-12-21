/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readStoreStep, STORE_STEP_CHANNEL } from '../../common/storeSteps';
import type { IStoreStepCount } from '../plus/storeStepCount';
import onWindowMessage from './windowMessages';

/**
 * A step in the Store, from the window (`common/storeSteps.ts`). Said, never
 * asked: opening a page or pressing Buy waits on no answer from here.
 */
const registerStoreStepsIpc = (count: Pick<IStoreStepCount, 'note'>) =>
  onWindowMessage(STORE_STEP_CHANNEL, (_event, value: unknown) => {
    const step = readStoreStep(value);
    if (step) {
      count.note(step);
    }
  });

export default registerStoreStepsIpc;
