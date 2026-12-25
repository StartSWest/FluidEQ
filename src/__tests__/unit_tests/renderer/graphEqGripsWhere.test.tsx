/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Which windows have the two grips at a band's sides on the main graph (Ivan,
 * 2026-12-24): the one with no theme and Blued Steel, whose nodes are the
 * graph's own, have FluidEQ's; a theme that draws the nodes has its own where
 * it draws them, and none where it does not.
 */

import { act, render } from '@testing-library/react';
import { scaleLinear, scaleLog } from 'd3';
import type { IDevicePlace } from 'renderer/device/devicePiece';
import { COMING, type TWornDevice } from 'renderer/device/wornDevices';
import type { IEditableChartPoint } from 'renderer/graph/ChartController';
import useGraphEqDevice from 'renderer/graph/useGraphEqDevice';

const box = (size: number): IDevicePlace => ({
  kind: 'drag',
  x: -size / 2,
  y: -size / 2,
  w: size,
  h: size,
});
let mockPlaces: Record<string, IDevicePlace> = {};
jest.mock('renderer/device/deviceClient', () => ({
  startDevice: () => ({
    plan: async () => ({ places: mockPlaces }),
    state: jest.fn(),
    size: jest.fn(),
    dispose: jest.fn(),
  }),
}));

const PLOT = {
  xScale: scaleLog().domain([20, 20000]).range([0, 900]),
  yScale: scaleLinear().domain([-20, 20]).range([400, 0]),
  width: 960,
  height: 440,
  left: 30,
  top: 20,
  plotLeft: 0,
  plotWidth: 900,
  plotHeight: 400,
} as unknown as Parameters<typeof useGraphEqDevice>[4];

const POINTS = [
  {
    id: 'one',
    data: { x: 1000, y: 6 },
    parameters: { frequency: 1000, gain: 6, quality: 1.41 },
    width: {
      factor: 1,
      sampleRate: 48000,
      onChange: jest.fn(),
      onHome: jest.fn(),
    },
    selected: true,
    isEnabled: true,
    isLocked: false,
  },
] as unknown as readonly IEditableChartPoint[];
const NO_CURVES: Parameters<typeof useGraphEqDevice>[1] = [];

const gripsUnder = async (piece: TWornDevice) => {
  let grips = 'not asked';
  const Graph = () => {
    const { under, over, width } = useGraphEqDevice(
      piece,
      NO_CURVES,
      undefined,
      POINTS,
      PLOT,
    );
    grips = 'none';
    if (width) {
      grips = width.isDrawn ? 'its own' : 'the theme’s';
    }
    return (
      <>
        <div ref={under} />
        <div ref={over} />
      </>
    );
  };
  await act(async () => {
    render(<Graph />);
  });
  return grips;
};
const THEME: TWornDevice = { code: '', pictures: {} };

it('are FluidEQ’s own where no theme draws the nodes', async () => {
  expect(await gripsUnder(undefined)).toBe('its own');
});

it('are the theme’s where it draws them', async () => {
  mockPlaces = { node: box(20), 'node.width': box(8) };
  expect(await gripsUnder(THEME)).toBe('the theme’s');
});

it('are not there for a theme that draws the nodes without them', async () => {
  mockPlaces = { node: box(20) };
  expect(await gripsUnder(THEME)).toBe('none');
});

it('are not there while a theme’s drawing is on its way', async () => {
  expect(await gripsUnder(COMING)).toBe('none');
});
