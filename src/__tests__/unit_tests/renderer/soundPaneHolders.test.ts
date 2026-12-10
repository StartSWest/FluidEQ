/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The sound panel held folded by two things that stand where it would: the
 * Studio's bench and Tune with AI's pane on the DSP page. Each holds by its
 * own name, so one letting go does not unfold the panel under the other.
 */
import {
  holdSoundPaneForSoundChat,
  holdSoundPaneForStudio,
  releaseSoundPaneFromSoundChat,
  releaseSoundPaneFromStudio,
  resetSoundPaneForTesting,
  setSoundPaneFolded,
  useSoundPaneFolded,
} from 'renderer/utils/soundPane';
import { renderHook } from '@testing-library/react';

/**
 * What the window reads: the panel folded, or not. Read and let go, so no
 * reader is left listening when the next hold publishes.
 */
const folded = (): boolean => {
  const { result, unmount } = renderHook(() => useSoundPaneFolded());
  const now = result.current;
  unmount();
  return now;
};

describe('who holds the sound panel folded', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetSoundPaneForTesting();
  });

  it('folds for the sound chat and comes back as the member left it', () => {
    expect(folded()).toBe(false);
    holdSoundPaneForSoundChat();
    expect(folded()).toBe(true);
    releaseSoundPaneFromSoundChat();
    expect(folded()).toBe(false);
  });

  it('stays folded while either still holds it', () => {
    holdSoundPaneForSoundChat();
    holdSoundPaneForStudio();
    // The Studio's bench reports itself gone whenever it leaves the screen.
    releaseSoundPaneFromStudio();
    expect(folded()).toBe(true);
    releaseSoundPaneFromSoundChat();
    expect(folded()).toBe(false);
  });

  it('gives back a panel the member had folded, folded', () => {
    setSoundPaneFolded(true);
    holdSoundPaneForSoundChat();
    releaseSoundPaneFromSoundChat();
    expect(folded()).toBe(true);
    // A release with no hold of its own changes nothing.
    setSoundPaneFolded(false);
    releaseSoundPaneFromStudio();
    expect(folded()).toBe(false);
  });
});
