/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Keeping the Studio's scene: in the looks, and from there on the graph,
 * which plays a look, never a project folder. Every way a press can fail
 * says which, in its own words, and leaves the graph as it was.
 */

import { act, renderHook } from '@testing-library/react';
import type { TAddOutcome } from '../../../main/ipc/memberScenes';
import type { IMemberSceneSummary } from '../../../main/memberScenes/store';
import { addStudioSceneToLooks } from '../../../renderer/studio/studioStore';
import useStudioKeep from '../../../renderer/studio/useStudioKeep';
import { setGraphLook } from '../../../renderer/utils/graphStyle';

jest.mock('../../../renderer/studio/studioStore', () => ({
  addStudioSceneToLooks: jest.fn(),
}));
jest.mock('../../../renderer/utils/graphStyle', () => ({
  setGraphLook: jest.fn(),
}));
const kept = {
  lookId: 'member:me:aurora',
} as IMemberSceneSummary;

const keeping = () => {
  const notify = jest.fn();
  const showGraph = jest.fn();
  const hook = renderHook(() => useStudioKeep('Aurora', notify, showGraph));
  return { notify, showGraph, hook };
};

/** Lets the keep's promise chain finish inside React's act. */
const settle = () =>
  act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });

beforeEach(() => {
  jest.mocked(addStudioSceneToLooks).mockResolvedValue({
    ok: true,
    scene: kept,
    updated: false,
  } satisfies TAddOutcome);
});

afterEach(() => jest.clearAllMocks());

it('keeps the scene in the looks and says so', async () => {
  const { notify, hook } = keeping();
  act(() => hook.result.current.add());
  await settle();
  expect(notify).toHaveBeenCalledWith({
    ok: true,
    key: 'studio.notice.added',
    vars: { name: 'Aurora' },
  });
  expect(setGraphLook).not.toHaveBeenCalled();
});

it('says the look was updated when it was already there', async () => {
  // Added the first time (the control), updated the second, as main reports.
  jest
    .mocked(addStudioSceneToLooks)
    .mockResolvedValueOnce({ ok: true, scene: kept, updated: false })
    .mockResolvedValueOnce({ ok: true, scene: kept, updated: true });
  const { notify, hook } = keeping();
  act(() => hook.result.current.add());
  await settle();
  act(() => hook.result.current.add());
  await settle();
  expect(notify.mock.calls.map(([notice]) => notice.key)).toEqual([
    'studio.notice.added',
    'studio.notice.updated',
  ]);
});

// The gallery's Play on the graph, from the Studio: keep the version on the
// stage, choose it on the graph, show the graph.
it('plays the kept look on the graph and shows the graph', async () => {
  const { notify, showGraph, hook } = keeping();
  act(() => hook.result.current.play());
  // Nothing is chosen before the look is in the looks.
  expect(setGraphLook).not.toHaveBeenCalled();
  expect(showGraph).not.toHaveBeenCalled();
  await settle();
  expect(addStudioSceneToLooks).toHaveBeenCalledTimes(1);
  expect(setGraphLook).toHaveBeenCalledWith('member:me:aurora');
  expect(showGraph).toHaveBeenCalledTimes(1);
  expect(notify).toHaveBeenCalledWith(
    expect.objectContaining({ ok: true, key: 'studio.notice.added' }),
  );
});

it('leaves the graph as it was when the scene could not be kept, and says why', async () => {
  jest
    .mocked(addStudioSceneToLooks)
    .mockResolvedValueOnce({ ok: false, reason: 'signed-out' })
    .mockResolvedValueOnce({ ok: false, reason: 'no-build' })
    .mockResolvedValueOnce({ ok: false, reason: 'inspect-only' })
    .mockResolvedValueOnce({ ok: false, reason: 'refused' })
    .mockRejectedValueOnce(new Error('bridge gone'));
  const { notify, showGraph, hook } = keeping();
  for (let press = 0; press < 5; press += 1) {
    act(() => hook.result.current.play());
    // eslint-disable-next-line no-await-in-loop -- each press settles before the next, as a member's would
    await settle();
  }
  expect(setGraphLook).not.toHaveBeenCalled();
  expect(showGraph).not.toHaveBeenCalled();
  // Each in its own words: a version that does not play is "can be added
  // once it plays"; a refusal, or a main that could not be asked at all, is
  // a save that failed, never a scene that does not play.
  expect(notify.mock.calls.map(([notice]) => notice.key)).toEqual([
    'studio.notice.signedOut',
    'studio.notice.addFailed',
    'studio.inspect.locked',
    'studio.notice.saveFailed',
    'studio.notice.saveFailed',
  ]);
});
