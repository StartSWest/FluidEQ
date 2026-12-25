/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, render } from '@testing-library/react';
import DeviceBoard from '../../../renderer/device/DeviceBoard';
import { startDevice } from '../../../renderer/device/deviceClient';
import { createDeviceDesk } from '../../../renderer/device/deviceDesk';
import {
  bankFit,
  pageFit,
  type IDeviceFit,
} from '../../../renderer/device/deviceFit';
import type {
  IDeviceNeeds,
  IDevicePiece,
  IDeviceState,
} from '../../../renderer/device/devicePiece';
import { holdLayouts } from '../../../renderer/utils/layoutHold';

/**
 * A theme's sliders while the divider over them is dragged (Ivan, 2026-12-25:
 * "when I am resizing it repaints ... make this super fast and smooth"): the
 * drawing is only scaled to its room, and laid out once, where the hand lets
 * go. Laid out at each step it was 110 ms of every one.
 */
jest.mock('../../../renderer/device/deviceClient', () => ({
  startDevice: jest.fn(),
}));

const NEEDS = { words: {}, readings: [] } as unknown as IDeviceNeeds;
const room = { width: 1_000, height: 400 };
let report: (() => void)[] = [];
/** The design's answers, held until the test lets them come. */
let answers: (() => void)[] = [];
let isAnswering = true;
const client = {
  needs: Promise.resolve(NEEDS),
  size: jest.fn(),
  state: jest.fn(),
  frame: jest.fn(),
  plan: jest.fn(
    ({ size }: IDeviceState) =>
      new Promise((resolve) => {
        const plan = {
          width: size?.W ?? 1_000,
          height: size?.H ?? 500,
          places: {},
        };
        if (isAnswering) {
          resolve(plan);
        } else {
          answers.push(() => resolve(plan));
        }
      }),
  ),
  at: jest.fn(),
  to: jest.fn(),
  moveTo: jest.fn(),
  dispose: jest.fn(),
};

const realObserver = window.ResizeObserver;
beforeAll(() => {
  Object.defineProperty(window, 'ResizeObserver', {
    configurable: true,
    value: jest.fn((callback: () => void) => {
      report.push(callback);
      return {
        observe: () => undefined,
        unobserve: () => undefined,
        disconnect: () => {
          report = report.filter((one) => one !== callback);
        },
      };
    }),
  });
});
afterAll(() => {
  Object.defineProperty(window, 'ResizeObserver', {
    configurable: true,
    value: realObserver,
  });
});

beforeEach(() => {
  report = [];
  answers = [];
  isAnswering = true;
  Object.assign(room, { width: 1_000, height: 400 });
  jest.clearAllMocks();
  jest
    .mocked(startDevice)
    .mockReturnValue(client as unknown as ReturnType<typeof startDevice>);
  jest
    .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockImplementation(() => room.width);
  jest
    .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
    .mockImplementation(() => room.height);
});
afterEach(() => {
  jest.restoreAllMocks();
});

const settled = () => act(async () => {});
const resizeTo = (width: number, height: number) =>
  act(async () => {
    Object.assign(room, { width, height });
    [...report].forEach((each) => each());
  });

/** The heights its design was asked to lay it out for, one after another. */
const askedFor = () => [
  ...new Set(client.plan.mock.calls.map(([{ size }]) => size?.H)),
];

const open = async (fit: IDeviceFit) => {
  const { container } = render(
    <DeviceBoard
      desk={createDeviceDesk()}
      piece={{ code: '', pictures: {} } as unknown as IDevicePiece}
      isOn
      fit={fit}
      onFailed={jest.fn()}
    />,
  );
  await settled();
  const board = container.querySelector<HTMLElement>('.device-board');
  if (!board) {
    throw new Error('no board');
  }
  return board;
};

describe('a row of sliders while its room is resized', () => {
  it('is scaled to the room and asks its design nothing, until it is let go', async () => {
    const board = await open(bankFit(15));
    expect(askedFor()).toEqual([400]);
    const letGo = holdLayouts();
    await resizeTo(1_000, 500);
    await resizeTo(1_000, 600);
    expect(board.style.transform).toBe('scale(1, 1.5)');
    expect(askedFor()).toEqual([400]);

    await act(async () => letGo());
    expect(askedFor()).toEqual([400, 600]);
    expect(board.style.transform).toBe('');
    expect(board.style.aspectRatio).toBe('1000 / 600');
  });

  it('stays scaled until its design has answered for the new room', async () => {
    const board = await open(bankFit(15));
    isAnswering = false;
    const letGo = holdLayouts();
    await resizeTo(1_000, 200);
    await act(async () => letGo());
    expect(board.style.transform).toBe('scale(1, 0.5)');
    await act(async () => answers.forEach((answer) => answer()));
    expect(board.style.transform).toBe('');
  });

  it('is left as it was when the room comes back to its size', async () => {
    const board = await open(bankFit(15));
    const letGo = holdLayouts();
    await resizeTo(1_000, 500);
    await resizeTo(1_000, 400);
    await act(async () => letGo());
    expect(board.style.transform).toBe('');
    expect(askedFor()).toEqual([400]);
  });

  // The control: with nothing held, a new room is laid out as it comes.
  it('is laid out at once with no hand on the divider', async () => {
    const board = await open(bankFit(15));
    await resizeTo(1_000, 500);
    expect(askedFor()).toEqual([400, 500]);
    expect(board.style.transform).toBe('');
  });
});

describe('how a drawing is scaled', () => {
  const plan = { width: 1_000, height: 500, places: {} };

  it('keeps a page device’s proportions, and stretches a row of sliders', () => {
    const was = { width: 1_000, height: 500 };
    expect(pageFit.stretch?.({ width: 1_000, height: 250 }, was, plan)).toEqual(
      [0.5, 0.5],
    );
    expect(
      bankFit(15).stretch?.({ width: 1_200, height: 250 }, was, plan),
    ).toEqual([1.2, 0.5]);
  });
});
