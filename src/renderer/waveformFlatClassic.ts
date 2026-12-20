/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The eleven meter styles the title bar always had, redrawn flat (Ivan,
 * 2026-11-16). Each states its change from the old drawing where it is not
 * obvious from the code.
 */
import {
  paintUnlit,
  type TPainter,
  EDGE_CLEARANCE,
  LED_CELL,
  across,
  bandAround,
  clampSigned,
  countFor,
  ledRows,
  mirroredEdges,
  resample,
  silhouette,
  slots,
  snap,
  soften,
  stroke,
  tint,
  traceCurve,
} from './waveformFlatKit';

/** The pale bead on each Lattice rule, and how far its row stands in. */
const LATTICE_BEAD = 1.6;

const CLASSIC_PAINTERS: Record<
  | 'line'
  | 'filled'
  | 'ribbon'
  | 'bars'
  | 'mirror-bars'
  | 'dots'
  | 'spikes'
  | 'blocks'
  | 'outline'
  | 'lattice'
  | 'fluid',
  TPainter
> = {
  line(context, input) {
    const { upper, lower, band } = mirroredEdges(input, 1.5);
    context.beginPath();
    traceCurve(context, upper, band);
    stroke(context, input, 1.5);
    context.beginPath();
    traceCurve(context, lower, band);
    stroke(context, input, 1.5);
  },

  filled(context, input) {
    const { upper, lower, band } = mirroredEdges(input, 1.25);
    context.beginPath();
    traceCurve(context, upper, band);
    traceCurve(context, [...lower].reverse(), band, true);
    context.closePath();
    tint(context, input, 0.18);
    stroke(context, input, 1.25);
  },

  // One solid body, no seam down the middle (Ivan, 2026-11-17: "REMOVE center
  // line on ribbon").
  ribbon(context, input) {
    const { upper, lower, band } = mirroredEdges(input, 0, 0.9);
    context.beginPath();
    traceCurve(context, upper, band);
    traceCurve(context, [...lower].reverse(), band, true);
    context.closePath();
    tint(context, input, 0.8);
  },

  bars(context, input) {
    const { box, ratio } = input;
    const row = slots(box, ratio, countFor(box, 8.5, 24, 64), 2);
    const values = resample(input.bands, row.length);
    const floor = box.y + box.height;
    context.fillStyle = input.ink;
    context.beginPath();
    row.forEach(({ x, width }, index) => {
      const height = Math.max(
        2 / ratio,
        snap(values[index] * (box.height - EDGE_CLEARANCE), ratio),
      );
      context.roundRect(x, floor - height, width, height, [
        Math.min(1.5, width / 2),
        Math.min(1.5, width / 2),
        0,
        0,
      ]);
    });
    context.fill();
  },

  'mirror-bars': function mirrorBars(context, input) {
    const { box, ratio } = input;
    const row = slots(box, ratio, countFor(box, 8.5, 24, 64), 2);
    const values = resample(input.bands, row.length);
    const centre = box.y + box.height / 2;
    context.fillStyle = input.ink;
    context.beginPath();
    row.forEach(({ x, width }, index) => {
      const height = Math.max(
        width,
        snap(values[index] * (box.height - EDGE_CLEARANCE * 2), ratio),
      );
      context.roundRect(
        x,
        snap(centre - height / 2, ratio),
        width,
        height,
        width / 2,
      );
    });
    context.fill();
  },

  dots(context, input) {
    const { box, ratio } = input;
    const row = slots(box, ratio, countFor(box, 9.5, 20, 56), 3);
    const values = resample(input.bands, row.length);
    const radius = Math.max(1, Math.min(row[0].width / 2, 2.4));
    const pitch = radius * 2 + 2;
    const floor = box.y + box.height;
    // The grid runs from the floor to the box's top, its rows spread evenly
    // between the two: stacked at a fixed pitch, the part of a pitch the
    // height did not divide into was left empty at the top (Ivan,
    // 2026-11-16: "for the bg ones you are still missing bit of the top").
    // Only the rows wholly inside the meter light.
    const reach = Math.max(0, box.height - radius * 2);
    const rows = Math.max(3, Math.floor(reach / pitch) + 1);
    const spacing = reach / (rows - 1);
    const meterRows = Math.max(
      3,
      Math.min(
        rows,
        Math.floor((floor - input.meterTop - radius * 2) / spacing + 1e-9) + 1,
      ),
    );
    // The unlit dots stay as a faint grid, so the shape reads at rest.
    const lit = new Path2D();
    const dark = new Path2D();
    row.forEach(({ x, width }, index) => {
      const on = Math.round(values[index] * meterRows);
      for (let level = 0; level < rows; level += 1) {
        const target = level < Math.max(1, on) ? lit : dark;
        const cx = x + width / 2;
        const cy = floor - radius - level * spacing;
        target.moveTo(cx + radius, cy);
        target.arc(cx, cy, radius, 0, Math.PI * 2);
      }
    });
    paintUnlit(context, input, () => context.fill(dark));
    context.fillStyle = input.ink;
    context.fill(lit);
  },

  spikes(context, input) {
    const { box, ratio } = input;
    const row = slots(box, ratio, countFor(box, 8, 26, 64), 2);
    const values = resample(input.bands, row.length);
    const floor = box.y + box.height;
    context.fillStyle = input.ink;
    context.beginPath();
    row.forEach(({ x, width }, index) => {
      const height = Math.max(2, values[index] * (box.height - 1));
      const middle = x + width / 2;
      const half = Math.max(1, width * 0.42);
      context.moveTo(middle - half, floor);
      context.lineTo(middle, floor - height);
      context.lineTo(middle + half, floor);
      context.closePath();
    });
    context.fill();
  },

  blocks(context, input) {
    const { box, ratio } = input;
    const row = slots(box, ratio, countFor(box, 10, 20, 56), 3);
    const values = resample(input.bands, row.length);
    // Rungs of one height, as many as the box holds (`ledRows`).
    const rungs = ledRows(box, ratio, LED_CELL, 2);
    const bodies = new Path2D();
    const tops = new Path2D();
    row.forEach(({ x, width }, index) => {
      const lit = Math.max(1, Math.round(values[index] * rungs.length));
      for (let level = 0; level < lit; level += 1) {
        const { y, height } = rungs[level];
        // The top lit rung carries the light, as a held value does.
        (level === lit - 1 && lit > 1 ? tops : bodies).rect(
          x,
          y,
          width,
          height,
        );
      }
    });
    context.fillStyle = input.ink;
    context.fill(bodies);
    context.globalAlpha = 0.9;
    context.fillStyle = input.light;
    context.fill(tops);
    context.globalAlpha = 1;
  },

  outline(context, input) {
    const { box } = input;
    const { points, band } = silhouette(input, soften(input.bands, 1));
    const floor = box.y + box.height;
    context.beginPath();
    traceCurve(context, points, band);
    context.lineTo(box.x + box.width, floor);
    context.lineTo(box.x, floor);
    context.closePath();
    tint(context, input, 0.14);
    context.beginPath();
    traceCurve(context, points, band);
    stroke(context, input, 1.5);
  },

  lattice(context, input) {
    const { box, ratio } = input;
    // The row stands a bead's radius in from each edge, so the beads at the
    // two ends are drawn whole rather than cut by the meter's edge.
    const row = slots(
      { ...box, x: box.x + LATTICE_BEAD, width: box.width - LATTICE_BEAD * 2 },
      ratio,
      countFor(box, 8, 24, 64),
      5,
    );
    const values = resample(input.bands, row.length);
    const floor = box.y + box.height;
    const hair = Math.max(1, Math.round(ratio)) / ratio;
    const rules = new Path2D();
    const beads = new Path2D();
    row.forEach(({ x, width }, index) => {
      const middle = snap(x + width / 2, ratio);
      const top = snap(
        floor - Math.max(3, values[index] * (box.height - 3)),
        ratio,
      );
      rules.rect(middle, top, hair, floor - top);
      beads.moveTo(middle + hair / 2 + LATTICE_BEAD, top);
      beads.arc(middle + hair / 2, top, LATTICE_BEAD, 0, Math.PI * 2);
    });
    context.fillStyle = input.ink;
    context.fill(rules);
    context.fillStyle = input.light;
    context.fill(beads);
  },

  fluid(context, input) {
    const { box, ratio } = input;
    const row = slots(box, ratio, countFor(box, 7.5, 28, 72), 2);
    const values = resample(input.bands, row.length);
    const floor = box.y + box.height;
    // The spectrum behind the wave as one flat step of the trace's colour.
    context.globalAlpha = input.body;
    context.fillStyle = input.ink;
    row.forEach(({ x, width }, index) => {
      const height = Math.max(
        2 / ratio,
        snap(values[index] * (box.height - 4), ratio),
      );
      context.fillRect(x, floor - height, width, height);
    });
    context.globalAlpha = 1;
    // The wave arches, tallest in the middle and tapered at the ends. Two
    // pixels under the top at full: the 1.75px line's outer half then stays
    // `EDGE_CLEARANCE` inside, and `traceCurve` no longer bows past it.
    const centre = box.y + box.height / 2;
    const reach = box.height / 2 - 2;
    const last = Math.max(1, input.wave.length - 1);
    const points = across(
      box,
      input.wave,
      (value, index) =>
        centre -
        clampSigned(value) * reach * Math.sin((Math.PI * index) / last) ** 0.7,
    );
    context.beginPath();
    traceCurve(context, points, bandAround(centre, reach));
    stroke(context, input, 1.75);
  },
};

export default CLASSIC_PAINTERS;
