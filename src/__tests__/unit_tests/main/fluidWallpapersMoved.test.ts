/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Desktop backgrounds moved to FluidWallpapers (Ivan, 2026-12-04). A
 * listener who had one playing here is told once where it went
 * (`movedNotice.ts`), and every press that sends somebody there goes through
 * main, which opens one of two fixed addresses and nothing a page names
 * (`register.ts`).
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { BrowserWindow, IpcMainInvokeEvent, WebContents } from 'electron';
import {
  FLUIDWALLPAPERS_CHANNELS as C,
  FLUIDWALLPAPERS_DOWNLOAD,
  FLUIDWALLPAPERS_GALLERY_LINK,
} from 'common/fluidWallpapers';
import {
  createMovedNotice,
  DESKTOP_BACKGROUNDS_ANSWERED,
  DESKTOP_BACKGROUNDS_FILE,
} from 'main/fluidWallpapers/movedNotice';
import registerFluidWallpapersIpc from 'main/fluidWallpapers/register';
import { memberLookId } from 'common/memberScenes';
import log from 'electron-log';

type THandler = (event: IpcMainInvokeEvent, ...args: unknown[]) => unknown;
const mockHandlers = new Map<string, THandler>();

jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
  app: { isPackaged: true },
  shell: { openExternal: jest.fn() },
}));
jest.mock('electron-log', () => ({
  __esModule: true,
  default: { warn: jest.fn(), error: jest.fn(), info: jest.fn() },
}));

let folder: string;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-moved-'));
  mockHandlers.clear();
});

afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

const logger = () => ({ warn: jest.fn() });

const record = (saved: unknown) =>
  fs.writeFileSync(
    path.join(folder, DESKTOP_BACKGROUNDS_FILE),
    typeof saved === 'string' ? saved : JSON.stringify(saved),
  );

const PLAYING = {
  screens: [{ display: 'DISPLAY1', lookId: 'premium:alpine' }],
};

describe('the one word to a listener whose desktop background moved', () => {
  it('is owed when a monitor was showing a scene', () => {
    record(PLAYING);
    expect(createMovedNotice(folder, logger()).due()).toBe(true);
  });

  it('is not owed to anybody who never set one, or had every monitor stopped', () => {
    expect(createMovedNotice(folder, logger()).due()).toBe(false);
    record({ screens: [] });
    expect(createMovedNotice(folder, logger()).due()).toBe(false);
    record('{ not json');
    expect(createMovedNotice(folder, logger()).due()).toBe(false);
    record({ screens: 'DISPLAY1' });
    expect(createMovedNotice(folder, logger()).due()).toBe(false);
    // The control: the same folder with a monitor playing is owed it.
    record(PLAYING);
    expect(createMovedNotice(folder, logger()).due()).toBe(true);
  });

  it('is said once: answered, the record is put aside, never deleted', () => {
    record(PLAYING);
    const notice = createMovedNotice(folder, logger());
    notice.answered();
    expect(notice.due()).toBe(false);
    // A FluidEQ started afterwards is not owed it either.
    expect(createMovedNotice(folder, logger()).due()).toBe(false);
    // The listener's own record of what played where is kept, renamed.
    expect(fs.existsSync(path.join(folder, DESKTOP_BACKGROUNDS_FILE))).toBe(
      false,
    );
    expect(
      JSON.parse(
        fs.readFileSync(
          path.join(folder, DESKTOP_BACKGROUNDS_ANSWERED),
          'utf8',
        ),
      ),
    ).toEqual(PLAYING);
  });

  it('is not said twice in a session when the record cannot be put aside', () => {
    record(PLAYING);
    const log = logger();
    const notice = createMovedNotice(folder, log);
    // A folder where the rename is refused: the answered name is a folder.
    fs.mkdirSync(path.join(folder, DESKTOP_BACKGROUNDS_ANSWERED));
    fs.writeFileSync(
      path.join(folder, DESKTOP_BACKGROUNDS_ANSWERED, 'kept'),
      'x',
    );
    notice.answered();
    expect(log.warn).toHaveBeenCalledTimes(1);
    expect(notice.due()).toBe(false);
  });
});

const contents = () => ({ mainFrame: {} }) as unknown as WebContents;

const windowWith = (webContents: WebContents) =>
  ({
    isDestroyed: () => false,
    webContents,
  }) as unknown as BrowserWindow;

/** An ask from `sender`'s own page, or from a frame inside it. */
const ask = (
  channel: string,
  sender: WebContents,
  fromInnerFrame = false,
  ...args: unknown[]
) => {
  const handler = mockHandlers.get(channel);
  if (!handler) {
    throw new Error(`${channel} was never registered`);
  }
  return handler(
    {
      sender,
      senderFrame: fromInnerFrame ? {} : sender.mainFrame,
    } as unknown as IpcMainInvokeEvent,
    ...args,
  );
};

const setup = (installed: boolean) => {
  const owner = contents();
  const openExternal = jest.fn<Promise<void>, [string]>(() =>
    Promise.resolve(),
  );
  const isInstalled = jest.fn(() => installed);
  const dispose = registerFluidWallpapersIpc({
    getMainWindow: () => windowWith(owner),
    movedNotice: createMovedNotice(folder, logger()),
    installed: isInstalled,
    openExternal,
  });
  return { owner, openExternal, isInstalled, dispose };
};

