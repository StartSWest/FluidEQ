/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';

type THandler = (...args: never[]) => unknown;

/**
 * The same handlers, under functions that never change.
 *
 * For handlers that are rebuilt on every render because they close over that
 * render's values, handed to a part of the page that should not be drawn
 * again for it: each one returned here is one function for the life of the
 * component and calls whichever was passed last, so what it does is always
 * current and its identity never moves a memo.
 *
 * Only for what runs on an event - a click, a key, a change. A function
 * called while rendering must stay a real dependency: called through here it
 * would show the last render's answer.
 *
 * The names are those of the first call; pass the same ones every time.
 */
const useStableHandlers = <T extends Record<string, THandler>>(
  handlers: T,
): T => {
  const latest = useRef(handlers);
  latest.current = handlers;
  const [stable] = useState(() => {
    const made: Record<string, THandler> = {};
    Object.keys(handlers).forEach((name) => {
      made[name] = (...args) => latest.current[name](...args);
    });
    return made as T;
  });
  return stable;
};

export default useStableHandlers;
