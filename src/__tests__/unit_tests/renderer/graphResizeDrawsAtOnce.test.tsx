/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The graph's rules take a new size at once and never glide into it: glided,
 * the grid slid into place every time the graph appeared on a page and again
 * leaving full screen (Ivan, 2026-09-26: "no moving animation like when
 * exiting full screen … kind of move the grid in an animation"). What the
 * graph shows changing still glides — the control below.
 */

import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import * as d3 from 'd3';
import Axis from 'renderer/graph/Axis';
import { GRAPH_ANIMATE_DURATION } from 'renderer/graph/ChartController';
import GridLine from 'renderer/graph/GridLine';
import scaleRangeKey from 'renderer/graph/scaleRange';

const TICKS = [10, 100, 1000];

const grid = (width: number, top = 1000) => (
  <svg>
    <GridLine
      type="vertical"
      scale={d3.scaleLog().domain([10, top]).range([0, width])}
      tickValues={TICKS}
      size={100}
    />
  </svg>
);

const names = (width: number, top = 1000) => (
  <svg>
    <Axis
      type="bottom"
      scale={d3.scaleLog().domain([10, top]).range([0, width])}
      tickValues={TICKS}
    />
  </svg>
);

/** Resolves once anything set gliding before it has come to its end. */
const glidesOver = () =>
  d3
    .select(document.createElement('div'))
    .transition()
    .duration(GRAPH_ANIMATE_DURATION * 2)
    .end();

/** Where the middle rule stands, in pixels. */
const middleRule = (container: HTMLElement) =>
  Number(
    /translate\(([-\d.]+),/.exec(
      container.querySelectorAll('g.tick')[1]?.getAttribute('transform') ?? '',
    )?.[1],
  );

// jsdom has no `transform` on its drawings, and d3 reads one to glide a tick:
// without it every glide died with an error on its first frame.
beforeAll(() => {
  Object.defineProperty(SVGElement.prototype, 'transform', {
    configurable: true,
    get(this: SVGElement) {
      const place = /translate\(([-\d.]+),\s*([-\d.]+)\)/.exec(
        this.getAttribute('transform') ?? '',
      );
      const matrix = place && {
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        e: Number(place[1]),
        f: Number(place[2]),
      };
      return { baseVal: { consolidate: () => matrix && { matrix } } };
    },
  });
});

afterAll(() => {
  Reflect.deleteProperty(SVGElement.prototype, 'transform');
});

describe('a resized graph', () => {
  it('rules its grid at the new size in the same render', () => {
    const { container, rerender } = render(grid(200));
    expect(middleRule(container)).toBeCloseTo(100.5);
    rerender(grid(400));
    expect(middleRule(container)).toBeCloseTo(200.5);
  });

  // The control: the same size showing another span is a change of what is
  // shown, and that still glides — the rule has not moved yet.
  it('still glides when what is shown changes', () => {
    const { container, rerender } = render(grid(200));
    rerender(grid(200, 10000));
    expect(middleRule(container)).toBeCloseTo(100.5);
  });

  // What is shown changes and then the size does, before the glide is over: a
  // theme going on. The glide went on to where the tick stood at the old size.
  it.each([
    ['rules', grid],
    ['names', names],
  ])('leaves no glide of the old size to move its %s', async (_, drawn) => {
    const { container, rerender } = render(drawn(200));
    rerender(drawn(200, 10000));
    rerender(drawn(400));
    expect(middleRule(container)).toBeCloseTo(200.5);
    await glidesOver();
    expect(middleRule(container)).toBeCloseTo(200.5);
  });

  // The control: left alone, a glide does arrive.
  it('brings a glide nobody stops to its end', async () => {
    const { container, rerender } = render(names(200));
    rerender(names(200, 10000));
    await glidesOver();
    expect(middleRule(container)).toBeCloseTo(200 / 3 + 0.5);
  });

  it('tells a size from a change of scale by the pixels the scales span', () => {
    const narrow = d3.scaleLinear().domain([0, 1]).range([0, 200]);
    const zoomed = d3.scaleLinear().domain([0, 2]).range([0, 200]);
    const wide = d3.scaleLinear().domain([0, 1]).range([0, 400]);
    expect(scaleRangeKey(narrow)).toBe(scaleRangeKey(zoomed));
    expect(scaleRangeKey(narrow)).not.toBe(scaleRangeKey(wide));
  });
});
