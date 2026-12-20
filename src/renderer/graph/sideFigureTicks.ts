/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import type { ScaleLinear } from 'd3';
import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import { GAIN_AXIS_TICKS, UNITY_TICKS } from './graphPaper';

/**
 * Which figures the side scales print at a height: the gain down the left
 * and the live level down the right, on the graph and on the Studio's grid
 * alike, each the same scale thinned so the marks left stay exact.
 */

/**
 * Pixels between the highest figure's line and the next one's before the two
 * read apart. Inside the plot every figure stands over its line except the
 * highest, which hangs under it, off the plot's top edge otherwise
 * (`_graphThemeChart.scss`), so those two close in on each other from both
 * sides: two lines of 0.75rem text and the air between them. At 26 (a 300px
 * graph) "+60 dB" and "+20 dB" read as one smudge; from about 36 they read
 * apart. Every other pair needs less, so this is what a scale thins by.
 */
const FIGURE_PAIR_ROOM = 36;

/**
 * Pixels between two level rules on a paper that prints no figures
 * (`PlayerPaper.tsx`): a rule needs only to stand clear of the next.
 */
const RULE_PAIR_ROOM = 22;

/** The marks a level scale `span` pixels tall keeps, each pair `room` apart. */
const levelTicksIn = (span: number, room: number): number[] => {
  if (span < room) {
    return [MAX_GAIN];
  }
  if (span < 2 * room) {
    return [MIN_GAIN, MAX_GAIN];
  }
  if (span < 4 * room) {
    return [MIN_GAIN, 0, MAX_GAIN];
  }
  return GAIN_AXIS_TICKS;
};

const spanOf = (scale: ScaleLinear<number, number>) =>
  Math.abs(Number(scale(MAX_GAIN)) - Number(scale(MIN_GAIN)));

/**
 * The figures a level scale prints: a near-flat wave cannot carry five.
 * They were thinned by the room a rule needs, which served while the figures
 * stood beside the plot; inside it, the Studio's stage at the window's
 * narrowest (a 130px plot) printed "+20 dB" 2px over "+10 dB" (Ivan,
 * 2026-12-07: "studio needs to show the labels inside like the graph").
 */
export const liveLevelTicksFor = (level: ScaleLinear<number, number>) =>
  levelTicksIn(spanOf(level), FIGURE_PAIR_ROOM);

/** The level rules a paper with no figures draws, thinned only as rules. */
export const liveLevelRulesFor = (level: ScaleLinear<number, number>) =>
  levelTicksIn(spanOf(level), RULE_PAIR_ROOM);

/** The gain labels a short plot keeps: its two ends and unity. */
const GAIN_AXIS_ENDS_AND_UNITY = [MIN_GAIN, 0, MAX_GAIN];

/**
 * The gain labels down the left, thinned the way the live scale's are.
 *
 * They were all five at every height, and a graph at its floor — which is
 * where a short window's pages open it (`shortWindowPaneKey`) — printed +20
 * through -20 over one another in a 55px plot while the right-hand scale beside
 * them had already thinned itself to two. Unity is the one label kept to the
 * last: it is the line every curve is read against.
 */
export const gainAxisTicksFor = (
  gain: ScaleLinear<number, number>,
): number[] => {
  const span = spanOf(gain);
  const inner = (() => {
    if (span < 2 * FIGURE_PAIR_ROOM) {
      return UNITY_TICKS;
    }
    if (span < 4 * FIGURE_PAIR_ROOM) {
      return GAIN_AXIS_ENDS_AND_UNITY;
    }
    return GAIN_AXIS_TICKS;
  })();
  // The EQ's axis compresses what lies past ±20 dB into the plot's ends
  // (`eqGainScale`); each end is named by how far it reaches, once it is
  // tall enough to hold a label clear of the ±20 one beside it.
  const domain = gain.domain().map(Number);
  const low = Math.min(...domain);
  const high = Math.max(...domain);
  const reach = Math.abs(Number(gain(high)) - Number(gain(MAX_GAIN)));
  if (inner === UNITY_TICKS || high <= MAX_GAIN || reach < FIGURE_PAIR_ROOM) {
    return inner;
  }
  return [low, ...inner, high];
};
