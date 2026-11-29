/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useEffect, useState } from 'react';
import type { IPresetRating } from '../../../../common/presetShare/presetRatings';
import { useAccount } from '../../../account/accountStore';

export type TPresetRatingState =
  | { state: 'loading' }
  | { state: 'ready'; rating: IPresetRating }
  | { state: 'gone' }
  | { state: 'unavailable' }
  | { state: 'offline' };

/**
 * A shared preset's stars and reviews, asked of FluidEQ's server through main
 * (`main/ipc/sharedPresetRatings.ts`) whenever the preset, the number of
 * reviews wanted or the account changes — signed in, the answer carries the
 * listener's own rating and what they reported, so a sign-in asks again.
 * `reload` asks again after the listener rated or reported.
 *
 * An answer for a question that has been replaced since is dropped, so a
 * slow first answer never lands over a newer one.
 */
const usePresetRating = (sharedId: string, reviews: number) => {
  const account = useAccount();
  const who = account.identity?.id;
  const [rating, setRating] = useState<TPresetRatingState>({
    state: 'loading',
  });
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    const bridge = window.electron?.ipcRenderer;
    if (!bridge?.fetchPresetRating) {
      setRating({ state: 'offline' });
      return undefined;
    }
    let current = true;
    bridge
      .fetchPresetRating(sharedId, reviews)
      .then((answer) => {
        if (!current) {
          return undefined;
        }
        if (answer.ok) {
          setRating({ state: 'ready', rating: answer.rating });
        } else {
          const states = {
            missing: 'gone',
            unavailable: 'unavailable',
            offline: 'offline',
          } as const;
          setRating({ state: states[answer.problem] });
        }
        return undefined;
      })
      .catch(() => {
        if (current) {
          setRating({ state: 'offline' });
        }
      });
    return () => {
      current = false;
    };
    // `who` is a dependency on purpose: the same question has another answer
    // for another account. `asked` is the reload.
  }, [sharedId, reviews, who, asked]);

  // A new preset starts from loading, never from the last one's stars.
  useEffect(() => {
    setRating({ state: 'loading' });
  }, [sharedId]);

  const reload = useCallback(() => setAsked((count) => count + 1), []);
  return { rating, reload, signedIn: who !== undefined };
};

export default usePresetRating;
