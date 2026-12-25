/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A theme's line and nodes lie on the window's own ground, so they are told
 * which side of the Brightness it is on, and again when it is changed: Space
 * Capsule's dark tapes stood as grey bars over the curves of a white graph
 * (2026-12-24).
 */

import { act, render } from '@testing-library/react';
import { scaleLinear, scaleLog } from 'd3';
import type { IDeviceState } from 'renderer/device/devicePiece';
import type { TWornDevice } from 'renderer/device/wornDevices';
import useGraphEqDevice from 'renderer/graph/useGraphEqDevice';
import { setLightWindow } from 'renderer/utils/windowSide';

const mockTold = jest.fn<void, [IDeviceState]>();
jest.mock('renderer/device/deviceClient', () => ({
  startDevice: () => ({
    plan: async () => ({ places: {} }),
    state: (state: IDeviceState) => mockTold(state),
    size: jest.fn(),
    dispose: jest.fn(),
  }),
}));

type TArgs = Parameters<typeof useGraphEqDevice>;
const THEME: TWornDevice = { code: '', pictures: {} };
const NO_CURVES: TArgs[1] = [];
const NO_POINTS: TArgs[3] = [];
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
} as unknown as TArgs[4];

const Graph = () => {
  const { under, over } = useGraphEqDevice(
    THEME,
    NO_CURVES,
    undefined,
    NO_POINTS,
    PLOT,
  );
  return (
    <>
      <div ref={under} />
      <div ref={over} />
    </>
  );
};
const lastTold = () => mockTold.mock.lastCall?.[0].v['graph.isLight'];

afterEach(() => act(() => setLightWindow(false)));

it('tells the drawing which side the window is on, and when it changes', async () => {
  await act(async () => {
    render(<Graph />);
  });
  expect(lastTold()).toBe(false);
  act(() => setLightWindow(true));
  expect(lastTold()).toBe(true);
  act(() => setLightWindow(false));
  expect(lastTold()).toBe(false);
});
