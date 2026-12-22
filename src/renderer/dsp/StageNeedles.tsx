/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect } from 'react';
import { exciterFrequencyToX } from './exciterPlot';

const SCREEN = '.dsp-exciter-display > canvas';
const NEEDLE = '.labelled-knob:has(.knob--needle)';

interface IStageNeedlesProps {
  body: HTMLElement;
}

/**
 * Lays each frequency dial that is a needle over the stage's picture, from
 * the picture's own axis: its track runs from where the dial's lowest
 * frequency is drawn to where its highest is, so the needle stands on the
 * frequency it says and is dragged along the scale printed under it.
 *
 * The dial stays where it is in the page, inside its group, for the keyboard
 * and a screen reader; only its box is placed. Placed before the paint and
 * again whenever the picture's size changes, never as the dial turns: the
 * needle moves along the track by itself.
 *
 * Only the Exciter has them. The De-esser's picture changes into a close-up
 * while one of its dials is worked, scale and all, so a needle there would
 * lose the axis it stands on the moment it was touched.
 */
const StageNeedles = ({ body }: IStageNeedlesProps) => {
  useLayoutEffect(() => {
    const canvas = body.querySelector<HTMLElement>(SCREEN);
    if (!canvas) {
      return undefined;
    }
    const lay = () => {
      const scale = body.getBoundingClientRect().width / body.offsetWidth || 1;
      const glass = canvas.getBoundingClientRect();
      body.querySelectorAll<HTMLElement>(NEEDLE).forEach((needle) => {
        const input = needle.querySelector('input');
        const parent = needle.offsetParent?.getBoundingClientRect();
        if (!input || !parent) {
          return;
        }
        const from = exciterFrequencyToX(
          Number(input.getAttribute('aria-valuemin')),
          canvas.clientWidth,
        );
        const to = exciterFrequencyToX(
          Number(input.getAttribute('aria-valuemax')),
          canvas.clientWidth,
        );
        needle.style.setProperty(
          '--needle-left',
          `${(glass.left - parent.left) / scale + from}px`,
        );
        needle.style.setProperty(
          '--needle-top',
          `${(glass.top - parent.top) / scale}px`,
        );
        needle.style.setProperty('--needle-width', `${to - from}px`);
        needle.style.setProperty('--needle-height', `${canvas.clientHeight}px`);
      });
    };
    lay();
    const observer = new ResizeObserver(lay);
    observer.observe(canvas);
    observer.observe(body);
    return () => observer.disconnect();
  }, [body]);

  return null;
};

export default StageNeedles;
