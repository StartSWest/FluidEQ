/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useState } from 'react';

/**
 * How far down the window the full screen's header and its row of options
 * reach, in pixels, out or put away: where a full-screen plot's scales start
 * (Ivan, 2026-12-10: "wave height needs to be only max under the options bar,
 * even if the bar is hidden, never more than that or into the app header").
 * At the top of the window, where the plot itself starts, a wave at 100% ran
 * behind the header's buttons.
 *
 * Read from a ruler in the plot (`.graph-options-ruler`), as tall as the
 * stylesheet says the two are: the header's height changes with the window's,
 * and a copy of it here would be wrong the first time it did. Answers the
 * ruler's ref, 0 while there is no ruler.
 */
const useOptionsFoot = () => {
  const [foot, setFoot] = useState(0);
  const ruler = useCallback((element: HTMLElement | null) => {
    if (!element) {
      return undefined;
    }
    const measure = () => setFoot(element.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') {
      return () => setFoot(0);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      setFoot(0);
    };
  }, []);
  return { foot, ruler };
};

export default useOptionsFoot;
