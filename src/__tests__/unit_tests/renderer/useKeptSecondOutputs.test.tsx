/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The window's view of the second outputs main keeps on Windows: it shows
 * what main says and sends what a hand changed, and starts or stops nothing
 * itself, so an output plays on whatever becomes of the page. And the one
 * hand-over: the choice the page kept before main did.
 */

import { act, renderHook } from '@testing-library/react';
import type {
  ISecondOutputChoice,
  ISecondOutputsState,
} from '../../../common/secondOutputs';
import type { TOutputDelayKind } from '../../../common/outputDelay';
import useKeptSecondOutputs from '../../../renderer/audio/useKeptSecondOutputs';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const B = '{bbbbbbbb-2222-2222-2222-222222222222}';
const C = '{cccccccc-3333-3333-3333-333333333333}';
const TARGETS_KEY = 'fluideq-mirror-target-guids';
const VOLUMES_KEY = 'fluideq-mirror-volumes';

const kept = (
  over: Partial<ISecondOutputsState> = {},
): ISecondOutputsState => ({
  isKept: true,
  guids: [],
  volumes: {},
  running: [],
  failed: [],
  delays: {},
  ...over,
});

/** Main, as the page's bridge reaches it. */
const aMain = (first: ISecondOutputsState | undefined) => {
  const stateListeners = new Set<(state: ISecondOutputsState) => void>();
  const delayListeners = new Set<
    (guid: string, milliseconds: number, kind?: TOutputDelayKind) => void
  >();
  const adopted: ISecondOutputChoice[] = [];
  const toggled: string[] = [];
  const levels: [string, number][] = [];
  const bridge = {
    getSecondOutputs: jest.fn(async () => first),
    onSecondOutputs: (listener: (state: ISecondOutputsState) => void) => {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
    onSecondOutputDelay: (
      listener: (
        guid: string,
        milliseconds: number,
        kind?: TOutputDelayKind,
      ) => void,
    ) => {
      delayListeners.add(listener);
      return () => {
        delayListeners.delete(listener);
      };
    },
    adoptSecondOutputs: async (choice: ISecondOutputChoice) => {
      adopted.push(choice);
    },
    toggleSecondOutput: async (guid: string) => {
      toggled.push(guid);
    },
    setSecondOutputVolume: async (guid: string, volume: number) => {
      levels.push([guid, volume]);
    },
  };
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { platform: 'win32', ipcRenderer: bridge },
  });
  return {
    bridge,
    adopted,
    toggled,
    levels,
    listening: () => stateListeners.size + delayListeners.size,
    says: (state: ISecondOutputsState) =>
      act(() => stateListeners.forEach((listener) => listener(state))),
    delays: (guid: string, milliseconds: number, kind?: TOutputDelayKind) =>
      act(() =>
        delayListeners.forEach((listener) =>
          listener(guid, milliseconds, kind),
        ),
      ),
  };
};

const previousElectron = Object.getOwnPropertyDescriptor(window, 'electron');
beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  if (previousElectron) {
    Object.defineProperty(window, 'electron', previousElectron);
  } else {
    Reflect.deleteProperty(window, 'electron');
  }
});

/** As many turns of the promise queue as main's answer takes to be acted on. */
const turns = (count: number): Promise<void> =>
  count === 0
    ? Promise.resolve()
    : Promise.resolve().then(() => turns(count - 1));

/** Rendered, with main's first answer taken and whatever it led to done. */
const shown = async (isOn = true) => {
  const view = renderHook(() => useKeptSecondOutputs(isOn));
  await act(async () => {
    await turns(12);
  });
  return view;
};

