/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The next look is drawn out of sight while this one is worn, and is there
 * from its first frame (Ivan, 2026-12-25: "when a new theme load it take some
 * time to contnue showing the grahp and sldier i want all to show instant and
 * continuos"). The sliders' place stands for every drawn part of the window.
 */

import { act, render } from '@testing-library/react';
import type { ILookPack } from 'common/lookPack';
import { startDevice } from 'renderer/device/deviceClient';
import { bankFit } from 'renderer/device/deviceFit';
import DevicePanel from 'renderer/device/DevicePanel';
import type { IDevicePiece, IDeviceState } from 'renderer/device/devicePiece';
import { wearDevicesOf } from 'renderer/device/deviceSource';
import { useDeviceControl } from 'renderer/device/deviceStage';
import { COMING, useWornDevice } from 'renderer/device/wornDevices';
import {
  endRehearsal,
  isRehearsed,
  rehearseLook,
} from 'renderer/store/lookRehearsal';

jest.mock('renderer/device/deviceClient', () => ({ startDevice: jest.fn() }));
// The graph's own style has its test beside the scenes'.
jest.mock('renderer/graph/drawnStyleAhead', () => ({
  buildDrawnStyleAhead: jest.fn(async () => undefined),
  dropDrawnStyleAhead: jest.fn(),
}));

interface IFakeClient {
  of: string;
  host: HTMLElement;
  show: () => void;
  fail: () => void;
  state: jest.Mock<void, [IDeviceState]>;
  size: jest.Mock;
  moveTo: jest.Mock;
  dispose: jest.Mock;
}
let started: IFakeClient[] = [];
const startedFor = (code: string) => started.filter(({ of }) => of === code);

const theme = (id: string): ILookPack =>
  ({
    id,
    version: 1,
    pictures: {},
    names: { en: id },
    devices: { schema: 1, pages: {} },
    controls: { slider: {} },
  }) as unknown as ILookPack;

const room = { width: 1_000, height: 400 };
beforeAll(() => {
  Object.defineProperty(window, 'ResizeObserver', {
    configurable: true,
    value: jest.fn(() => ({
      observe: () => undefined,
      unobserve: () => undefined,
      disconnect: () => undefined,
    })),
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookDevices: async () => ['main-eq'],
        readLookDevice: async (id: string) => ({ code: id, pictures: {} }),
      },
    },
  });
});
beforeEach(() => {
  started = [];
  jest
    .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockImplementation(() => room.width);
  jest
    .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
    .mockImplementation(() => room.height);
  jest.mocked(startDevice).mockImplementation((host, { code }, options) => {
    let heard = options;
    let isShown = false;
    const client: IFakeClient = {
      of: code,
      host,
      show: () => {
        isShown = true;
        heard.onShown();
      },
      fail: () => heard.onFailed('broke'),
      state: jest.fn(),
      size: jest.fn(),
      moveTo: jest.fn((next: HTMLElement, taking: typeof options) => {
        client.host = next;
        heard = taking;
        if (isShown) {
          taking.onShown();
        }
      }),
      dispose: jest.fn(),
    };
    started.push(client);
    return {
      needs: Promise.resolve({
        words: { gain: `gain of ${code}` },
        readings: [],
      }),
      plan: async ({ size }: IDeviceState) => ({
        width: size.W,
        height: size.H,
        places: {},
      }),
      frame: jest.fn(),
      at: jest.fn(),
      to: jest.fn(),
      channels: jest.fn(),
      ...client,
    } as unknown as ReturnType<typeof startDevice>;
  });
});
afterEach(() => {
  jest.restoreAllMocks();
});

const settled = () =>
  act(async () => {
    for (let turn = 0; turn < 12; turn += 1) {
      // eslint-disable-next-line no-await-in-loop -- one turn at a time
      await Promise.resolve();
    }
  });
const painted = async () => {
  await act(async () => {
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  });
  await settled();
};

const BAND = 4.5;
const Band = () => {
  useDeviceControl('band.0.gain', { value: BAND });
  useDeviceControl('graph.isLight', { value: false });
  return undefined;
};
/** What stood in the sliders' place, one entry for each time it changed. */
let seen: string[] = [];
const nameOf = (piece: IDevicePiece | typeof COMING | undefined) => {
  if (piece === COMING) {
    return 'empty';
  }
  return piece ? piece.code : 'own';
};
const FIT = bankFit(1);
const Sliders = () => {
  const piece = useWornDevice('sliders', 'main-eq');
  const name = nameOf(piece);
  if (seen[seen.length - 1] !== name) {
    seen.push(name);
  }
  return piece && piece !== COMING ? (
    <DevicePanel piece={piece} fit={FIT} isOn onFailed={jest.fn()}>
      <Band />
    </DevicePanel>
  ) : undefined;
};

