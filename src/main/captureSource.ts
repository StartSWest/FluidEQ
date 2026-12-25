/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { desktopCapturer } from 'electron';
import type { BrowserWindow, Streams, WebFrameMain } from 'electron';
import { PRODUCT_NAME } from '../common/branding';

type TCapturePicture = Streams['video'];

/** Any window on the desktop, one of FluidEQ's own if it is among them. */
const anyWindow = async (): Promise<TCapturePicture> => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['window'],
      thumbnailSize: { width: 0, height: 0 },
      fetchWindowIcons: false,
    });
    return (
      sources.find((candidate) =>
        // The window title, which is the product name. Derived from it
        // rather than spelled out, so a rename does not silently lose this.
        candidate.name.toLowerCase().includes(PRODUCT_NAME.toLowerCase()),
      ) ?? sources[0]
    );
  } catch {
    return undefined;
  }
};

/**
 * The picture that has to go with the sound of the system.
 *
 * Chromium still requires a video source for getDisplayMedia even when the
 * renderer only consumes the audio track. It is the FluidEQ window instead of
 * a monitor: monitor capture is what triggers WGC's CreateForMonitor and
 * E_ACCESSDENIED failures on some Windows setups. The loopback audio stream
 * remains system-wide and is independent of the video source.
 *
 * A PAGE THAT CAN BE SEEN GETS ITS OWN WINDOW, AND NOBODY LOOKS FOR IT. It
 * was picked out of the list of every window on the desktop, and that list
 * was measured at 2.2 to 2.5 seconds, where the capture itself takes 0.03.
 * The sound is let go while the window cannot be seen, so each return to it
 * left the graph and the meters still for that long (Ivan, 2026-12-25: "it
 * takes time to continue drawing the graph and meters"), and so did a change
 * of output.
 *
 * A page nobody can see is still given what the list says. A window put away
 * in the tray paints nothing, and a capture of it gives up after ten seconds
 * without a first picture; what asks from there is a job that goes on unseen
 * (a second output, the lights), and any window does for it.
 */
const pickCapturePicture = async (
  window: BrowserWindow,
  frame: WebFrameMain,
): Promise<TCapturePicture> =>
  frame.visibilityState === 'visible'
    ? { id: window.getMediaSourceId(), name: PRODUCT_NAME }
    : // The page itself is a valid last resort, when Windows does not expose
      // any window.
      ((await anyWindow()) ?? frame);

export default pickCapturePicture;
