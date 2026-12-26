/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * How large What's New draws a figure (`fitDrawing`). A drawing's height
 * depends on the zoom it is drawn at, and the zoom on the height: read in
 * turn they went back and forth for good on the slide of the themes in a
 * window of 2560 x 1392, and the window came down (Ivan, 2026-12-25).
 */

import { render } from '@testing-library/react';
import TourLiveFigure, {
  fitDrawing,
} from 'renderer/components/featureTour/TourLiveFigure';

describe('how large a figure is drawn', () => {
  it('fills its room by the side it reaches first, and never past its most', () => {
    expect(fitDrawing({ width: 550, height: 900 }, 1100, () => 500)).toEqual({
      zoom: 0.5,
      height: 500,
    });
    expect(fitDrawing({ width: 1100, height: 250 }, 1100, () => 500)).toEqual({
      zoom: 0.5,
      height: 500,
    });
    expect(fitDrawing({ width: 9000, height: 9000 }, 1100, () => 500)).toEqual({
      zoom: 1.2,
      height: 500,
    });
  });

  it('ends on a height that reads one pixel apart at two zooms, whole in its room', () => {
    // 502.5, read as 503 at every zoom but the one 503 asks for.
    const room = { width: 2000, height: 560 };
    const heightAt = jest.fn((zoom: number) =>
      Math.abs(zoom - 560 / 503) < 1e-9 ? 502 : 503,
    );
    const { zoom, height } = fitDrawing(room, 1100, heightAt);
    expect(height * zoom).toBeLessThanOrEqual(room.height);
    expect(heightAt).toHaveBeenCalledTimes(2);
  });

  it('ends on words that wrap at one zoom and not at the next, at every room there is', () => {
    const heightAt = (zoom: number) => 480 + 18 * (Math.round(zoom * 997) % 3);
    for (let height = 200; height <= 700; height += 1) {
      let turns = 0;
      const fit = fitDrawing({ width: 1300, height }, 1100, (zoom) => {
        turns += 1;
        return heightAt(zoom);
      });
      expect(turns).toBeLessThanOrEqual(4);
      expect(fit.height * fit.zoom).toBeLessThanOrEqual(height + 1e-6);
    }
  });
});

describe('a figure in a room where its height follows its zoom', () => {
  const offset = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    'offsetHeight',
  );

  afterEach(() => {
    jest.restoreAllMocks();
    if (offset) {
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', offset);
    }
  });

  const room: DOMRect = {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 2000,
    bottom: 560,
    width: 2000,
    height: 560,
    toJSON: () => undefined,
  };

  it('is drawn, where it took the window down', () => {
    // The themes' slide as it was: 503 tall as it opens and at the zoom 502
    // asks for, 502 at the zoom 503 asks for.
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get(this: HTMLElement) {
        const zoom = Number(this.style.zoom);
        return Math.abs(zoom - 560 / 503) < 1e-9 ? 502 : 503;
      },
    });
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue(room);
    const Drawing = () => <p>A picture</p>;
    const { container } = render(
      <TourLiveFigure Drawing={Drawing} width={1100} height={500} />,
    );
    const frame = container.querySelector<HTMLElement>('.tour-live__frame');
    const height = Number.parseFloat(frame?.style.height ?? '');
    expect(height).toBeGreaterThan(550);
    expect(height).toBeLessThanOrEqual(560);
  });
});
