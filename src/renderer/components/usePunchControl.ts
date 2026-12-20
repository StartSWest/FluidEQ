/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';
import { ErrorDescription } from 'common/errors';
import type { TranslationKey } from 'common/i18n';
import { engineRunsPunch, type IPunch } from 'common/punch';
import { setPunch } from '../utils/equalizerApi';
import { useCurrentEngine } from '../utils/audioEngineContext';
import { useFluidEqShell } from '../utils/FluidEqContext';
import { useSavedPunch } from '../utils/punchStore';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';

export interface IPunchControl {
  /** What the control shows: the last amount asked for, else the saved one. */
  shown: IPunch;
  /** Heard on this computer: Auto normalize on, under an engine that runs it. */
  isHeard: boolean;
  /** Not to be turned: unheard, or the app is in an error that blocks edits. */
  isDisabled: boolean;
  /** Its tooltip: what it does, or why it is not heard. */
  hint: TranslationKey;
  /** Shows `punch` at once and writes it, one write at a time. */
  write: (punch: IPunch) => Promise<void>;
}

/**
 * Punch as every control of it works it — the side bar's dial and the
 * Compact player's line (`SideBarPunch`, `PlayerPunch`): the output's own
 * amount and return (`punchStore`), whether it is heard and the sentence
 * that says why not, and the write.
 *
 * Heard only with Auto normalize on, under the FluidEQ Engine from the
 * version that reads it (`engineRunsPunch`). The reason given is the first
 * that holds, the engine before Auto normalize: switching Auto normalize on
 * helps nobody on Equalizer APO.
 *
 * A turn is shown at once and written one at a time: while one amount is
 * being written the control stays where it was turned to, and only the last
 * one asked for is written next, then read back once the writes stop, so it
 * lands on what was saved (`EqCutKnob` has the same shape, and why).
 */
const usePunchControl = (): IPunchControl => {
  const { isAutoPreAmpOn, isBlockingError, refreshState, setGlobalError } =
    useFluidEqShell();
  const saved = useSavedPunch();
  const status = useKnownAudioEngineStatus();
  const isFluid = useCurrentEngine() === 'fluid';
  const [asked, setAsked] = useState<IPunch>();
  const wanted = useRef<IPunch | undefined>(undefined);
  const writing = useRef(false);

  const isEngineReady = isFluid && engineRunsPunch(status?.fluid?.dllVersion);
  const isHeard = isAutoPreAmpOn && isEngineReady;
  let hint: TranslationKey = 'sidebar.punch.hint';
  if (!isFluid) {
    hint = 'sidebar.punch.needsFluid';
  } else if (status !== undefined && !isEngineReady) {
    hint = 'sidebar.punch.needsEngine';
  } else if (!isAutoPreAmpOn) {
    hint = 'sidebar.punch.needsAuto';
  }

  const write = async (punch: IPunch) => {
    wanted.current = punch;
    setAsked(punch);
    if (writing.current) {
      return;
    }
    writing.current = true;
    try {
      let next: IPunch | undefined = punch;
      while (next !== undefined) {
        wanted.current = undefined;
        try {
          // eslint-disable-next-line no-await-in-loop -- one amount at a time is the point: the next is only the last one asked for while this one was written.
          await setPunch(next);
        } catch (error) {
          setGlobalError(error as ErrorDescription);
        }
        if (wanted.current === undefined) {
          // eslint-disable-next-line no-await-in-loop -- read back once the writes have stopped, so the control lands on what was saved.
          await refreshState();
        }
        next = wanted.current;
      }
    } finally {
      writing.current = false;
      setAsked(undefined);
    }
  };

  return {
    shown: asked ?? saved,
    isHeard,
    isDisabled: !isHeard || isBlockingError,
    hint,
    write,
  };
};

export default usePunchControl;
