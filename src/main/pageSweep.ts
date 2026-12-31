/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { WebContents } from 'electron';

/**
 * WHAT A PAGE HAS LET GO OF, COLLECTED NOW.
 *
 * The app becoming the compact player takes its pages, its graph and its
 * scene down, and their memory stayed where it was: it is garbage, and the
 * browser collects it when it needs the room, which beside sixteen free
 * gigabytes is never. So the player weighed more than the whole app it had
 * taken the place of. Measured with a theme and a scene on, on a real card
 * (2026-12-27): 469 MB as the app, 491 as the player, 431 collected as the
 * player is about to be shown, for 77 ms in which nothing is drawn.
 *
 * Asked for only where nobody can see that pause: with the window off the
 * screen for its change of size (`player/windowModeStore.ts`). The same words
 * the developer tools send, over the page's own debugging line: opened for
 * them alone, on no port, and closed again. The other way there, V8's `gc`,
 * would be there for every web page played in Online Media too.
 *
 * It fails quietly, and says so in its answer: a line held by somebody else,
 * a page gone meanwhile. Nothing is owed then but memory.
 */
const sweepPage = async (
  contents: Pick<WebContents, 'debugger' | 'isDestroyed'>,
): Promise<boolean> => {
  if (contents.isDestroyed() || contents.debugger.isAttached()) {
    return false;
  }
  const line = contents.debugger;
  try {
    line.attach('1.3');
    await line.sendCommand('HeapProfiler.collectGarbage');
    return true;
  } catch {
    return false;
  } finally {
    if (!contents.isDestroyed() && line.isAttached()) {
      line.detach();
    }
  }
};

export default sweepPage;
