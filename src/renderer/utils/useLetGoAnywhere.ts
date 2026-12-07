/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useRef } from 'react';

/**
 * The press handler for a slider whose drag is held and only committed when
 * it is let go, and that commit wherever the pointer is let go.
 *
 * A range input's own `pointerup` fires only when the pointer is released
 * over it: the browser keeps dragging the thumb when the hand leaves the
 * track, but the release lands on whatever is under the pointer then. The
 * Library's seek line held its drag value until a release on itself, so a
 * drag let go below or beside it never seeked and never cleared: the line
 * stood frozen where the hand had left it while the song played on to its
 * end (Ivan, 2026-12-07). Listening on the window for this one press's
 * release (and its cancellation) is what makes the commit sure; the window
 * hears the release in the capture phase, ahead of anything that stops it.
 *
 * Pointer capture on the input is not used: Chromium drags a range's thumb
 * through its own shadow element, and capturing the host retargets the
 * events that drag reads.
 */
const useLetGoAnywhere = (onLetGo: () => void) => {
  const onLetGoRef = useRef(onLetGo);
  useEffect(() => {
    onLetGoRef.current = onLetGo;
  });
  const pressRef = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => pressRef.current?.abort(), []);
  return useCallback(() => {
    pressRef.current?.abort();
    const press = new AbortController();
    pressRef.current = press;
    const letGo = () => {
      press.abort();
      onLetGoRef.current();
    };
    const options = { capture: true, signal: press.signal };
    window.addEventListener('pointerup', letGo, options);
    window.addEventListener('pointercancel', letGo, options);
  }, []);
};

export default useLetGoAnywhere;
