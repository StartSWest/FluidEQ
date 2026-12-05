/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';
import { ErrorDescription } from 'common/errors';
import { FLAT_TONE, ITone, toTone, TToneKnob } from 'common/tone';
import { setTone as setToneApi } from '../utils/equalizerApi';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import useLayerWake from './useLayerWake';

/** Low to high, the order a tone stack is read in, then Tilt over all of it. */
export const TONE_CONTROLS: readonly {
  knob: TToneKnob;
  labelKey: 'eq.tone.bass' | 'eq.tone.mid' | 'eq.tone.treble' | 'eq.tone.tilt';
}[] = [
  { knob: 'bass', labelKey: 'eq.tone.bass' },
  { knob: 'mid', labelKey: 'eq.tone.mid' },
  { knob: 'treble', labelKey: 'eq.tone.treble' },
  { knob: 'tilt', labelKey: 'eq.tone.tilt' },
];

/**
 * Bass, Mid, Treble and Tilt, as the layer of their own they are (`tone.ts`).
 *
 * Two surfaces show them — the EQ page with no band selected, and the
 * compact player's Tone face — and both read the window's one copy of the
 * state main keeps, so a dial turned in one stands in the other. They used to
 * be kept beside the bands in each surface and fitted into them, and a dial
 * turned in the player came back to the EQ page at its old value.
 *
 * A turn moves that copy at once, so the dial, the graph's Tone line and the
 * output curve follow the pointer, and the values are written one at a time:
 * while one write is in flight only the last values asked for are written
 * next, so a fast sweep settles where it stopped without a write per step.
 * The dial shows what it was turned to until the writes stop, and the state
 * is read back once they have, so it lands on what the files say.
 */
const useTone = () => {
  const { tone, setTone, isBlockingError, refreshState, setGlobalError } =
    useFluidEqLayers();
  // A dial turned while the Tone is switched off in the curves menu switches
  // it back on, so the change is one that is heard (Ivan, 2026-12-02). The
  // page's dials spend their first press on that already; the player's, and
  // any other way in, land here.
  const { wake } = useLayerWake('tone');
  const [turnedTo, setTurnedTo] = useState<ITone>();
  const wanted = useRef<ITone | undefined>(undefined);
  const writing = useRef(false);

  const write = async (next: ITone) => {
    wanted.current = next;
    setTurnedTo(next);
    setTone(toTone(next));
    if (writing.current) {
      return;
    }
    writing.current = true;
    try {
      let pending: ITone | undefined = next;
      while (pending !== undefined) {
        wanted.current = undefined;
        try {
          // eslint-disable-next-line no-await-in-loop -- one write at a time is the point: the next is only the last values asked for while this one was written.
          await setToneApi(toTone(pending) ?? null);
        } catch (error) {
          setGlobalError(error as ErrorDescription);
        }
        pending = wanted.current;
        if (pending === undefined) {
          // eslint-disable-next-line no-await-in-loop -- readback can receive another edit; drain it before releasing the draft.
          await refreshState();
          // A key may arrive while readback is on the wire. Keep draining
          // until that last value is saved too before releasing the draft.
          pending = wanted.current;
        }
      }
    } finally {
      writing.current = false;
      setTurnedTo(undefined);
    }
  };

  // Over the flat tone, so a dial the state does not name yet (a main still
  // running a build from before Tilt) reads as zero rather than as nothing.
  const shown: ITone = { ...FLAT_TONE, ...(turnedTo ?? tone) };

  return {
    tone: shown,
    isDisabled: isBlockingError,
    turnTone: (knob: TToneKnob, value: number) => {
      wake();
      return write({ ...shown, [knob]: value });
    },
    resetTone: (knob: TToneKnob) => write({ ...shown, [knob]: 0 }),
    /** Every dial back to flat in one write: four resets in a row would each
     * start from the values shown before the last one landed. */
    resetAllTone: () => write(FLAT_TONE),
  };
};

export default useTone;
