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
  mode: () => 'app' | 'player' = () => 'app',
  state: Partial<FakeWindow['state']> = {},
  isAway: () => boolean = () => false,
) => {
  const main = new FakeWindow();
  main.shown = true;
  main.state = { ...main.state, ...state };
  FakeWindow.made = [];
  const outside = createOutsideOrnaments(() => main as never, {
    mode,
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
    const { main, live } = await open(SAID, () => 'app', { maximized: true });
    expect(FakeWindow.made).toHaveLength(0);
    main.state = { ...main.state, maximized: false };
    main.emit('unmaximize');
    await settle();
    expect(live()).toHaveLength(1);
    expect(live()[0].shown).toBe(true);
  });

  it('is not there for the compact player', async () => {
    await open(SAID, () => 'player');
    expect(FakeWindow.made).toHaveLength(0);
  });

  it('is put away for the length of a switch between the app and the player', async () => {
    let isAway = false;
    const { outside, live } = await open(
      SAID,
      () => 'app',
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

  it('draws nothing that is not a pack’s own picture', async () => {
    const { live } = await open({
      ornaments: [LIGHTS],
      pictures: { grain: 'https://example.com/x.png") } body { color: red' },
    });
    expect(live()).toHaveLength(0);
  });
});

describe('round the compact player', () => {
  const PIECES = {
    player: {
      crown: { picture: 'grain', light: 'grain', height: 56, past: 22 },
      plinth: { picture: 'grain', height: 44, past: 14 },
    },
    playerPictures: { grain: TILE },
  };
  /** What a strip's page is drawn by now: each sheet put in and not taken out. */
  const drawnBy = (strip: FakeWindow) =>
    strip.webContents.insertCSS.mock.calls.map(([css]) => css);

  it('stands a crown on it and a plinth under it, and no lights', async () => {
    const { live } = await open({ ...SAID, ...PIECES }, () => 'player');
    expect(live().map(({ bounds }) => bounds)).toEqual([
      { x: 36, y: 136, width: 1128, height: 96 },
      { x: 36, y: 768, width: 1128, height: 96 },
    ]);
    live().forEach((strip) => {
      expect(strip.shown).toBe(true);
      expect(drawnBy(strip).join()).not.toContain('round no-repeat');
    });
    expect(drawnBy(live()[0]).join()).toContain('height: 56px');
    expect(drawnBy(live()[1]).join()).toContain('height: 44px');
  });

  it('is not there round the full app', async () => {
    await open(PIECES);
    expect(FakeWindow.made).toHaveLength(0);
  });

  it('is put away while the player is folded to its line, and comes back', async () => {
    const { main, live } = await open(PIECES, () => 'player');
    const { bounds } = main;
    main.bounds = { ...bounds, height: 64 };
    main.emit('resize');
    expect(live().map(({ shown }) => shown)).toEqual([false, false]);
    main.bounds = bounds;
    main.emit('resize');
    expect(live().map(({ shown }) => shown)).toEqual([true, true]);
  });

  it('gives its strip to the lights when the app comes back, drawn by theirs alone', async () => {
    let mode: 'app' | 'player' = 'player';
    const { main, live } = await open({ ...SAID, ...PIECES }, () => mode);
    const [top] = live();
    const pieces = drawnBy(top).find((css) => css.includes('height: 56px'));
    expect(pieces).toBeDefined();
    mode = 'app';
    main.emit('resize');
    await settle();
    expect(drawnBy(top).pop()).toContain('round no-repeat');
    expect(top.webContents.removeInsertedCSS).toHaveBeenCalled();
    expect(top.shown).toBe(true);
  });

  it('lights the crown as bright as the page says, and never past full', async () => {
    const { outside, live } = await open(PIECES, () => 'player');
    const [crown, plinth] = live();
    outside.light(0.4);
    await settle();
    expect(drawnBy(crown).pop()).toContain('--player-light: 0.4');
    outside.light(9);
    await settle();
    expect(drawnBy(crown).pop()).toContain('--player-light: 1;');
    outside.light('1; } body { background: red');
    await settle();
    expect(drawnBy(crown).join()).not.toContain('red');
    expect(drawnBy(plinth).join()).not.toContain('--player-light: 0.4');
  });
});
