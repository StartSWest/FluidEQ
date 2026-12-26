/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  type IFigureStage,
  type TFigureDrawer,
  along,
  clamp01,
} from './waveFigureKit';
import {
  HEAT_LENGTH,
  HEAT_PER_SECOND,
  SONG_LENGTH,
  SONG_PER_SECOND,
} from './waveFigureReading';
import { FIGURE_BANDS } from './waveFigureSpectrum';

/** The title bar figures the song goes by in (`waveFigure.ts`). */

/** How fast the music passes, in CSS pixels a second (`waveformRecorder.ts`). */
export const SONG_CSS_PX_PER_SECOND = 45;

/** Colours: bass, body, top, and the line where the music is now. */
export const createDeck = (): TFigureDrawer => (stage: IFigureStage) => {
  const { context, reading, width, height, colours } = stage;
  const [bass, body, top, now] = colours;
  const centre = height * 0.56;
  const reach = height * 0.42;
  const slice = SONG_CSS_PX_PER_SECOND / SONG_PER_SECOND;
  const end = width - 3;
  const count = Math.min(SONG_LENGTH - 1, Math.ceil(end / slice));
  const lay = (values: Float32Array, colour: string, tall: number) => {
    context.fillStyle = colour;
    context.beginPath();
    for (let age = 0; age < count; age += 1) {
      const x = end - (age + 1 + reading.songSlide) * slice;
      const at = (reading.songHead - age + SONG_LENGTH) % SONG_LENGTH;
      const loud = clamp01(values[at] / reading.songScale);
      const half = loud ** 0.9 * reach * tall;
      if (x >= 0 && half > 0.15) {
        context.rect(x, centre - half, slice + 0.06, half * 2);
      }
    }
    context.fill();
  };
  lay(reading.bass, bass, 1);
  lay(reading.body, body, 0.86);
  lay(reading.top, top, 0.8);
  context.fillStyle = now;
  context.globalAlpha = 0.25;
  context.fillRect(width - 5, centre - reach, 5, reach * 2);
  context.globalAlpha = 1;
  context.fillRect(width - 2.5, centre - reach, 1.5, reach * 2);
};

/** A spectrogram's rows, each the louder of two bands. */
const ROWS = FIGURE_BANDS / 2;
/** Under this share of the pane's range a sound stays dark. */
const COLD = 0.2;

/** Colours: cold to white hot. */
export const createHeat = (): TFigureDrawer => {
  let strip: HTMLCanvasElement | undefined;
  let heats: { key: string; pixels: Uint8ClampedArray } | undefined;
  let done = 0;
  return ({ reading, context, width, height, colours, isLight }) => {
    const key = `${isLight} ${colours.join()}`;
    if (heats?.key !== key) {
      const pixels = new Uint8ClampedArray(256 * 4);
      for (let heat = 0; heat < 256; heat += 1) {
        const colour = along(colours, (heat / 255) ** 1.15);
        pixels.set(
          [
            parseInt(colour.slice(1, 3), 16),
            parseInt(colour.slice(3, 5), 16),
            parseInt(colour.slice(5, 7), 16),
            255 * clamp01(heat / 60),
          ],
          heat * 4,
        );
      }
      heats = { key, pixels };
      done = 0;
    }
    if (!strip) {
      strip = document.createElement('canvas');
      strip.width = HEAT_LENGTH;
      strip.height = ROWS;
    }
    const kept = strip.getContext('2d');
    if (!kept || reading.heatHead < 2) {
      return;
    }
    done = Math.max(done, reading.heatHead - HEAT_LENGTH + 1);
    for (; done < reading.heatHead; done += 1) {
      const bands = reading.heat[done % HEAT_LENGTH];
      const column = kept.createImageData(1, ROWS);
      for (let row = 0; row < ROWS; row += 1) {
        const band = (ROWS - 1 - row) * 2;
        const loud = Math.max(bands[band], bands[band + 1]) / 255;
        const heat = Math.round(clamp01((loud - COLD) * 1.3) * 255);
        column.data.set(heats.pixels.subarray(heat * 4, heat * 4 + 4), row * 4);
      }
      kept.putImageData(column, done % HEAT_LENGTH, 0);
    }
    const slice = SONG_CSS_PX_PER_SECOND / HEAT_PER_SECOND;
    // One slice more than the pane holds, so the left edge is never bare.
    const shown = Math.min(HEAT_LENGTH - 2, Math.ceil(width / slice) + 1);
    const first = reading.heatHead - shown;
    const from = ((first % HEAT_LENGTH) + HEAT_LENGTH) % HEAT_LENGTH;
    const whole = Math.min(shown, HEAT_LENGTH - from);
    const x = width - (shown + reading.heatSlide - 1) * slice;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      strip,
      from,
      0,
      whole,
      ROWS,
      x,
      1,
      whole * slice,
      height - 2,
    );
    if (whole < shown) {
      context.drawImage(
        strip,
        0,
        0,
        shown - whole,
        ROWS,
        x + whole * slice,
        1,
        (shown - whole) * slice,
        height - 2,
      );
    }
  };
};
