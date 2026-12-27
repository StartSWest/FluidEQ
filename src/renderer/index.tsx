/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { isPageAsleep, sleepUntilWoken } from './shell/pageRest';

/**
 * THE WINDOW'S ENTRY STARTS THE APP, OR WAITS TO (`common/windowMode.ts`,
 * "The page let go"). A window put away with nothing to do has this page
 * loaded asleep: it shows the picture of where it was left and holds none of
 * the app until it is wanted again.
 *
 * So the app is not imported here but asked for (`start.tsx`), and nothing
 * else is brought in: a module imported at the top of this file runs before
 * the first line of it, asleep or not, and everything it reaches with it.
 *
 * In this same file all the same ("eager"), and not a part fetched apart:
 * the window's styles are laid out in the order its one script brings them
 * (`styles/cascade.ts`), and a second file would be a second order. Asleep,
 * the script is read and not run, which is what its memory was.
 */
const start = () => import(/* webpackMode: "eager" */ './start');

const failed = (error: unknown) => {
  // Nothing of the app is up to report it, and an empty window says nothing.
  // eslint-disable-next-line no-console -- the only trace there can be of the app not starting at all
  console.error('FluidEQ could not start its window', error);
};

if (isPageAsleep()) {
  sleepUntilWoken().then(start).catch(failed);
} else {
  start().catch(failed);
}
