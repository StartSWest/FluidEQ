/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

/**
 * Where things stand on a DSP graph, told by the graph itself as it paints, so
 * that what is drawn over it for the dial in hand (`DialLens.tsx`) is laid on
 * the same scales and never on a second copy of them.
 */
export interface IStagePlot {
  left: number;
  right: number;
  top: number;
  floor: number;
  /** A frequency's place, where the graph has a frequency scale. */
  x?: (hz: number) => number;
  /** A gain's or a level's place, in the unit of the graph's left scale. */
  y?: (db: number) => number;
  /** A level's place on the right-hand scale of the sound, in dBFS. */
  level?: (db: number) => number;
}

const plots = new WeakMap<HTMLCanvasElement, IStagePlot>();

export const publishStagePlot = (
  canvas: HTMLCanvasElement,
  plot: IStagePlot,
): void => {
  plots.set(canvas, plot);
};

export const stagePlotOf = (
  canvas: HTMLCanvasElement | null | undefined,
): IStagePlot | undefined => (canvas ? plots.get(canvas) : undefined);
