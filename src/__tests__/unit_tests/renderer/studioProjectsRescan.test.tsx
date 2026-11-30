/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The project picker looks for new projects (Ivan, 2026-11-29: "add option
 * to refresh the list or find scan new things"): on every opening, and on
 * its own button, which says what it found. The rows on the list stay while
 * it looks, and the scene on the stage is never put on it again for it.
 */

import '@testing-library/jest-dom';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { IStudioState } from '../../../main/ipc/memberScenes';
import { resetAccountStore } from '../../../renderer/account/accountStore';
import StudioProjects from '../../../renderer/studio/StudioProjects';
import {
  adoptStudioStateForTesting,
  resetStudioStore,
  useStudio,
} from '../../../renderer/studio/studioStore';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

const CITY = '11111111-1111-4111-8111-111111111111';
const SEA = '22222222-2222-4222-8222-222222222222';
const FOUND = '33333333-3333-4333-8333-333333333333';

const city = { id: CITY, folderName: 'city', path: 'D:\\scenes\\city' };
const sea = { id: SEA, folderName: 'sea', path: 'D:\\scenes\\sea' };
const found = { id: FOUND, folderName: 'found', path: 'D:\\scenes\\found' };

const pack = { id: 'city', version: 1 } as never;

const state = (over: Partial<IStudioState> = {}): IStudioState => ({
  mayAddProject: true,
  projectsRoot: 'D:\\scenes',
  activeId: CITY,
  projects: [city, sea],
  build: { ok: true, pack } as never,
  ...over,
});

/** A scan the test answers when it chooses. */
const scans: Array<
  (answer: { state: IStudioState; added: number; changed: boolean }) => void
> = [];

const bridge = {
  rescanStudioProjects: jest.fn(
    () =>
      new Promise((resolve) => {
        scans.push(resolve);
      }),
  ),
  getAccountState: jest.fn(async () => ({ status: 'signed-out' })),
  onAccountState: jest.fn(() => () => {}),
};

/** The picker over the Studio's store, as the Studio renders it. */
let serials: number[] = [];
function Live() {
  const { state: live, serial } = useStudio();
  serials.push(serial);
  return (
    <StudioProjects
      state={live}
      onNewProject={jest.fn()}
      onLinkFolder={jest.fn()}
      onOpenFile={jest.fn()}
    />
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  scans.length = 0;
  serials = [];
  resetStudioStore();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
});

afterEach(() => {
  resetAccountStore();
});

const open = async () => {
  await userEvent.click(
    screen.getByRole('button', { name: 'studio.project.label' }),
  );
  return screen.getByRole('menu');
};

const rows = (menu: HTMLElement) =>
  within(menu)
    .getAllByRole('menuitemradio')
    .map((row) => row.textContent);

const rescanButton = (menu: HTMLElement) =>
  within(menu).getByRole('button', { name: /studio\.project\.rescan/ });

describe('finding new projects', () => {
  it('looks on opening, keeps the rows while it looks, and adds what it found', async () => {
    adoptStudioStateForTesting(state());
    render(<Live />);
    const menu = await open();
    expect(bridge.rescanStudioProjects).toHaveBeenCalledTimes(1);
    const button = rescanButton(menu);
    expect(button).toHaveTextContent('studio.project.rescanning');
    expect(button).toHaveAttribute('aria-busy', 'true');
    // The list as it was, while the scan is out.
    expect(rows(menu)).toHaveLength(2);

    const serialBefore = serials[serials.length - 1];
    await act(async () => {
      scans[0]({
        state: state({ projects: [city, sea, found] }),
        added: 1,
        changed: true,
      });
    });
    expect(rows(menu)).toHaveLength(3);
    expect(rows(menu).join(' ')).toContain('found');
    expect(button).toHaveTextContent('studio.project.rescanOne');
    expect(button).toHaveAttribute('aria-busy', 'false');
    // The scene on the stage is not put on it again by a scan.
    expect(serials[serials.length - 1]).toBe(serialBefore);
  });

  it('looks again on its button, says when nothing was found, and stays open', async () => {
    adoptStudioStateForTesting(state());
    render(<Live />);
    const menu = await open();
    await act(async () => {
      scans[0]({ state: state(), added: 0, changed: false });
    });
    // An opening that found nothing says nothing about it.
    expect(rescanButton(menu)).toHaveTextContent(/^studio\.project\.rescan$/);

    await userEvent.click(rescanButton(menu));
    expect(bridge.rescanStudioProjects).toHaveBeenCalledTimes(2);
    // A second press while it looks starts no second scan.
    await userEvent.click(rescanButton(menu));
    expect(bridge.rescanStudioProjects).toHaveBeenCalledTimes(2);
    await act(async () => {
      scans[1]({ state: state(), added: 0, changed: false });
    });
    expect(rescanButton(menu)).toHaveTextContent('studio.project.rescanNone');
    expect(screen.getByRole('menu')).toBe(menu);
    expect(rows(menu)).toHaveLength(2);
  });

  it('counts several found projects', async () => {
    const more = { ...found, id: '44444444-4444-4444-8444-444444444444' };
    adoptStudioStateForTesting(state());
    render(<Live />);
    const menu = await open();
    await act(async () => {
      scans[0]({
        state: state({ projects: [city, sea, found, more] }),
        added: 2,
        changed: true,
      });
    });
    expect(rescanButton(menu)).toHaveTextContent('studio.project.rescanMany:2');
    expect(rows(menu)).toHaveLength(4);
  });

  it('neither looks nor offers to for an account that may not add projects', async () => {
    adoptStudioStateForTesting(state({ mayAddProject: false }));
    render(<Live />);
    const menu = await open();
    expect(bridge.rescanStudioProjects).not.toHaveBeenCalled();
    expect(
      within(menu).queryByRole('button', { name: /studio\.project\.rescan/ }),
    ).not.toBeInTheDocument();
  });
  it('takes a folder of projects that was open as one off, and opens its first project', async () => {
    const root = {
      id: CITY,
      folderName: 'FluidWallpapers Studio',
      path: 'D:\\FluidWallpapers Studio',
    };
    adoptStudioStateForTesting(state({ projects: [root, sea] }));
    render(<Live />);
    const menu = await open();
    const serialBefore = serials[serials.length - 1] ?? 0;
    await act(async () => {
      scans[0]({
        state: state({ activeId: FOUND, projects: [sea, found] }),
        added: 1,
        changed: true,
      });
    });
    expect(rows(menu).join(' ')).not.toContain('FluidWallpapers Studio');
    expect(
      screen.getByRole('button', { name: 'studio.project.label' }),
    ).toHaveTextContent('found');
    // Another project on the bench: its build is put on the stage.
    expect(serials[serials.length - 1]).toBe(serialBefore + 1);
  });
});