describe('what main keeps, as the window shows it', () => {
  it('shows what is chosen and what plays as main says it, then as it changes', async () => {
    const main = aMain(
      kept({ guids: [B, C], volumes: { [C]: 0.5 }, running: [B] }),
    );
    const { result } = await shown();

    expect(result.current.selectedGuids).toEqual([B, C]);
    expect(result.current.runningGuids).toEqual([B]);
    expect(result.current.volumes).toEqual({ [C]: 0.5 });
    expect(result.current.error).toBe('');

    main.says(kept({ guids: [C], running: [C] }));

    expect(result.current.selectedGuids).toEqual([C]);
    expect(result.current.runningGuids).toEqual([C]);
  });

  it('sends a choice to main and changes nothing by itself', async () => {
    const main = aMain(kept({ guids: [B], running: [B] }));
    const { result } = await shown();

    act(() => result.current.toggle(C));

    expect(main.toggled).toEqual([C]);
    // Still what main said: main decides, and says so when it has.
    expect(result.current.selectedGuids).toEqual([B]);
  });

  it('sends each move of a level, and shows it under the hand at once', async () => {
    const main = aMain(kept({ guids: [B], volumes: { [B]: 1 }, running: [B] }));
    const { result } = await shown();

    act(() => result.current.setVolume(B, 0.3));
    act(() => result.current.setVolume(B, 7));

    expect(main.levels).toEqual([
      [B, 0.3],
      [B, 1],
    ]);
    expect(result.current.volumes[B]).toBe(1);
    // What main says of an older move does not pull the level back.
    act(() => result.current.setVolume(B, 0.2));
    main.says(kept({ guids: [B], volumes: { [B]: 0.3 }, running: [B] }));
    expect(result.current.volumes[B]).toBe(0.2);
  });

  it('says so when a chosen output could not be played, until main says otherwise', async () => {
    const main = aMain(kept({ guids: [B], failed: [B] }));
    const { result } = await shown();

    expect(result.current.error).toBe('extraOutput.unmatched');

    main.says(kept({ guids: [B], running: [B] }));
    expect(result.current.error).toBe('');
  });

  it('shows how far behind each plays, from what main last knew and from each report', async () => {
    const main = aMain(
      kept({
        guids: [B, C],
        running: [B, C],
        delays: { [B]: { milliseconds: 36, kind: 'engine' } },
      }),
    );
    const { result } = await shown();

    // Known already, with no report since this page was built.
    expect(result.current.delays).toEqual({ [B]: 36 });
    expect(result.current.delayKinds).toEqual({ [B]: 'engine' });

    main.delays(C, 41.6);
    main.delays(B, 49, 'engine');

    expect(result.current.delays).toEqual({ [B]: 49, [C]: 42 });
    // An output that stopped has no delay to show.
    main.says(kept({ guids: [B, C], running: [B] }));
    expect(result.current.delays).toEqual({ [B]: 49 });
  });

  it('stops listening when it goes', async () => {
    const main = aMain(kept());
    const { unmount } = await shown();
    expect(main.listening()).toBe(2);

    unmount();

    expect(main.listening()).toBe(0);
  });

  it('asks main nothing where the page keeps them itself', async () => {
    const main = aMain(kept({ guids: [B], running: [B] }));
    const { result } = await shown(false);

    expect(main.bridge.getSecondOutputs).not.toHaveBeenCalled();
    expect(main.listening()).toBe(0);
    expect(result.current.selectedGuids).toEqual([]);
  });

  it('shows nothing chosen, and throws nothing, on a bridge older than this', async () => {
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: { platform: 'win32', ipcRenderer: {} },
    });
    const { result } = await shown();

    act(() => result.current.toggle(B));
    act(() => result.current.setVolume(B, 0.5));

    expect(result.current.selectedGuids).toEqual([]);
    expect(result.current.runningGuids).toEqual([]);
  });
});

describe('the choice the page kept before main did', () => {
  const keepInPage = () => {
    window.localStorage.setItem(TARGETS_KEY, JSON.stringify([B, C]));
    window.localStorage.setItem(VOLUMES_KEY, JSON.stringify({ [B]: 0.4 }));
  };

  it('is handed to a main that never kept one, once, and let go of here', async () => {
    keepInPage();
    const main = aMain(kept({ isKept: false }));
    await shown();

    expect(main.adopted).toEqual([{ guids: [B, C], volumes: { [B]: 0.4 } }]);
    expect(window.localStorage.getItem(TARGETS_KEY)).toBeNull();
    expect(window.localStorage.getItem(VOLUMES_KEY)).toBeNull();
  });

  it('is never handed to a main that keeps one', async () => {
    keepInPage();
    const main = aMain(kept({ isKept: true, guids: [C] }));
    await shown();

    expect(main.adopted).toEqual([]);
    // And is left where it was: nothing here has decided it is of no use.
    expect(window.localStorage.getItem(TARGETS_KEY)).toBe(
      JSON.stringify([B, C]),
    );
  });

  it('is kept here when main does not answer this page', async () => {
    keepInPage();
    const main = aMain(undefined);
    await shown();

    expect(main.adopted).toEqual([]);
    expect(window.localStorage.getItem(TARGETS_KEY)).toBe(
      JSON.stringify([B, C]),
    );
  });
});
