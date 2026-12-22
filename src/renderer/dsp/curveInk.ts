/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { subscribeRoot } from '../utils/theme';
import { windowInkScope } from '../utils/windowInkScope';

/**
 * A CSS colour as the canvas can be handed it at any alpha, for the Curve
 * card's graph drawn in the preset's violet (`DspEqGraph`'s `ink`).
 *
 * `--ink-preset` is written as relative oklch (`App.scss`), which neither
 * `readSurfaceAlpha` (hex only) nor a canvas given `var(...)` can read, so
 * it is resolved the way the share card resolves its inks: worn by a probe,
 * then painted into one pixel and read back as channels.
 *
 * Kept until anything on `:root` changes, which is how a theme or the window
 * ink changes: the graph paints every frame while the spectrum moves, and a
 * style read per frame made the browser work out the page's style each time
 * (`readSurface`).
 */
type TChannels = readonly [number, number, number];

const resolved = new Map<string, TChannels>();
let watching = false;

const FALLBACK: TChannels = [139, 92, 255];

const resolve = (css: string): TChannels => {
  if (!watching) {
    watching = true;
    subscribeRoot(() => resolved.clear());
  }
  // On a plate or a screen that is not the window's side the same name
  // is another colour (`stageSides.ts`), so it is worn there.
  const scope = windowInkScope();
  const name = `${scope?.host ? scope.key : ''}|${css}`;
  const held = resolved.get(name);
  if (held) {
    return held;
  }
  const probe = document.createElement('i');
  probe.style.color = css;
  probe.style.display = 'none';
  (scope?.host?.parentElement ?? document.body).append(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  const pixel = document
    .createElement('canvas')
    .getContext('2d', { willReadFrequently: true });
  let channels = FALLBACK;
  if (pixel && computed) {
    pixel.fillStyle = '#000';
    pixel.fillStyle = computed;
    pixel.fillRect(0, 0, 1, 1);
    // A context that keeps no pixels (the tests' stand-in) answers nothing.
    const data = pixel.getImageData(0, 0, 1, 1)?.data;
    if (data) {
      channels = [data[0], data[1], data[2]];
    }
  }
  resolved.set(name, channels);
  return channels;
};

/** The highlight beside the ink: the same hue, most of the way to white. */
const LIGHT_SHARE = 0.45;

const curveInkRgba = (css: string, alpha: number, light: boolean): string => {
  const [red, green, blue] = resolve(css).map((channel) =>
    light ? Math.round(channel + (255 - channel) * LIGHT_SHARE) : channel,
  );
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

export default curveInkRgba;