const wear = async (pack: ILookPack) => {
  await act(async () => {
    wearDevicesOf('sliders', pack);
  });
};
/** The window with `id` worn, its sliders drawn. */
const windowIn = async (id: string) => {
  seen = [];
  const page = render(<Sliders />);
  await wear(theme(id));
  await settled();
  startedFor(id)[0].show();
  seen = [];
  return page;
};

it('is there from its first frame, drawn with the values of the window', async () => {
  const page = await windowIn('oak');
  const [oak] = startedFor('oak');
  const next = theme('pine');
  const done = rehearseLook(next);
  await painted();
  const [pine] = startedFor('pine');
  // Out of sight, in its own words, with what the sliders say now.
  expect(page.container.contains(pine.host)).toBe(false);
  expect(pine.state.mock.lastCall?.[0]).toMatchObject({
    v: { 'band.0.gain': BAND },
    w: { gain: 'gain of pine' },
  });
  expect(pine.size).toHaveBeenLastCalledWith(1_000, 400, 1_000);
  expect(isRehearsed(next)).toBe(false);
  expect(oak.dispose).not.toHaveBeenCalled();

  pine.show();
  await act(() => done);
  expect(isRehearsed(next)).toBe(true);
  await wear(next);
  await settled();
  expect(seen).toEqual(['pine']);
  expect(startedFor('pine')).toHaveLength(1);
  expect(page.container.contains(pine.host)).toBe(true);
  expect(oak.dispose).toHaveBeenCalledTimes(1);
  // Its own by now: the rehearsal's end takes nothing from the page.
  endRehearsal();
  await painted();
  expect(pine.dispose).not.toHaveBeenCalled();
  page.unmount();
  expect(pine.dispose).toHaveBeenCalledTimes(1);
});

// The control: what every change was before.
it('leaves the place empty when it was not rehearsed', async () => {
  const page = await windowIn('elm');
  await wear(theme('ash'));
  await settled();
  expect(seen).toEqual(['empty', 'ash']);
  page.unmount();
});

it('goes with its place when the page it was on is left', async () => {
  const page = await windowIn('fir');
  rehearseLook(theme('yew'));
  await painted();
  const [yew] = startedFor('yew');
  const before = yew.state.mock.calls.length;
  page.rerender(<Sliders key="again" />);
  await settled();
  expect(yew.dispose).toHaveBeenCalledTimes(1);
  expect(yew.state.mock.calls).toHaveLength(before);
  endRehearsal();
  await painted();
  page.unmount();
});

it('is drawn for the side of Brightness the window will be on', async () => {
  const page = await windowIn('ebony');
  const light = {
    ...theme('linen'),
    theme: { shade: 100, brightness: 'light' },
  } as unknown as ILookPack;
  rehearseLook(light);
  await painted();
  expect(startedFor('linen')[0].state.mock.lastCall?.[0].v).toEqual({
    'band.0.gain': BAND,
    'graph.isLight': true,
    'stage.on': true,
  });
  endRehearsal();
  await painted();
  page.unmount();
});

it('is let go when another look is wanted in its place', async () => {
  const page = await windowIn('teak');
  rehearseLook(theme('cedar'));
  await painted();
  const [cedar] = startedFor('cedar');
  rehearseLook(theme('maple'));
  await painted();
  expect(cedar.dispose).toHaveBeenCalledTimes(1);
  expect(startedFor('maple')).toHaveLength(1);
  endRehearsal();
  await painted();
  expect(startedFor('maple')[0].dispose).toHaveBeenCalledTimes(1);
  page.unmount();
});

it('is not waited for when its drawing breaks, and is begun again once worn', async () => {
  const page = await windowIn('birch');
  const next = theme('beech');
  const done = rehearseLook(next);
  await painted();
  startedFor('beech')[0].fail();
  await act(() => done);
  expect(isRehearsed(next)).toBe(true);
  await wear(next);
  await settled();
  expect(startedFor('beech')).toHaveLength(2);
  endRehearsal();
  await painted();
  page.unmount();
});
