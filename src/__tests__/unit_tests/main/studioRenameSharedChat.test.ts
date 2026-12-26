/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A project renamed in the Studio takes its chat along: the chat is shared
 * with FluidWallpapers by the project's folder (`studioShare/sharedChats.ts`),
 * so a renamed folder without it would open an empty chat in both apps.
 */

const mockHandlers = new Map<string, (...args: unknown[]) => unknown>();

jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      mockHandlers.set(channel, fn),
    removeHandler: (channel: string) => mockHandlers.delete(channel),
  },
}));

/* eslint-disable import/first -- the electron mock must be installed first */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { registerStudioProjectRenaming } from '../../../main/ipc/studioProjectRenaming';
import type { IProjectList } from '../../../main/memberScenes/studioProjects';
import {
  moveSharedChat,
  sharedChatDir,
} from '../../../main/studioShare/sharedChats';
/* eslint-enable import/first */

const ID = '11111111-1111-4111-8111-111111111111';

let base: string;
let shared: string;
let list: IProjectList;
let dispose: (() => void) | undefined;

const bench = {
  isRenaming: () => false,
  setRenaming: () => undefined,
  watching: () => undefined,
  stop: () => undefined,
  start: () => undefined,
  refreshNames: async () => undefined,
};

const rename = (name: string) =>
  mockHandlers.get('studio-rename-project')?.({}, ID, name);

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-rename-chat-'));
  shared = path.join(base, 'home', '.ivancosoftware', 'studio-chat');
  const folder = path.join(base, 'Studio', 'Aurora');
  fs.mkdirSync(folder, { recursive: true });
  list = { projects: [{ id: ID, folder, openedAt: 1 }], active: ID };
  const chat = sharedChatDir(shared, folder);
  fs.mkdirSync(chat, { recursive: true });
  fs.writeFileSync(
    path.join(chat, 'chat.json'),
    JSON.stringify({ entries: [{ kind: 'me', id: 'me-1', text: 'Aurora' }] }),
  );
});

afterEach(() => {
  dispose?.();
  dispose = undefined;
  fs.rmSync(base, { recursive: true, force: true });
});

describe('a renamed project', () => {
  it('takes its shared chat to its new folder', async () => {
    const was = list.projects[0].folder;
    dispose = registerStudioProjectRenaming({
      list: () => list,
      adopt: (next) => {
        list = next;
      },
      bench,
      onFolderMoved: (from, to) => {
        moveSharedChat(shared, from, to, 'fluideq');
      },
    });

    expect(await rename('Aurora Borealis')).toBe('renamed');

    const now = list.projects[0].folder;
    expect(path.basename(now)).toBe('Aurora Borealis');
    expect(
      fs.existsSync(path.join(sharedChatDir(shared, was), 'chat.json')),
    ).toBe(false);
    expect(
      JSON.parse(
        fs.readFileSync(
          path.join(sharedChatDir(shared, now), 'chat.json'),
          'utf8',
        ),
      ).entries,
    ).toEqual([{ kind: 'me', id: 'me-1', text: 'Aurora' }]);
  });

  it('waits for its assistant to leave the folder, and never cuts one short', async () => {
    let isWorking = true;
    const left = jest.fn(async () => !isWorking);
    dispose = registerStudioProjectRenaming({
      list: () => list,
      adopt: (next) => {
        list = next;
      },
      bench,
      leaveFolder: left,
    });
    const was = list.projects[0].folder;
    expect(await rename('Aurora Borealis')).toBe('working');
    expect(fs.existsSync(was)).toBe(true);
    isWorking = false;
    expect(await rename('Aurora Borealis')).toBe('renamed');
    expect(left).toHaveBeenCalledWith(ID);
  });

  it('is renamed all the same when its chat could not follow', async () => {
    const warn = jest.fn();
    dispose = registerStudioProjectRenaming({
      list: () => list,
      adopt: (next) => {
        list = next;
      },
      bench,
      onFolderMoved: () => {
        throw new Error('disk gone');
      },
      logger: { warn },
    });

    expect(await rename('Aurora Borealis')).toBe('renamed');
    expect(path.basename(list.projects[0].folder)).toBe('Aurora Borealis');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('disk gone'));
  });
});
