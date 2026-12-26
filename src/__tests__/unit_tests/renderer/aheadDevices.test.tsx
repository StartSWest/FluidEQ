/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, render } from '@testing-library/react';
import {
  DevicePageProvider,
  lastStand,
  pieceOfStage,
  pressForDevice,
  takeDevice,
  type TDevicePage,
} from '../../../renderer/device/aheadDevices';
import DeviceBoard from '../../../renderer/device/DeviceBoard';
import { startDevice } from '../../../renderer/device/deviceClient';
import { createDeviceDesk } from '../../../renderer/device/deviceDesk';
import type {
  IDeviceNeeds,
  IDevicePiece,
  IDeviceState,
} from '../../../renderer/device/devicePiece';
import {
  approachDevice,
  setWornDevices,
} from '../../../renderer/device/wornDevices';

/**
 * A filter's drawing begun as the key goes down, so that its page does not
 * open empty (Ivan's own window, 2026-12-24).
 */
jest.mock('../../../renderer/device/deviceClient', () => ({
  startDevice: jest.fn(),
}));

const PLAN = { width: 1_000, height: 500, places: {} };
const NEEDS = { words: {}, readings: [] } as unknown as IDeviceNeeds;

const fakeClient = () => ({
  needs: Promise.resolve(NEEDS),
  size: jest.fn(),
  state: jest.fn(),
  frame: jest.fn(),
  plan: jest.fn(() => Promise.resolve(PLAN)),
  at: jest.fn(),
  to: jest.fn(),
  moveTo: jest.fn(),
  channels: jest.fn(),
  dispose: jest.fn(),
});
let started: ReturnType<typeof fakeClient>[] = [];

const piece = (name: string) =>
  ({ code: name, pictures: {} }) as unknown as IDevicePiece;
/** The files' arrival, one theme's piece at a time, when the test says so. */
let arrive: Record<string, (piece: IDevicePiece) => void> = {};
let reads: string[] = [];
let theme = 0;

beforeEach(() => {
  started = [];
  arrive = {};
  reads = [];
  jest.mocked(startDevice).mockImplementation(() => {
    const client = fakeClient();
    started.push(client);
    return client as unknown as ReturnType<typeof startDevice>;
  });
  theme += 1;
  setWornDevices('rack', {
    key: `theme ${theme}`,
    pieces: new Set(['denoise', 'eq', 'room']),
    read: (name) => {
      reads.push(name);
      return new Promise((resolve) => {
        arrive[name] = resolve;
      });
    },
  });
});

const settled = () => act(async () => {});
const nextFrame = () =>
  act(async () => {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  });
const fingerUp = () => window.dispatchEvent(new Event('pointerup'));

const options = { onShown: jest.fn(), onFailed: jest.fn() };
const host = () => document.createElement('div');

describe('a filter whose key goes down', () => {
  it('has its drawing begun once its files are here, and its page takes it', async () => {
    pressForDevice('dsp', 'denoise');
    await settled();
    expect(started).toHaveLength(0);
    const denoise = piece('denoise');
    arrive.denoise(denoise);
    await settled();
    expect(started).toHaveLength(1);

    const page = host();
    // Read whole, with its edge, so it is the one the page is handed.
    const [[, begun]] = jest.mocked(startDevice).mock.calls;
    fingerUp();
    const taken = takeDevice(page, begun, 'dsp', options);
    expect(taken).toBe(started[0]);
    expect(started[0].moveTo).toHaveBeenCalledWith(page, options);
    await nextFrame();
    expect(started).toHaveLength(1);
    expect(started[0].dispose).not.toHaveBeenCalled();
  });

  it('lets the drawing go when the finger comes up elsewhere', async () => {
    pressForDevice('dsp', 'denoise');
    await settled();
    arrive.denoise(piece('denoise'));
    await settled();
    fingerUp();
    await nextFrame();
    expect(started[0].dispose).toHaveBeenCalledTimes(1);
  });

  it('begins nothing for files that come after the finger is up', async () => {
    pressForDevice('dsp', 'denoise');
    await settled();
    fingerUp();
    await nextFrame();
    arrive.denoise(piece('denoise'));
    await settled();
    expect(started).toHaveLength(0);
  });

  it('begins nothing where the theme has no drawing', async () => {
    pressForDevice('dsp', 'crossfade');
    await settled();
    expect(reads).toEqual([]);
    expect(started).toHaveLength(0);
  });

  it('is named after its stage’s card', () => {
    expect(['bassForge', 'eq', 'knobEq'].map(pieceOfStage)).toEqual([
      'bass-forge',
      'eq',
      'knob-eq',
    ]);
  });
});

