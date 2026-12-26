/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useEffect, useRef } from 'react';
import { readSurface, type TSurfaceName } from '../../utils/theme';
import { scaleEndInk } from '../scaleInk';
import type { IDialNow, ILensInk } from './lensKit';
import lensPainterOf from './lensPainters';
import { stagePlotOf } from './stagePlot';

/**
 * The dial under the pointer, explained on its page's graph: a pane laid over
 * the picture, which the picture knows nothing of. It listens to the whole
 * card at once, by the id every dial already carries (`data-place`), so a
 * dial added to a page is explained with no word from the page.
 *
 * For the window with no theme on: a worn theme draws its own answer to the
 * hand on its own glass.
 */

const DIAL = '[data-place]';

/** The picture of a page that draws no graph of its own on a canvas. */
const PICTURES = [
  '.dsp-dynamics-bands',
  '.dsp-dialogue-scene__plot',
  '.dsp-crossfade-preview',
  '.dsp-normalizer-meter',
  '.dsp-knob-eq__meters',
  '.dsp-room-graph',
].join(', ');

const channels = (name: TSurfaceName, fallback: string): string => {
  const hex = /^#([0-9a-f]{6})$/i.exec(readSurface(name, ''))?.[1];
  return hex
    ? [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')
    : fallback;
};

const inkNow = (): ILensInk => ({
  first: channels('--accent', '50, 225, 235'),
  second: channels('--active', '139, 108, 255'),
  ink: channels('--text-primary', '236, 245, 251'),
  well: channels('--surface-base', '2, 24, 36'),
});

const inputOf = (dial: Element | null) =>
  dial?.querySelector<HTMLInputElement>('input[type="range"]') ?? undefined;

const figureOf = (input: HTMLInputElement) =>
  Number(input.getAttribute('aria-valuenow') ?? input.value);

/** How far along its travel a dial stands, where it says both of its ends. */
const shareOf = (input: HTMLInputElement): number | undefined => {
  const low = Number(input.getAttribute('aria-valuemin'));
  const high = Number(input.getAttribute('aria-valuemax'));
  const share = (figureOf(input) - low) / (high - low);
  return Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : undefined;
};

const readDial = (dial: HTMLElement): IDialNow | undefined => {
  const input = inputOf(dial);
  if (!input || input.disabled) {
    return undefined;
  }
  // The slider under a dial runs from 0 to 1 whatever it sets; the figure it
  // stands for, and how it is said, are what it tells a screen reader.
  return {
    place: dial.dataset.place ?? '',
    label:
      dial.querySelector('.labelled-knob__label')?.textContent?.trim() ?? '',
    text: (input.getAttribute('aria-valuetext') ?? '').trim(),
    value: figureOf(input),
    share: shareOf(input),
  };
};

const DialLens = () => {
  const paneRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const pane = paneRef.current;
    const stage = pane?.parentElement;
    const context = pane?.getContext('2d');
    if (!pane || !stage || !context) {
      return undefined;
    }
    let hovered: HTMLElement | undefined;
    let focused: HTMLElement | undefined;
    let dragged: HTMLElement | undefined;
    let frame = 0;
    let drawn = '';

    const inHand = () => dragged ?? hovered ?? focused;

    const rest = () => {
      drawn = '';
      delete pane.dataset.shown;
      delete stage.dataset.lens;
    };

    const paint = () => {
      frame = 0;
      const dial = inHand();
      const now = dial?.isConnected ? readDial(dial) : undefined;
      if (!now || !scaleEndInk()) {
        rest();
        return;
      }
      stage.dataset.lens = now.place;
      const painter = lensPainterOf(now.place);
      const drawnGraph = [
        ...stage.querySelectorAll<HTMLCanvasElement>('canvas'),
      ].find((one) => one !== pane && stagePlotOf(one));
      // A stage whose picture is a canvas that says nothing of its scales (the
      // Mic's) still has that canvas to be explained on.
      const graph =
        drawnGraph ??
        stage.querySelector<HTMLElement>(PICTURES) ??
        [...stage.querySelectorAll<HTMLCanvasElement>('canvas')].find(
          (one) => one !== pane && one.clientWidth > 0,
        );
      const plot =
        stagePlotOf(drawnGraph) ??
        (graph && {
          left: 0,
          right: graph.clientWidth,
          top: 0,
          floor: graph.clientHeight,
        });
      if (painter && graph && plot) {
        const box = graph.getBoundingClientRect();
        const from = stage.getBoundingClientRect();
        const ratio = window.devicePixelRatio || 1;
        const width = Math.round(box.width);
        const height = Math.round(box.height);
        const key = [
          now.place,
          now.text,
          width,
          height,
          Math.round(box.top - from.top),
        ].join('|');
        if (key !== drawn) {
          drawn = key;
          Object.assign(pane.style, {
            left: `${box.left - from.left}px`,
            top: `${box.top - from.top}px`,
            width: `${width}px`,
            height: `${height}px`,
          });
          pane.width = Math.round(width * ratio);
          pane.height = Math.round(height * ratio);
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
          painter({
            context,
            plot,
            ink: inkNow(),
            dial: now,
            of: (place) => {
              const other = inputOf(
                stage.querySelector(`[data-place="${place}"]`),
              );
              return other ? figureOf(other) : undefined;
            },
          });
          pane.dataset.shown = '';
        }
      } else {
        delete pane.dataset.shown;
      }
      // Followed for as long as it is held: a dial turned by the wheel, by a
      // key or by a preset changes its figure without a word to anybody.
      frame = requestAnimationFrame(paint);
    };
    const wake = () => {
      if (!frame) {
        frame = requestAnimationFrame(paint);
      }
    };

    const dialOf = (event: Event) =>
      event.target instanceof Element
        ? (event.target.closest<HTMLElement>(DIAL) ?? undefined)
        : undefined;
    const over = (event: PointerEvent) => {
      hovered = dialOf(event);
      wake();
    };
    const out = () => {
      hovered = undefined;
      wake();
    };
    const down = (event: PointerEvent) => {
      dragged = dialOf(event);
      wake();
    };
    const up = () => {
      dragged = undefined;
      wake();
    };
    const focusIn = (event: FocusEvent) => {
      const isByKeys =
        event.target instanceof Element &&
        event.target.matches(':focus-visible');
      focused = isByKeys ? dialOf(event) : undefined;
      wake();
    };
    const focusOut = () => {
      focused = undefined;
      wake();
    };
    stage.addEventListener('pointerover', over);
    stage.addEventListener('pointerleave', out);
    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    stage.addEventListener('focusin', focusIn);
    stage.addEventListener('focusout', focusOut);
    return () => {
      cancelAnimationFrame(frame);
      rest();
      stage.removeEventListener('pointerover', over);
      stage.removeEventListener('pointerleave', out);
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stage.removeEventListener('focusin', focusIn);
      stage.removeEventListener('focusout', focusOut);
    };
  }, []);

  return <canvas ref={paneRef} className="dsp-dial-lens" aria-hidden="true" />;
};

export default DialLens;
