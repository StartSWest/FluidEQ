/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The graph under the page and Tune with AI's pane beside it meet with no
 * seam (Ivan, 2026-12-16: "is that gray line to the right of the graph").
 * The graph's width is the column's content box less the pane's room; the
 * room was counted from the column's outer edge, its 3px side padding
 * wider, so the graph stopped 3px short of the pane. Measured in his window:
 * a column from 132 to 2524 with 3px padding, the pane from 2060.
 */
import { soundChatRoom } from '../../../renderer/soundChat/SoundChatColumn';

/** Where the graph's right edge lands: its box is a share of the content box. */
const graphRight = (left: number, right: number, pad: number, room: number) =>
  left + pad + (right - left - 2 * pad) - room;

it('gives up exactly the room that brings the graph to the pane’s edge', () => {
  const room = soundChatRoom(2524, 3, 2060);
  expect(graphRight(132, 2524, 3, room)).toBe(2060);
  // The control: counted from the outer edge, the graph stops 3px short.
  expect(graphRight(132, 2524, 3, 2524 - 2060)).toBe(2057);
});

it('is the plain distance where the column has no side padding', () => {
  expect(soundChatRoom(1600, 0, 1200)).toBe(400);
});
