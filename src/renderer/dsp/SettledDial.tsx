/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { Dial } from './DspControls';

/**
 * A dial whose setting moves the sound in time, as the Maximizer's look-ahead
 * does: it turns under the hand and is heard once the hand lets go.
 *
 * The engine crosses from the old delay to the new one, and for that moment
 * two copies of the music a few samples apart are heard together. Written at
 * every step of a turn those moments never ended, and the level fluttered by
 * 5 to 8 dB for as long as the hand moved (measured through the engine,
 * 2026-12-23; Ivan: "when I change the controls the sound is choppy, this can
 * never happen, in no filter"). A notch of the wheel or a key is one move, and
 * is written as it is made.
 */
const SettledDial = ({
  value,
  onChange,
  ...dial
}: ComponentProps<typeof Dial>) => {
  const [draft, setDraft] = useState<number>();
  const isHeld = useRef(false);
  const letGo = useRef<() => void>(undefined);
  letGo.current = () => {
    isHeld.current = false;
    if (draft !== undefined) {
      setDraft(undefined);
      onChange(draft);
    }
  };
  // The window's, and on the way down: the change is in before the dial says
  // that its turn is over and what it holds is saved.
  useEffect(() => {
    const abort = new AbortController();
    const how = { capture: true, signal: abort.signal };
    const release = () => letGo.current?.();
    window.addEventListener(
      'pointerdown',
      () => {
        isHeld.current = true;
      },
      how,
    );
    window.addEventListener('pointerup', release, how);
    window.addEventListener('pointercancel', release, how);
    return () => abort.abort();
  }, []);
  return (
    <Dial
      // eslint-disable-next-line react/jsx-props-no-spreading -- a dial's own props, handed on whole
      {...dial}
      value={draft ?? value}
      onChange={(next) => {
        if (isHeld.current) {
          setDraft(next);
        } else {
          onChange(next);
        }
      }}
    />
  );
};

export default SettledDial;
