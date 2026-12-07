/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';

/**
 * What a Tune group held before its Reset, so the same word can put it back
 * (`StudioResetButton.tsx`). Reset goes to the published version, and what
 * it threw away was often an AI's work the member wanted after all (Ivan,
 * 2026-12-07).
 *
 * Offered only while the group still stands exactly where the Reset put it:
 * a slider moved since, or the AI writing the group again, makes the values
 * from before the Reset a different change from the one the member would be
 * undoing, so they are let go then. Another project lets them go too.
 */
export default function useResetUndo<T>(
  project: string | undefined,
  /** Whether every value of the group is still what Reset put there. */
  standsAtReset: boolean,
  /** Puts the group back to `before`, on the stage and into the scene. */
  restore: (before: T) => void,
) {
  const [before, setBefore] = useState<{ value: T } | undefined>();

  useEffect(() => {
    setBefore(undefined);
  }, [project]);

  useEffect(() => {
    if (!standsAtReset) {
      setBefore(undefined);
    }
  }, [standsAtReset]);

  const held = standsAtReset ? before : undefined;
  return {
    /** Called by Reset with what the group showed just before it. */
    remember: (value: T) => setBefore({ value }),
    undo: held
      ? () => {
          setBefore(undefined);
          restore(held.value);
        }
      : undefined,
  };
}
