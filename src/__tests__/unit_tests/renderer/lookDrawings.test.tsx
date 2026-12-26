/**
 * @jest-environment jsdom
 *
 * A look goes on whole or not yet (Ivan, 2026-12-25): with the first of its
 * drawings here and the others on their way, the sliders, the left column and
 * the wave stood empty for seconds.
 */

import { act, renderHook } from '@testing-library/react';
import type { ILookDrawingsStep, TLookDrawings } from 'common/lookDevice';
import type { ILookPack } from 'common/lookPack';
import { dressWhole, useDressing } from 'renderer/store/lookDrawings';

/** How long its drawing out of sight takes: nothing, unless a test holds it. */
let mockDrawn: Promise<void> = Promise.resolve();
jest.mock('renderer/store/lookRehearsal', () => ({
  rehearseLook: () => mockDrawn,
  endRehearsal: jest.fn(),
}));

const pack = (id: string, version = 1): ILookPack =>
  ({ id, version, devices: { schema: 1, pages: {} } }) as unknown as ILookPack;
const plain = (id: string): ILookPack => ({ id, version: 1 }) as ILookPack;

/** What main answers, look by look, when the test says so. */
const answers = new Map<string, (came: TLookDrawings) => void>();
const bringLookDevices = jest.fn(
  (id: string) =>
    new Promise<TLookDrawings>((resolve) => {
      answers.set(id, resolve);
    }),
);
let step: ((said: ILookDrawingsStep) => void) | undefined;

beforeAll(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        bringLookDevices,
        onLookDevicesStep: (listener: typeof step) => {
          step = listener;
          return () => undefined;
        },
      },
    },
  });
});
beforeEach(() => bringLookDevices.mockClear());

const answer = (id: string, came: TLookDrawings) =>
  act(async () => {
    answers.get(id)?.(came);
  });
const press = (look: ILookPack, putOn: () => void) =>
  act(async () => {
    dressWhole(look, putOn);
  });

describe('putting a look on', () => {
  it('waits until all of it is here, and says how much has come', async () => {
    const putOn = jest.fn();
    const { result } = renderHook(() => useDressing('accordion'));
    await press(pack('accordion'), putOn);
    expect(putOn).not.toHaveBeenCalled();
    expect(result.current).toEqual({
      id: 'accordion',
      part: 0,
      hasFailed: false,
    });
    act(() => step?.({ id: 'accordion', done: 8, all: 32 }));
    expect(result.current?.part).toBe(0.25);
    // Another look's files are not this one's.
    act(() => step?.({ id: 'boombox', done: 31, all: 32 }));
    expect(result.current?.part).toBe(0.25);
    await answer('accordion', 'whole');
    expect(putOn).toHaveBeenCalledTimes(1);
    expect(result.current).toBeUndefined();
  });

  it('waits until it is drawn, with its key full meanwhile', async () => {
    const putOn = jest.fn();
    let finish: () => void = () => undefined;
    mockDrawn = new Promise((resolve) => {
      finish = resolve;
    });
    const { result } = renderHook(() => useDressing('harmonica'));
    await press(pack('harmonica'), putOn);
    await answer('harmonica', 'whole');
    expect(putOn).not.toHaveBeenCalled();
    expect(result.current?.part).toBe(1);
    await act(async () => finish());
    expect(putOn).toHaveBeenCalledTimes(1);
    expect(result.current).toBeUndefined();
    mockDrawn = Promise.resolve();
  });

  it('is at once for one that is here whole, or that draws nothing', async () => {
    const putOn = jest.fn();
    await press(pack('accordion'), putOn);
    await press(plain('walnut'), putOn);
    expect(putOn).toHaveBeenCalledTimes(2);
    expect(bringLookDevices).not.toHaveBeenCalled();
    // The control: a new version of it is brought again.
    await press(pack('accordion', 2), putOn);
    expect(putOn).toHaveBeenCalledTimes(2);
    expect(bringLookDevices).toHaveBeenCalledWith('accordion');
    await answer('accordion', 'whole');
    expect(putOn).toHaveBeenCalledTimes(3);
  });

  it('leaves the window as it is when some of it could not come, until it is pressed again', async () => {
    const putOn = jest.fn();
    const { result } = renderHook(() => useDressing('jukebox'));
    await press(pack('jukebox'), putOn);
    await answer('jukebox', 'part');
    expect(putOn).not.toHaveBeenCalled();
    expect(result.current?.hasFailed).toBe(true);
    await press(pack('jukebox'), putOn);
    expect(result.current?.hasFailed).toBe(false);
    await answer('jukebox', 'whole');
    expect(putOn).toHaveBeenCalledTimes(1);
  });

  it('puts on the last one pressed, and not the one before it', async () => {
    const first = jest.fn();
    const second = jest.fn();
    await press(pack('orrery'), first);
    await press(pack('turntable'), second);
    await answer('orrery', 'whole');
    expect(first).not.toHaveBeenCalled();
    await answer('turntable', 'whole');
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('goes on with FluidEQ’s own pages while the server keeps the drawings back, and asks again the next time', async () => {
    const putOn = jest.fn();
    await press(pack('washi'), putOn);
    await answer('washi', 'none');
    expect(putOn).toHaveBeenCalledTimes(1);
    await press(pack('washi'), putOn);
    expect(bringLookDevices).toHaveBeenCalledTimes(2);
    await answer('washi', 'whole');
    expect(putOn).toHaveBeenCalledTimes(2);
  });
});
