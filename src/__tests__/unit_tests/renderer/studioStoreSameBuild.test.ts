/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every announcement of the Studio carries the open project's latest build:
 * a name read, a mark moved, the looks' copy kept as much as a save. Taken
 * each time as a new version, the stage compiled the same scene again and a
 * Publish window still being prepared closed without a word (a tester's 3.0,
 * 2026-12-20: Publish pressed, nothing sent, nothing said). The same build,
 * named by its id, is kept as it is; a build with another id is new.
 */

import { act, renderHook } from '@testing-library/react';
import type { IStudioState } from '../../../main/ipc/memberScenes';
import {
  openStudioSession,
  useStudio,
} from '../../../renderer/studio/studioStore';
import { memberPack } from '../../utils/memberSceneFixtures';

const state = (buildId: string | undefined): IStudioState => ({
  mayAddProject: true,
  projectsRoot: 'D:\\Studio',
  projects: [{ id: 'one', folderName: 'One', path: 'D:\\Studio\\One' }],
  activeId: 'one',
  // A fresh copy every time, as each announcement arrives over the bridge.
  build: { ok: true, pack: memberPack() },
  ...(buildId ? { buildId } : {}),
});

let changed: (next: IStudioState) => void = () => undefined;

beforeEach(() => {
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        openStudio: jest.fn(async () => state('build-1')),
        closeStudio: jest.fn(async () => undefined),
        onStudioChanged: (listener: typeof changed) => {
          changed = listener;
          return () => undefined;
        },
        onStudioSourceChanged: () => () => undefined,
      },
    },
  });
});

it('keeps the build it has when the same one is announced again', async () => {
  const { result } = renderHook(() => useStudio());
  let close: () => void = () => undefined;
  await act(async () => {
    close = openStudioSession();
  });
  const first = result.current;
  expect(first.pack).toBeDefined();

  act(() => changed(state('build-1')));
  expect(result.current.pack).toBe(first.pack);
  expect(result.current.serial).toBe(first.serial);

  // The control: a build with another id is a new version on the stage.
  act(() => changed(state('build-2')));
  expect(result.current.pack).not.toBe(first.pack);
  expect(result.current.serial).toBe(first.serial + 1);

  // And one from a main that names no build is taken as new, as before.
  const named = result.current;
  act(() => changed(state(undefined)));
  expect(result.current.serial).toBe(named.serial + 1);
  close();
});
