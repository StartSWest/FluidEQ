/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which player keeps its page, its stage or its host, and which gives its
 * memory back, as the listener goes from one to another: in the window and
 * behind the amp, on the real stores of who plays.
 */
import { act, renderHook } from '@testing-library/react';
import {
  claimPlayback,
  releasePlayback,
  resetPlaybackOwner,
  type TPlaybackOwner,
} from '../../../renderer/audio/playbackOwner';
import {
  resetTransportSource,
  setTransportSource,
} from '../../../renderer/audio/transportSource';
import usePlayerMounts from '../../../renderer/shell/usePlayerMounts';
import {
  holdWindow,
  resetWindowHolds,
} from '../../../renderer/shell/useWindowHold';
import type { TWorkspaceTab } from '../../../renderer/workspaceTabs';

const OWN: TPlaybackOwner[] = ['library', 'karaoke', 'media'];

const says = (owner: TPlaybackOwner, isPlaying: boolean) =>
  act(() => {
    if (OWN.includes(owner)) {
      if (isPlaying) {
        claimPlayback(owner);
      } else {
        releasePlayback(owner);
      }
    }
    setTransportSource({
      owner,
      title: owner,
      isPlaying,
      positionMs: 0,
      durationMs: 1_000,
      toggle: () => undefined,
    });
  });
const plays = (owner: TPlaybackOwner) => says(owner, true);
const stops = (owner: TPlaybackOwner) => says(owner, false);

const mountsOn = (tab: TWorkspaceTab, isAmp = false) => {
  const view = renderHook(
    (at: { tab: TWorkspaceTab; isAmp: boolean }) =>
      usePlayerMounts({
        activeWorkspaceTab: at.tab,
        isGraphBackdropMode: false,
        isAmp: at.isAmp,
        selectTopWorkspaceTab: () => undefined,
      }),
    { initialProps: { tab, isAmp } },
  );
  return {
    goesTo: (next: TWorkspaceTab, amp = false) =>
      view.rerender({ tab: next, isAmp: amp }),
    kept: () => {
      const now = view.result.current;
      return [
        now.hasOpenedLibrary && now.keepLibraryMounted && 'library',
        now.hasOpenedKaraoke && now.keepKaraokeMounted && 'karaoke',
        now.hasOpenedVideo && now.keepVideoMounted && 'media',
      ].filter(Boolean);
    },
  };
};

beforeEach(() => {
  window.localStorage.clear();
  resetPlaybackOwner();
  resetTransportSource();
  resetWindowHolds();
});

it.each([
  ['video', 'media'],
  ['karaoke', 'karaoke'],
] as const)(
  'behind the amp, %s gives its memory back once something else plays',
  (tab, owner) => {
    const { kept, goesTo } = mountsOn(tab);
    plays(owner);
    goesTo(tab, true);
    // Playing, and then stopped and the last thing that was: still there.
    expect(kept()).toContain(owner);
    stops(owner);
    expect(kept()).toContain(owner);
    plays('library');
    expect(kept()).toEqual(['library']);
    // Its tab in front again brings it back.
    goesTo(tab);
    expect(kept()).toContain(owner);
  },
);

it.each(['library', 'karaoke', 'system', 'remote'] as const)(
  'off its tab, Online Media goes at once when %s is put on after it',
  (owner) => {
    const { kept, goesTo } = mountsOn('video');
    plays('media');
    goesTo('eq' as TWorkspaceTab);
    stops('media');
    expect(kept()).toContain('media');
    plays(owner);
    expect(kept()).not.toContain('media');
  },
);

it('keeps Online Media through a site’s silence between two videos, with something already playing beside it', () => {
  const { kept, goesTo } = mountsOn('video');
  plays('system');
  plays('media');
  goesTo('eq' as TWorkspaceTab);
  // An advert, or the blocker jumping one: nobody has put anything else on.
  stops('media');
  plays('system');
  expect(kept()).toContain('media');
  stops('system');
  plays('system');
  // Control: put on after it, the page is waited for by nobody.
  expect(kept()).not.toContain('media');
});

it('keeps the Karaoke for as long as its Maker’s models work, whatever plays', () => {
  const { kept, goesTo } = mountsOn('karaoke');
  goesTo('karaoke', true);
  let done: () => void = () => undefined;
  act(() => {
    done = holdWindow('maker');
  });
  plays('library');
  expect(kept()).toContain('karaoke');
  act(() => done());
  expect(kept()).not.toContain('karaoke');
});