describe('the files of a filter the pointer reaches', () => {
  it('are fetched then, once, and kept for its page alone', async () => {
    approachDevice('rack', 'denoise');
    approachDevice('rack', 'denoise');
    expect(reads).toEqual(['denoise']);
    arrive.denoise(piece('denoise'));
    await settled();
    approachDevice('rack', 'eq');
    // Passed by without being opened, they are fetched again.
    approachDevice('rack', 'denoise');
    expect(reads).toEqual(['denoise', 'eq', 'denoise']);
  });

  it('are kept if it is come back to while they were on their way', async () => {
    approachDevice('rack', 'denoise');
    approachDevice('rack', 'eq');
    pressForDevice('dsp', 'denoise');
    arrive.denoise(piece('denoise'));
    await settled();
    expect(started).toHaveLength(1);
    fingerUp();
    await nextFrame();
  });
});

describe('a filter’s page opened again', () => {
  const room = { width: 1_200, height: 700 };
  const open = (own: IDevicePiece, page: TDevicePage) => {
    const desk = createDeviceDesk();
    desk.write('mode.target', { value: page === 'dsp' ? -14 : -20 });
    return render(
      <DevicePageProvider value={page}>
        <DeviceBoard
          desk={desk}
          piece={own}
          isOn
          fit={{
            from: 'box',
            win: () => 'b',
            size: () => ({}),
            width: ({ width }) => width,
          }}
          onFailed={jest.fn()}
        />
      </DevicePageProvider>,
    );
  };
  const boardOf = ({ container }: ReturnType<typeof render>) =>
    container.querySelector<HTMLElement>('.device-board');

  beforeEach(() => {
    jest
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(room.width);
    jest
      .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
      .mockReturnValue(room.height);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('stands as it last stood from its first frame, and is told so at once', async () => {
    const own = piece('normalizer');
    const first = open(own, 'dsp');
    // Nothing is known of it: no place, and nothing to say, until it answers.
    expect(boardOf(first)?.style.width).toBe('');
    expect(started[0].state).not.toHaveBeenCalled();
    await settled();
    expect(boardOf(first)?.style.width).toBe('1200px');
    expect(started[0].size).toHaveBeenCalledTimes(1);
    first.unmount();

    const again = open(own, 'dsp');
    expect(boardOf(again)?.style.width).toBe('1200px');
    const [told] = started[1].state.mock.calls[0] as unknown as [IDeviceState];
    expect(told.v['mode.target']).toBe(-14);
    expect(started[1].size.mock.calls).toEqual(started[0].size.mock.calls);
  });

  it('keeps nothing of the hand that was on it', async () => {
    const own = piece('normalizer');
    const first = open(own, 'dsp');
    await settled();
    first.unmount();
    expect(lastStand(own, 'dsp')?.state).toMatchObject({
      hand: undefined,
      near: undefined,
      was: {},
    });
  });

  it('never stands as the same drawing did on another page', async () => {
    const own = piece('eq');
    const first = open(own, 'dsp');
    await settled();
    first.unmount();
    const mic = open(own, 'mic');
    expect(boardOf(mic)?.style.width).toBe('');
    expect(started[1].state).not.toHaveBeenCalled();
    await settled();
    const [told] = started[1].state.mock.calls[0] as unknown as [IDeviceState];
    expect(told.v['mode.target']).toBe(-20);
  });
});