describe('sending a listener to FluidWallpapers', () => {
  it('opens the app when it is installed', async () => {
    const { owner, openExternal } = setup(true);
    await ask(C.open, owner);
    expect(openExternal.mock.calls).toEqual([[FLUIDWALLPAPERS_GALLERY_LINK]]);
    // The gallery, never Settings, which is where `//desktop` goes.
    expect(FLUIDWALLPAPERS_GALLERY_LINK).toBe('fluidwallpapers://gallery');
  });

  it('opens its download page when it is not', async () => {
    const { owner, openExternal } = setup(false);
    await ask(C.open, owner);
    expect(openExternal.mock.calls).toEqual([[FLUIDWALLPAPERS_DOWNLOAD]]);
  });

  it('asks again at every press, never trusting what the window last saw', async () => {
    const { owner, isInstalled } = setup(true);
    await ask(C.open, owner);
    await ask(C.open, owner);
    expect(isInstalled).toHaveBeenCalledTimes(2);
  });

  it('falls back to the download page when the app link opens nothing', async () => {
    const { owner, openExternal } = setup(true);
    openExternal.mockRejectedValueOnce(
      new Error('No application is associated'),
    );
    await ask(C.open, owner);
    expect(openExternal.mock.calls).toEqual([
      [FLUIDWALLPAPERS_GALLERY_LINK],
      [FLUIDWALLPAPERS_DOWNLOAD],
    ]);
  });

  it('answers whether it is installed', async () => {
    expect(await ask(C.installed, setup(true).owner)).toBe(true);
    expect(await ask(C.installed, setup(false).owner)).toBe(false);
  });

  it('answers and closes the moved notice', async () => {
    record(PLAYING);
    const { owner } = setup(false);
    expect(await ask(C.movedDue, owner)).toBe(true);
    await ask(C.movedAnswered, owner);
    expect(await ask(C.movedDue, owner)).toBe(false);
  });

  it('answers nobody but the main window’s own page', async () => {
    record(PLAYING);
    const { owner, openExternal } = setup(true);
    const stranger = contents();
    // Async or not, every handler refuses: the answer is a rejection either way.
    const refused = (channel: string, sender: WebContents, inner = false) =>
      expect(
        Promise.resolve().then(() => ask(channel, sender, inner)),
      ).rejects.toThrow('Only the main window may open FluidWallpapers');
    await Promise.all(
      Object.values(C).flatMap((channel) => [
        refused(channel, stranger),
        refused(channel, owner, true),
      ]),
    );
    // Each check on its own: another page that names the window's own frame
    // is still another page.
    const posing = mockHandlers.get(C.open);
    await expect(
      Promise.resolve().then(() =>
        posing?.({
          sender: stranger,
          senderFrame: owner.mainFrame,
        } as unknown as IpcMainInvokeEvent),
      ),
    ).rejects.toThrow('Only the main window may open FluidWallpapers');
    expect(openExternal).not.toHaveBeenCalled();
    // Nothing a stranger asked answered the notice.
    expect(await ask(C.movedDue, owner)).toBe(true);
  });

  const AUTHOR = '0A1B2C3D-4E5F-4061-8728-394A5B6C7D8E';

  it('opens the playing scene’s own page, an official one by its pack', async () => {
    const { owner, openExternal } = setup(true);
    await ask(C.open, owner, false, 'premium:alpine');
    expect(openExternal.mock.calls).toEqual([
      ['fluidwallpapers://wallpaper/alpine'],
    ]);
  });

  it('names a member’s scene by its author in lowercase, then its pack', async () => {
    const { owner, openExternal } = setup(true);
    await ask(C.open, owner, false, memberLookId(AUTHOR, 'neon-rain'));
    expect(openExternal.mock.calls).toEqual([
      [`fluidwallpapers://wallpaper/${AUTHOR.toLowerCase()}/neon-rain`],
    ]);
  });

  it('opens the gallery for anything a page sends that is no scene', async () => {
    const { owner, openExternal } = setup(true);
    const strays = [
      'classic',
      'premium:../../etc',
      'premium:Alpine',
      'member:not-an-author:pack',
      `member:${AUTHOR}`,
      'https://example.com',
      42,
      null,
      { lookId: 'premium:alpine' },
    ];
    // One press at a time, as a listener presses.
    await strays.reduce<Promise<unknown>>(
      (pressed, stray) => pressed.then(() => ask(C.open, owner, false, stray)),
      Promise.resolve(),
    );
    expect(openExternal.mock.calls).toEqual(
      strays.map(() => [FLUIDWALLPAPERS_GALLERY_LINK]),
    );
    // The control: a real scene through the same handler gets its own page.
    openExternal.mockClear();
    await ask(C.open, owner, false, 'premium:alpine');
    expect(openExternal.mock.calls).toEqual([
      ['fluidwallpapers://wallpaper/alpine'],
    ]);
  });

  it('sends a scene’s press to the download page while the app is missing', async () => {
    const { owner, openExternal } = setup(false);
    await ask(C.open, owner, false, 'premium:alpine');
    expect(openExternal.mock.calls).toEqual([[FLUIDWALLPAPERS_DOWNLOAD]]);
  });

  it('falls back to the download page when a scene link opens nothing, and logs no author', async () => {
    const { owner, openExternal } = setup(true);
    openExternal.mockRejectedValueOnce(new Error('No application'));
    await ask(C.open, owner, false, memberLookId(AUTHOR, 'neon-rain'));
    expect(openExternal.mock.calls[1]).toEqual([FLUIDWALLPAPERS_DOWNLOAD]);
    const logged = JSON.stringify(jest.mocked(log.warn).mock.calls);
    expect(logged).toContain('fluidwallpapers://wallpaper/…');
    expect(logged.toLowerCase()).not.toContain(AUTHOR.toLowerCase());
  });

  it('takes every handler away when disposed', () => {
    const { dispose } = setup(true);
    expect(mockHandlers.size).toBe(4);
    dispose();
    expect(mockHandlers.size).toBe(0);
  });
});
