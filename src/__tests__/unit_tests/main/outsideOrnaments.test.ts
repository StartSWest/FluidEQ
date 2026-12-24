/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The strips that carry a theme's lights outside the window
 * (`outsideOrnaments.ts`): there only while the window stands free, always
 * where it is, and never in the way of a press or of the focus.
 */

import { EventEmitter } from 'events';
import { createOutsideOrnaments } from 'main/outsideOrnaments';
import { TILE } from '../../utils/lookPackKit';

class FakeWindow extends EventEmitter {
  static made: FakeWindow[] = [];

  shown = false;

  destroyed = false;

  bounds = { x: 100, y: 200, width: 1000, height: 600 };

  state = { maximized: false, minimized: false, full: false };

  webContents = {
    getZoomFactor: () => 1,
    isDestroyed: () => this.destroyed,
    insertCSS: jest.fn<Promise<string>, [string]>(async () => 'key'),
    removeInsertedCSS: jest.fn(async () => undefined),
  };

  setIgnoreMouseEvents = jest.fn();

  show = jest.fn();

  loadFile = jest.fn(async () => undefined);

  constructor(readonly options: Record<string, unknown> = {}) {
    super();
    FakeWindow.made.push(this);
  }

  isDestroyed = () => this.destroyed;

  isVisible = () => this.shown;

  isMaximized = () => this.state.maximized;

  isMinimized = () => this.state.minimized;

  isFullScreen = () => this.state.full;

  getBounds = () => this.bounds;

  setBounds = (next: FakeWindow['bounds']) => {
    this.bounds = next;
  };

  showInactive = () => {
    this.shown = true;
  };

  hide = () => {
    this.shown = false;
  };

  destroy = () => {
    this.destroyed = true;
    this.shown = false;
    this.emit('closed');
  };
}

jest.mock('electron', () => ({
  get BrowserWindow() {
    return FakeWindow;
  },
  session: {
    fromPartition: () => ({
      setPermissionRequestHandler: () => undefined,
      setPermissionCheckHandler: () => undefined,
    }),
  },
}));

const LIGHTS = {
  place: 'outside-top',
  picture: 'grain',
  width: 150,
  height: 43,
  overlap: 4,
  past: 30,
};
const SAID = { ornaments: [LIGHTS], pictures: { grain: TILE } };

/** The page loading, then its sheet going in: each a promise that is ready. */
const settle = () =>
  Array.from({ length: 12 }).reduce<Promise<void>>(
    (before) => before.then(() => undefined),
    Promise.resolve(),
  );

const open = async (
  said: unknown = SAID,
  isApp: () => boolean = () => true,
  state: Partial<FakeWindow['state']> = {},
  isAway: () => boolean = () => false,
) => {
  const main = new FakeWindow();
  main.shown = true;
  main.state = { ...main.state, ...state };
  FakeWindow.made = [];
  const outside = createOutsideOrnaments(() => main as never, {
    isApp,
    isAway,
  });
  outside.wear(said);
  await settle();
  const live = () => FakeWindow.made.filter((window) => !window.destroyed);
  return { main, outside, live };
};

describe('the strips outside the window', () => {
  it('stands one along the window’s top, over it and past both its sides', async () => {
    const { live } = await open();
    expect(live()).toHaveLength(1);
    const [strip] = live();
    expect(strip.shown).toBe(true);
    expect(strip.bounds).toEqual({ x: 36, y: 136, width: 1128, height: 96 });
    expect(strip.webContents.insertCSS).toHaveBeenCalledWith(
      expect.stringContaining(TILE),
    );
  });

  it('takes no press and no focus', async () => {
    const { main, live } = await open();
    const [strip] = live();
    expect(strip.setIgnoreMouseEvents).toHaveBeenCalledWith(true);
    expect(strip.options).toMatchObject({
      focusable: false,
      skipTaskbar: true,
      parent: main,
    });
    expect(strip.show).not.toHaveBeenCalled();
  });

  it('follows the window as it is moved', async () => {
    const { main, live } = await open();
    main.bounds = { x: 300, y: 300, width: 1200, height: 600 };
    main.emit('move');
    expect(live()[0].bounds).toMatchObject({ x: 236, y: 236, width: 1328 });
  });

  it.each([
    ['fills the screen', 'maximize', { maximized: true }],
    ['is full screen', 'enter-full-screen', { full: true }],
    ['is on the taskbar', 'minimize', { minimized: true }],
  ])(
    'is put away while the window %s, and comes back',
    async (_w, event, to) => {
      const { main, live } = await open();
      const free = main.state;
      main.state = { ...free, ...to };
      main.emit(event);
      expect(live()[0].shown).toBe(false);
      main.state = free;
      main.emit('restore');
      expect(live()[0].shown).toBe(true);
    },
  );

  it('is made the first time it can be seen, not for a window that fills the screen', async () => {
    const { main, live } = await open(SAID, () => true, { maximized: true });
    expect(FakeWindow.made).toHaveLength(0);
    main.state = { ...main.state, maximized: false };
    main.emit('unmaximize');
    await settle();
    expect(live()).toHaveLength(1);
    expect(live()[0].shown).toBe(true);
  });

  it('is not there for the compact player', async () => {
    await open(SAID, () => false);
    expect(FakeWindow.made).toHaveLength(0);
  });

  it('is put away for the length of a switch between the app and the player', async () => {
    let isAway = false;
    const { outside, live } = await open(
      SAID,
      () => true,
      {},
      () => isAway,
    );
    isAway = true;
    outside.place();
    expect(live()[0].shown).toBe(false);
    isAway = false;
    outside.place();
    expect(live()[0].shown).toBe(true);
  });

  it('is gone when the theme is taken off', async () => {
    const { outside, live } = await open();
    expect(live()).toHaveLength(1);
    outside.wear({ ornaments: [], pictures: {} });
    expect(live()).toHaveLength(0);
  });

  it('is drawn by the last theme alone when two are put on at once', async () => {
    const { outside, live } = await open();
    const [strip] = live();
    const { insertCSS, removeInsertedCSS } = strip.webContents;
    let sheets = 0;
    insertCSS.mockImplementation(async () => {
      sheets += 1;
      return `sheet ${sheets}`;
    });
    const taller = (height: number) =>
      outside.wear({ ...SAID, ornaments: [{ ...LIGHTS, height }] });
    taller(30);
    taller(31);
    taller(32);
    await settle();
    // The one in the middle never went in, so nothing of it can stay behind.
    const drawn = insertCSS.mock.calls.map(([css]) => css).slice(1);
    expect(drawn.map((css) => /height: (\d+)px/.exec(css)?.[1])).toEqual([
      '30',
      '32',
    ]);
    expect(removeInsertedCSS.mock.calls).toEqual([['key'], ['sheet 1']]);
  });

  it('draws nothing that is not a pack’s own picture', async () => {
    const { live } = await open({
      ornaments: [LIGHTS],
      pictures: { grain: 'https://example.com/x.png") } body { color: red' },
    });
    expect(live()).toHaveLength(0);
  });
});
