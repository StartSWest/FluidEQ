/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent } from 'react';
import shortcutLetter from '../utils/shortcutLetter';

/**
 * Ctrl+G turns the player's grid on and off, as on the graph.
 *
 * Heard on the way down. What is pressed inside the player stops at its own
 * host on the way up (`MiniPlayer`), so after a press on any of its controls,
 * which leaves the keyboard on that control, the key did nothing.
 */
const useGridKey = (toggle: () => void) => {
  const toggleGrid = useEffectEvent(toggle);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.repeat &&
        shortcutLetter(event) === 'g'
      ) {
        event.preventDefault();
        toggleGrid();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
};

export default useGridKey;
