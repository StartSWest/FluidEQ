/** @jest-environment node */
/* FluidEQ — GPL-3.0-or-later */

import isAppSeen from '../../../../native/linux/wallpaper/gnome-extension/seen';
import {
  coveredFromLine,
  createLineReader,
  desktopHelperGone,
  desktopHelperSaid,
  watchLinuxWindowCovered,
  WINDOW_COVERED_CHANGED,
} from '../../../main/linux/linuxWindowCovered';

const FLUIDEQ = 100;
const BROWSER = 200;
const SCREEN = { x: 0, y: 32, width: 1536, height: 928 };
const windowOf = (pid: number, rect = SCREEN, isShown = true) => ({
  pid,
  rect,
  isShown,
});
const seen = (
  windows: ReturnType<typeof windowOf>[],
  state: { isLocked?: boolean; isArranging?: boolean } = {},
) =>
  isAppSeen({
    pid: FLUIDEQ,
    windows,
    isLocked: state.isLocked ?? false,
    isArranging: state.isArranging ?? false,
  });

describe('whether anybody can see FluidEQ, as the desktop works it out', () => {
  it('is seen alone, and on top of what it covers', () => {
    expect(seen([windowOf(FLUIDEQ)])).toBe(true);
    expect(seen([windowOf(BROWSER), windowOf(FLUIDEQ)])).toBe(true);
  });

  it('is not under a window that holds the whole of it', () => {
    expect(seen([windowOf(FLUIDEQ), windowOf(BROWSER)])).toBe(false);
    const small = { x: 200, y: 100, width: 800, height: 600 };
    expect(seen([windowOf(FLUIDEQ, small), windowOf(BROWSER)])).toBe(false);
  });

  it('is while a part of it shows past the window over it', () => {
    const half = { x: 0, y: 32, width: 768, height: 928 };
    expect(seen([windowOf(FLUIDEQ), windowOf(BROWSER, half)])).toBe(true);
    // Two windows that hide it between them leave it drawing: it errs to seen.
    const other = { x: 768, y: 32, width: 768, height: 928 };
    expect(
      seen([windowOf(FLUIDEQ), windowOf(BROWSER, half), windowOf(300, other)]),
    ).toBe(true);
  });

  it('is not covered by a window that is minimized or on another workspace', () => {
    expect(seen([windowOf(FLUIDEQ), windowOf(BROWSER, SCREEN, false)])).toBe(
      true,
    );
  });

  it('is not seen minimized or on another workspace itself', () => {
    expect(seen([windowOf(FLUIDEQ, SCREEN, false)])).toBe(false);
  });

  it('is seen if any window of its own is', () => {
    const player = { x: 1000, y: 100, width: 480, height: 800 };
    expect(
      seen([
        windowOf(FLUIDEQ),
        windowOf(BROWSER, SCREEN),
        windowOf(FLUIDEQ, player),
      ]),
    ).toBe(true);
    // And a window of its own over it covers nothing.
    expect(seen([windowOf(FLUIDEQ), windowOf(FLUIDEQ)])).toBe(true);
  });

  it('is never seen behind the lock', () => {
    expect(seen([windowOf(FLUIDEQ)], { isLocked: true })).toBe(false);
    expect(
      seen([windowOf(FLUIDEQ)], { isLocked: true, isArranging: true }),
    ).toBe(false);
  });

  it('is seen in the overview and while a window is moved by hand, whatever lies over it', () => {
    const windows = [windowOf(FLUIDEQ), windowOf(BROWSER)];
    expect(seen(windows)).toBe(false);
    expect(seen(windows, { isArranging: true })).toBe(true);
    // Only what is shown: the overview shows no minimized window.
    expect(
      seen([windowOf(FLUIDEQ, SCREEN, false)], { isArranging: true }),
    ).toBe(false);
  });

  it('is not seen when it has no window at all', () => {
    expect(seen([windowOf(BROWSER)])).toBe(false);
  });
});

describe("the helper's lines, as main reads them", () => {
  it('reads the two words and nothing else', () => {
    expect(coveredFromLine('unseen')).toBe(true);
    expect(coveredFromLine('seen')).toBe(false);
    expect(coveredFromLine(' seen \r')).toBe(false);
    expect(coveredFromLine('')).toBeUndefined();
    expect(coveredFromLine('ready')).toBeUndefined();
    expect(coveredFromLine('unseenx')).toBeUndefined();
  });

  it('puts lines together out of chunks that end anywhere', () => {
    const lines: string[] = [];
    const read = createLineReader((line) => lines.push(line));
    read('uns');
    expect(lines).toEqual([]);
    read('een\nse');
    expect(lines).toEqual(['unseen']);
    read('en\nunseen\n');
    expect(lines).toEqual(['unseen', 'seen', 'unseen']);
  });
});

describe('a page that asked to be told', () => {
  type TPage = Parameters<typeof watchLinuxWindowCovered>[0];
  const pageOf = () => {
    const told: boolean[] = [];
    let gone: (() => void) | undefined;
    const state = { isDestroyed: false };
    const page = {
      isDestroyed: () => state.isDestroyed,
      send: (channel: string, isCovered: boolean) => {
        expect(channel).toBe(WINDOW_COVERED_CHANGED);
        told.push(isCovered);
      },
      once: (_event: string, listener: () => void) => {
        gone = listener;
      },
    } as unknown as TPage;
    return {
      page,
      told,
      destroy: () => {
        state.isDestroyed = true;
        gone?.();
      },
    };
  };

  afterEach(() => desktopHelperGone());

  it('is answered with what stands, then told each change once', () => {
    const first = pageOf();
    expect(watchLinuxWindowCovered(first.page)).toBe(false);
    desktopHelperSaid('seen\n');
    expect(first.told).toEqual([]);
    desktopHelperSaid('unseen\n');
    desktopHelperSaid('unseen\n');
    expect(first.told).toEqual([true]);

    // One that asks later starts from what stands now.
    const second = pageOf();
    expect(watchLinuxWindowCovered(second.page)).toBe(true);
    desktopHelperSaid('se');
    desktopHelperSaid('en\n');
    expect(first.told).toEqual([true, false]);
    expect(second.told).toEqual([false]);

    // Asking twice is being told once.
    watchLinuxWindowCovered(first.page);
    desktopHelperSaid('unseen\n');
    expect(first.told).toEqual([true, false, true]);
    first.destroy();
    second.destroy();
  });

  it('is seen again when the helper ends, and a page that is gone is told nothing', () => {
    const kept = pageOf();
    const closed = pageOf();
    watchLinuxWindowCovered(kept.page);
    watchLinuxWindowCovered(closed.page);
    desktopHelperSaid('unseen\n');
    closed.destroy();
    desktopHelperGone();
    expect(kept.told).toEqual([true, false]);
    expect(closed.told).toEqual([true]);
    kept.destroy();
  });
});
