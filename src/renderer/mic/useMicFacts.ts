/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What Windows itself does with the mic on screen (`common/micFacts.ts`).
 *
 * Asked when the mic changes, on the card's "Look again", and each time the
 * window takes the focus back: every one of these facts is changed in
 * Windows' own pages or by another app starting to record, so returning to
 * FluidEQ is the moment an answer may be stale. Never on the engine's status
 * changing: that is read again on every visit and after every press, and
 * each ask here is a PowerShell of about a second.
 * `undefined` until the first answer; `null` where Windows could not be asked.
 */

import { useCallback, useEffect, useState } from 'react';
import type { IMicFacts } from '../../common/micFacts';
import { reportError } from '../utils/logger';
import { getMicFacts } from '../utils/micSoundApi';

export type TMicFactsRead = IMicFacts | null | undefined;

const useMicFacts = (guid: string | undefined) => {
  const [answer, setAnswer] = useState<{
    guid: string;
    facts: TMicFactsRead;
  }>();
  const [turn, setTurn] = useState(0);
  const [asking, setAsking] = useState(false);
  const again = useCallback(() => setTurn((before) => before + 1), []);

  useEffect(() => {
    window.addEventListener('focus', again);
    return () => window.removeEventListener('focus', again);
  }, [again]);

  useEffect(() => {
    if (!guid) {
      return undefined;
    }
    let alive = true;
    setAsking(true);
    getMicFacts(guid)
      .then((facts) => {
        if (alive) {
          setAnswer({ guid, facts });
        }
        return undefined;
      })
      .catch((error: unknown) => {
        reportError('reading what Windows does with a microphone', error);
        if (alive) {
          setAnswer({ guid, facts: null });
        }
      })
      .finally(() => {
        if (alive) {
          setAsking(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [guid, turn]);

  return {
    // Another mic's answer is not this one's.
    facts: answer && answer.guid === guid ? answer.facts : undefined,
    asking,
    again,
  };
};

export default useMicFacts;
