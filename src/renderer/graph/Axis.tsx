/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import * as d3 from 'd3';
// What gives a selection .transition() and .interrupt(). d3 7.9.2 calls
// itself side-effect free, so webpack dropped the copy d3 re-exports and the
// whole window crashed on the first animated redraw (2026-11-14).
import 'd3-transition';
import { useEffect, useRef } from 'react';
import scaleRangeKey from './scaleRange';
import stopGlides from './stopGlides';
import { GrayScaleEnum } from '../styles/color';
import { GRAPH_ANIMATE_DURATION } from './ChartController';

const AXIS_GENERATORS = {
  bottom: d3.axisBottom,
  left: d3.axisLeft,
  right: d3.axisRight,
};

interface IAxisProps {
  type: keyof typeof AXIS_GENERATORS;
  scale: d3.AxisScale<d3.NumberValue>;
  tickValues: number[];
  transform?: string;
  tickFormat?: (domainValue: d3.NumberValue) => string;
  disableAnimation?: boolean;
  /** A class for the group, for where its labels stand (`_graphThemeChart.scss`). */
  className?: string;
}

const Axis = ({
  type,
  scale,
  tickValues,
  transform,
  tickFormat,
  disableAnimation,
  className,
}: IAxisProps) => {
  const ref = useRef<SVGGElement>(null);

  // Stop any animation still in flight when this leaves the graph.
  //
  // A d3 transition is driven by a timer that holds the node it is animating,
  // so a band deleted mid-animation stays alive — along with its data and its
  // interpolators — until the transition would have finished. One is
  // negligible; a session of adding, deleting and dragging bands is not, and
  // nothing about it is visible while it accumulates.
  useEffect(
    () => () => {
      if (ref.current) {
        stopGlides(d3.select(ref.current));
      }
    },
    [],
  );
  // As the grid's rules: a new size is labelled at once (`scaleRange.ts`).
  const drawnRange = useRef<string | undefined>(undefined);
  useEffect(() => {
    const axisGenerator = AXIS_GENERATORS[type];
    const axis = tickFormat
      ? axisGenerator(scale).tickValues(tickValues).tickFormat(tickFormat)
      : axisGenerator(scale).tickValues(tickValues);
    const range = scaleRangeKey(scale);
    const isResize = drawnRange.current !== range;
    drawnRange.current = range;

    if (ref.current) {
      const axisGroup = d3.select(ref.current);
      if (disableAnimation || isResize) {
        stopGlides(axisGroup).call(axis);
      } else {
        axisGroup
          .transition()
          .duration(GRAPH_ANIMATE_DURATION)
          .ease(d3.easeLinear)
          .call(axis);
      }
      axisGroup.select('.domain').remove();
      axisGroup.selectAll('line').remove();
      axisGroup
        .selectAll('text')
        .attr('opacity', 1)
        .attr('color', GrayScaleEnum.WHITE)
        .attr('font-size', '0.75rem');
      // A vertical scale's highest tick, for a label that stands above its
      // line everywhere but there, where above is off the plot, and the tick
      // on the plot's floor, whose label stands on the foot row with the
      // frequency names (`_graphThemeChart.scss`).
      if (type !== 'bottom') {
        const top = Math.min(
          ...tickValues.map((value) => Number(scale(value))),
        );
        const floor = Math.max(...scale.range().map(Number));
        axisGroup
          .selectAll<SVGGElement, d3.NumberValue>('.tick')
          .classed('is-top', (value) => Number(scale(value)) === top)
          .classed('is-floor', (value) => Number(scale(value)) === floor);
      }
    }
  }, [scale, tickValues, tickFormat, disableAnimation, type]);

  return (
    <g
      name="axis-frequency"
      className={className}
      ref={ref}
      transform={transform}
    />
  );
};

export default Axis;
