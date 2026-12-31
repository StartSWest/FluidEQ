/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A Library song left playing for a page that comes back on another tab: its
 * player is brought up there too, or the song would play with nobody to take
 * it and the page would never say its first word.
 */
import { act, renderHook } from '@testing-library/react';
import { releasePlayback } from '../../../renderer/audio/playbackOwner';
import {
  beginTakeOver,
  endTakeOver,
  readTakeOver,
  resetTakeOver,
} from '../../../renderer/dsp/takeOver';
import usePlayerMounts from '../../../renderer/shell/usePlayerMounts';
import { setFeaturesOff } from '../../../renderer/utils/features';
import { createSourceAnalysisBridge } from '../../utils/sourceAnalysisBridge';

const PATH = 'C:\\Music\\A song.mp3';
const pauseDspHost = jest.fn(() => Promise.resolve(true));

const mounts = () =>
  renderHook(() =>
    usePlayerMounts({
      activeWorkspaceTab: 'eq' as never,
      isGraphBackdropMode: false,
      isAmp: false,
      selectTopWorkspaceTab: () => undefined,
    }),
  );

const leaveAndBegin = async (isPlaying: boolean) => {
  window.sessionStorage.setItem(
    'fluideq.songLeftPlaying',
    JSON.stringify({
      trackId: 'song',
      path: PATH,
      isRackInEngine: false,
      source: { version: 1, epoch: 5, libraryAudible: true, trackId: 'song' },
      gains: [0, 0],
    }),
  );
  window.electron = {
    ipcRenderer: {
      ...createSourceAnalysisBridge(),
      pauseDspHost,
      readPlayingDeck: () =>
        Promise.resolve({
          path: PATH,
          deck: 0,
          positionSeconds: 30,
          isPlaying,
          deviceGeneration: 1,
        }),
    },
  } as unknown as Window['electron'];
  await beginTakeOver();
};

beforeEach(() => {
  pauseDspHost.mockClear();
  resetTakeOver();
  window.sessionStorage.clear();
  releasePlayback('library');
  act(() => setFeaturesOff([]));
});

it.each([true, false])(
  'brings the Library up on another tab until the song is taken (playing: %s)',
  async (isPlaying) => {
    await leaveAndBegin(isPlaying);
    const view = mounts();
    expect(view.result.current).toMatchObject({
      hasOpenedLibrary: true,
      keepLibraryMounted: true,
    });
    act(endTakeOver);
    // From then on by the ordinary rules: kept for as long as it plays.
    expect(view.result.current.keepLibraryMounted).toBe(isPlaying);
  },
);

it('CONTROL: brings none up for a page that starts with nothing left to it', () => {
  expect(mounts().result.current).toMatchObject({
    hasOpenedLibrary: false,
    keepLibraryMounted: false,
  });
});

it('stops the song where the Library is switched off, and waits for nothing', async () => {
  await leaveAndBegin(true);
  act(() => setFeaturesOff(['library']));
  mounts();
  expect(readTakeOver()).toBeUndefined();
  expect(pauseDspHost).toHaveBeenCalledTimes(1);
});
