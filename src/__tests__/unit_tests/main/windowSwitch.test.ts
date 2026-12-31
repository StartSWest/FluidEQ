/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The tray menu's switch between the app and the Compact player. It is the
 * page's to make, so that nobody sees the window change size: main used to
 * resize it in view, and the old layout showed cut to the new window.
 */
import type { BrowserWindow } from 'electron';
import { WINDOW_SWITCH_CHANNEL } from 'common/windowMode';
import type { TWindowMode } from 'common/windowMode';
import { createWindowSwitch } from 'main/windowSwitch';

const setUp = (
  window: Partial<
    Record<'isVisible' | 'isMinimized' | 'isLoading' | 'isCrashed', boolean>
  > = {},
  now: TWindowMode = 'app',
) => {
  const steps: string[] = [];
  const win = {
    isDestroyed: () => false,
    isVisible: () => window.isVisible ?? true,
    isMinimized: () => window.isMinimized ?? false,
    webContents: {
      isDestroyed: () => false,
      isCrashed: () => window.isCrashed ?? false,
      isLoadingMainFrame: () => window.isLoading ?? false,
      send: (channel: string, mode: string) => steps.push(`${channel} ${mode}`),
    },
  } as unknown as BrowserWindow;
  let settle: () => void = () => undefined;
  const switchTo = createWindowSwitch({
    getMainWindow: () => win,
    mode: () => now,
    setMode: async (_win, mode) => steps.push(`setMode ${mode}`),
    hideForSwitch: () => steps.push('hide'),
    nextSwitch: () =>
      new Promise((resolve) => {
        settle = resolve;
      }),
  });
  return {
    steps,
    settle: () => settle(),
    ask: (mode: TWindowMode) => switchTo(mode, () => steps.push('open')),
  };
};

describe("the tray menu's switch", () => {
  it.each([
    ['app', 'player'],
    ['player', 'app'],
  ] as const)('from %s to %s is made by the page', async (from, to) => {
    const { steps, settle, ask } = setUp({}, from);
    let isDone = false;
    const asked = ask(to).then(() => {
      isDone = true;
      return isDone;
    });
    expect(steps).toEqual(['open', `${WINDOW_SWITCH_CHANNEL} ${to}`]);
    await Promise.resolve();
    expect(isDone).toBe(false);
    settle();
    await expect(asked).resolves.toBe(true);
  });

  it.each([{ isVisible: false }, { isMinimized: true }])(
    'opens a window out of sight only once it is off the screen (%o)',
    (window) => {
      const { steps, ask } = setUp(window);
      ask('player').catch(() => undefined);
      expect(steps).toEqual([
        'hide',
        'open',
        `${WINDOW_SWITCH_CHANNEL} player`,
      ]);
    },
  );

  it.each([{ isLoading: true }, { isCrashed: true }])(
    'is made by main with no page to make it (%o)',
    async (window) => {
      const { steps, ask } = setUp(window);
      await ask('player');
      expect(steps).toEqual(['open', 'setMode player']);
    },
  );

  it('only opens a window that is that already', async () => {
    const { steps, ask } = setUp({ isVisible: false });
    await ask('app');
    expect(steps).toEqual(['open']);
  });
});
