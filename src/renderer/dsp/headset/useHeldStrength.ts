/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { useLatestCall } from '../../utils/utils';

interface IHeldStrength {
  /** What is kept, as the window last knew it. */
  stored: number;
  /** To the engine and nowhere else: heard, and nothing is drawn for it. */
  hear: (value: number) => Promise<void>;
  /** To the window as well, which every page that shows it is drawn for. */
  keep: (value: number) => void;
  onError: (error: unknown) => void;
}

/**
 * A strength under the hand. Ivan, 2026-12-23, holding this slide: the changes
 * have to be heard as he drags, and the window must never wait for them.
 *
 * What made it wait was not the write, which already went one at a time: each
 * step put a new headphone into the window's own state, and everything that
 * reads that state was drawn again before the grip could move. So while it is
 * held the value lives here, where one control is drawn for it; the engine
 * hears it as fast as its writes come back, the newest first; and the window
 * is told once, when the hand lets go.
 *
 * Except across zero: nothing is heard of a layer until its switch is on, and
 * the switch goes with zero (`useActiveLayers`, `setStrength`), so a step onto
 * it or off it is kept at once.
 *
 * Letting go waits for the last write before the value is kept, because
 * keeping it writes as well: sent side by side, an older one could land last.
 */
const useHeldStrength = ({ stored, hear, keep, onError }: IHeldStrength) => {
  const [asked, setAsked] = useState<number>();
  const latest = useRef<number>(undefined);
  const isHeld = useRef(false);
  const now = useRef({ stored, keep, onError });
  now.current = { stored, keep, onError };
  const send = useLatestCall(hear);

  /** Sends the newest and, once it is heard, keeps it if it still is that. */
  const settle = async () => {
    const value = latest.current;
    if (value === undefined) {
      return;
    }
    try {
      await send(value);
    } catch (error) {
      now.current.onError(error);
    }
    if (latest.current === value && now.current.stored !== value) {
      now.current.keep(value);
    }
  };

  const change = (next: number) => {
    const before = latest.current ?? now.current.stored;
    latest.current = next;
    setAsked(next);
    if (!isHeld.current) {
      settle();
      return;
    }
    // Sent on a step across zero too: it takes the place of an older one that
    // waits, which would land after what is kept.
    send(next).catch(onError);
    if (next <= 0 !== before <= 0) {
      keep(next);
    }
  };

  const hold = () => {
    isHeld.current = true;
  };

  const letGo = () => {
    if (isHeld.current) {
      isHeld.current = false;
      settle();
    }
  };

  // The window has a value of its own again: what was asked for, or what
  // somebody else set. Not while it is held, where the hand is what counts.
  useEffect(() => {
    if (!isHeld.current) {
      latest.current = undefined;
      setAsked(undefined);
    }
  }, [stored]);

  // A page closed with the hand still down keeps what was last heard.
  useEffect(
    () => () => {
      const { current: value } = latest;
      if (value !== undefined && now.current.stored !== value) {
        now.current.keep(value);
      }
    },
    [],
  );

  return { value: asked ?? stored, change, hold, letGo };
};

export default useHeldStrength;
