/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import watchWindowCovered, {
  coverPage,
  type IPageCover,
} from '../../../renderer/shell/windowCovered';

describe('a window the desktop has covered', () => {
  let cover: IPageCover | undefined;
  let changes = 0;
  const count = () => {
    changes += 1;
  };

  beforeEach(() => {
    changes = 0;
    document.addEventListener('visibilitychange', count);
  });

  afterEach(() => {
    cover?.stop();
    cover = undefined;
    document.removeEventListener('visibilitychange', count);
    jest.restoreAllMocks();
  });

  it('answers as a hidden page for as long, and says so once each way', () => {
    cover = coverPage();
    expect(document.hidden).toBe(false);
    expect(document.visibilityState).toBe('visible');

    cover.set(true);
    expect(document.hidden).toBe(true);
    expect(document.visibilityState).toBe('hidden');
    expect(document.documentElement.hasAttribute('data-window-covered')).toBe(
      true,
    );
    expect(changes).toBe(1);

    // The same word again is no change.
    cover.set(true);
    expect(changes).toBe(1);

    cover.set(false);
    expect(document.hidden).toBe(false);
    expect(document.visibilityState).toBe('visible');
    expect(document.documentElement.hasAttribute('data-window-covered')).toBe(
      false,
    );
    expect(changes).toBe(2);
  });

  it('stays hidden when the browser says so itself, and tells nothing twice', () => {
    const own = jest
      .spyOn(Document.prototype, 'hidden', 'get')
      .mockReturnValue(true);
    jest
      .spyOn(Document.prototype, 'visibilityState', 'get')
      .mockReturnValue('hidden');
    cover = coverPage();
    expect(document.hidden).toBe(true);
    // Hidden already: covering it and uncovering it change no answer.
    cover.set(true);
    cover.set(false);
    expect(document.hidden).toBe(true);
    expect(document.visibilityState).toBe('hidden');
    expect(changes).toBe(0);
    own.mockRestore();
  });

  it('is uncovered by a hand in the window, whatever the desktop said', () => {
    cover = coverPage();
    cover.set(true);
    window.dispatchEvent(new Event('pointermove'));
    expect(cover.isCovered()).toBe(false);
    expect(document.hidden).toBe(false);
    expect(changes).toBe(2);

    cover.set(true);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(document.hidden).toBe(false);
  });

  it("leaves the page with the browser's own answers when it stops", () => {
    cover = coverPage();
    cover.set(true);
    cover.stop();
    cover = undefined;
    expect(Object.getOwnPropertyDescriptor(document, 'hidden')).toBeUndefined();
    expect(document.hidden).toBe(false);
    expect(document.documentElement.hasAttribute('data-window-covered')).toBe(
      false,
    );
    // And a hand in the window is nobody's business any more.
    const before = changes;
    window.dispatchEvent(new Event('pointermove'));
    expect(changes).toBe(before);
  });
});

describe('following the desktop', () => {
  const { electron } = window;

  afterEach(() => {
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: electron,
    });
  });

  const withBridge = (platform: string, watch: unknown) =>
    Object.defineProperty(window, 'electron', {
      configurable: true,
      value: { platform, ipcRenderer: { watchWindowCovered: watch } },
    });

  it('asks on Linux and follows what it is told', () => {
    let said: ((isCovered: boolean) => void) | undefined;
    const unwatch = jest.fn();
    withBridge('linux', (listener: (isCovered: boolean) => void) => {
      said = listener;
      return unwatch;
    });
    const stop = watchWindowCovered();
    said?.(true);
    expect(document.hidden).toBe(true);
    said?.(false);
    expect(document.hidden).toBe(false);
    said?.(true);
    stop();
    expect(unwatch).toHaveBeenCalledTimes(1);
    expect(document.hidden).toBe(false);
  });

  it('asks nobody on Windows, where the browser is told by the system', () => {
    const watch = jest.fn();
    withBridge('win32', watch);
    watchWindowCovered()();
    expect(watch).not.toHaveBeenCalled();
    expect(Object.getOwnPropertyDescriptor(document, 'hidden')).toBeUndefined();
  });
});
