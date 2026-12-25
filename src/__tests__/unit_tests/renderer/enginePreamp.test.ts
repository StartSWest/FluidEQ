import { act, renderHook } from '@testing-library/react';
import {
  useEnginePreamp,
  useEnginePreampReader,
} from '../../../renderer/utils/enginePreamp';
import {
  getAudioDevices,
  lastReadAudioDevices,
} from '../../../renderer/utils/equalizerApi';
import { IEnginePreamp } from '../../../common/enginePreamp';
import { outputHearing } from '../../../renderer/audio/outputSignal';

jest.mock('../../../renderer/utils/equalizerApi', () => {
  const getAudioDevices = jest.fn();
  return {
    getAudioDevices,
    // Open-time readers take the kept list; here it is the same answer.
    readKnownAudioDevices: () => getAudioDevices(),
    lastReadAudioDevices: jest.fn(),
  };
});
jest.mock('../../../renderer/utils/logger', () => ({ reportError: jest.fn() }));
const mockEditor = jest.fn();
jest.mock('../../../renderer/utils/outputEditor', () => ({
  readOutputEditor: () => mockEditor(),
}));

/** The window minimised or shown again, as the page is told. */
const setHidden = async (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

describe('final output preamp display', () => {
  const read = jest.fn();
  const original = window.electron;
  let paint: FrameRequestCallback | undefined;
  const useReadout = (enabled: boolean, state?: unknown) => {
    useEnginePreampReader(enabled, state);
    return useEnginePreamp();
  };
  const devices = (guid: string) =>
    [{ guid, isDefault: true }] as Awaited<ReturnType<typeof getAudioDevices>>;

  beforeEach(() => {
    jest.clearAllMocks();
    paint = undefined;
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: { ipcRenderer: { readEnginePreamp: read } },
    });
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        paint = callback;
        return 1;
      });
    jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      paint = undefined;
    });
    jest.mocked(getAudioDevices).mockResolvedValue(devices('current'));
    mockEditor.mockReturnValue({ editor: undefined });
    read.mockResolvedValue({ gainDb: -3.456, enabled: true, active: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: original,
    });
  });

  // A 60 Hz display's frames. The reader keeps to the window's drawing pace
  // since 2026-11-16 (`WINDOW_DRAWING_PACE_MS`), so frames handed it at one
  // moment are one frame: the clock moves with every tick.
  let clock = 0;
  const tick = async () => {
    await act(async () => {
      const callback = paint;
      paint = undefined;
      clock += 1000 / 60;
      callback?.(clock);
    });
  };

  it('shows measured gain and clears it when automatic control is disabled', async () => {
    const view = renderHook(({ enabled }) => useReadout(enabled), {
      initialProps: { enabled: true },
    });
    await act(async () => {});
    await tick();
    expect(read).toHaveBeenCalledWith('current');
    expect(view.result.current?.gainDb).toBe(-3.46);
    view.rerender({ enabled: false });
    expect(view.result.current).toBeUndefined();
    expect(paint).toBeUndefined();
    view.unmount();
  });

  it('reads once a frame however many places show it', async () => {
    // The side bar's dial and the amp's band screen are both mounted while
    // the window is the amp; each used to run a loop of its own.
    const sideBar = renderHook(() => useReadout(true));
    const amp = renderHook(() => useReadout(true));
    await act(async () => {});
    // One loop asking for frames, not one per place.
    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
    await tick();
    expect(read).toHaveBeenCalledTimes(1);
    expect(sideBar.result.current?.gainDb).toBe(-3.46);
    expect(amp.result.current?.gainDb).toBe(-3.46);

    // One leaving keeps the other's reading going…
    sideBar.unmount();
    expect(amp.result.current?.gainDb).toBe(-3.46);
    await tick();
    expect(read).toHaveBeenCalledTimes(2);

    // …and the last one leaving stops it.
    amp.unmount();
    expect(paint).toBeUndefined();
  });

  it('keeps reading for one place while another has it switched off', async () => {
    const reading = renderHook(() => useReadout(true));
    await act(async () => {});
    await tick();
    const idle = renderHook(() => useReadout(false));

    expect(reading.result.current?.gainDb).toBe(-3.46);
    expect(idle.result.current?.gainDb).toBe(-3.46);
    idle.unmount();
    reading.unmount();
  });

  describe('with nothing sounding', () => {
    /** Two seconds of frames, and whether one is asked for after them. */
    const twoSeconds = async () => {
      for (let frame = 0; frame < 120; frame += 1) {
        // Each frame is asked for by the one before it.
        // eslint-disable-next-line no-await-in-loop
        await tick();
      }
      return paint !== undefined;
    };
    const resting = async () => {
      outputHearing.set(false);
      const view = renderHook(({ state }) => useReadout(true, state), {
        initialProps: { state: 'flat' },
      });
      await act(async () => {});
      expect(await twoSeconds()).toBe(false);
      expect(view.result.current?.gainDb).toBe(-3.46);
      read.mockResolvedValue({ gainDb: -9, enabled: true, active: true });
      return view;
    };
    afterEach(() => outputHearing.set(undefined));

    it('rests, and reads on the first frame of the next sound', async () => {
      const view = await resting();
      act(() => outputHearing.set(true));
      await tick();
      expect(view.result.current?.gainDb).toBe(-9);
      // While it sounds it never rests, however still the number.
      expect(await twoSeconds()).toBe(true);
      view.unmount();
      expect(paint).toBeUndefined();
    });

    it.each(['pointermove', 'pointerdown', 'wheel', 'keydown'])(
      'wakes to a hand on the window: %s',
      async (name) => {
        const view = await resting();
        act(() => {
          window.dispatchEvent(new Event(name));
        });
        await tick();
        expect(view.result.current?.gainDb).toBe(-9);
        view.unmount();
      },
    );

    it('wakes to a change of the equaliser nobody here made', async () => {
      const view = await resting();
      view.rerender({ state: 'a preset from the tray' });
      await tick();
      expect(view.result.current?.gainDb).toBe(-9);
      view.unmount();
    });

    it('does not rest while the number still moves, however little', async () => {
      outputHearing.set(false);
      let gainDb = -6;
      read.mockImplementation(async () => {
        gainDb += 0.001;
        return { gainDb, enabled: true, active: true };
      });
      const view = renderHook(() => useReadout(true));
      await act(async () => {});
      expect(await twoSeconds()).toBe(true);
      view.unmount();
    });

    it('does not rest for an output the capture does not hear', async () => {
      // The default output is silent; the one being edited plays.
      mockEditor.mockReturnValue({ editor: { device: { guid: 'other' } } });
      outputHearing.set(false);
      const view = renderHook(() => useReadout(true));
      await act(async () => {});
      expect(await twoSeconds()).toBe(true);
      expect(read).toHaveBeenLastCalledWith('other');
      view.unmount();
    });

    it('does not rest where nobody can say whether anything sounds', async () => {
      const view = renderHook(() => useReadout(true));
      await act(async () => {});
      expect(await twoSeconds()).toBe(true);
      view.unmount();
    });
  });

  it('goes on at once when the window is come back to, and moves if the outputs did', async () => {
    const view = renderHook(() => useReadout(true));
    await act(async () => {});
    await tick();
    await setHidden(true);
    expect(view.result.current).toBeUndefined();
    expect(paint).toBeUndefined();

    jest.mocked(lastReadAudioDevices).mockReturnValue(devices('current'));
    // Listing the outputs is a PowerShell run: not answered yet.
    let answer: ((list: ReturnType<typeof devices>) => void) | undefined;
    jest.mocked(getAudioDevices).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    await setHidden(false);
    await tick();
    expect(read).toHaveBeenLastCalledWith('current');
    expect(view.result.current?.gainDb).toBe(-3.46);

    await act(async () => answer?.(devices('new')));
    await tick();
    expect(read).toHaveBeenLastCalledWith('new');
    view.unmount();
    Reflect.deleteProperty(document, 'hidden');
    jest.mocked(lastReadAudioDevices).mockReset();
  });

  it('does not let an old output request overwrite the new output', async () => {
    const view = renderHook(() => useReadout(true));
    await act(async () => {});
    let finish: ((value: IEnginePreamp) => void) | undefined;
    read.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await tick();
    jest.mocked(getAudioDevices).mockResolvedValue(devices('new'));
    await act(async () => {
      window.dispatchEvent(new Event('fluideq-output-changed'));
    });
    await tick();
    expect(read).toHaveBeenLastCalledWith('new');
    expect(view.result.current?.gainDb).toBe(-3.46);
    await act(async () => {
      finish?.({ gainDb: -18, enabled: true, active: true });
    });
    expect(view.result.current?.gainDb).toBe(-3.46);
    view.unmount();
    expect(paint).toBeUndefined();
  });

  it('ignores a late failure after a new output is already displaying', async () => {
    const view = renderHook(() => useReadout(true));
    await act(async () => {});
    let fail: ((reason: Error) => void) | undefined;
    read.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          fail = reject;
        }),
    );
    await tick();
    await act(async () => {
      window.dispatchEvent(new Event('fluideq-output-changed'));
    });
    await tick();
    expect(view.result.current?.gainDb).toBe(-3.46);
    await act(async () => {
      fail?.(new Error('old output closed'));
    });
    expect(view.result.current?.gainDb).toBe(-3.46);
    view.unmount();
  });

  // One failed read used to end the loop: the readout stayed blank until the
  // output changed or the window was hidden and shown again.
  it('keeps reading after a read of the current output fails, and says so once', async () => {
    const { reportError } = jest.requireMock('../../../renderer/utils/logger');
    const view = renderHook(() => useReadout(true));
    await act(async () => {});
    read.mockRejectedValueOnce(new Error('pipe busy'));
    read.mockRejectedValueOnce(new Error('pipe busy'));
    await tick();
    expect(view.result.current).toBeUndefined();
    await tick();
    expect(reportError).toHaveBeenCalledTimes(1);

    await tick();
    expect(view.result.current?.gainDb).toBe(-3.46);
    view.unmount();
  });
});
