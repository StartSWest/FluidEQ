/**
 * @jest-environment jsdom
 *
 * Playing the Library from outside its player's tree (Ivan, 2026-12-13:
 * "Keep for this album" pressed on the DSP page while another artist
 * played; his own sound came back and the key to play the album, which
 * read a session only the Library's tree has, never showed).
 */

import { act, render } from '@testing-library/react';
import {
  answerLibraryPlay,
  requestLibraryPlay,
  useCanRequestLibraryPlay,
} from 'renderer/library/player/libraryPlayRequests';

function Shows() {
  return <span>{useCanRequestLibraryPlay() ? 'can' : 'cannot'}</span>;
}

describe('a page asking the Library to play', () => {
  it('reaches the player while it is mounted, from the first song', () => {
    const play = jest.fn();
    const shown = render(<Shows />);
    expect(shown.container.textContent).toBe('cannot');
    let stop = () => undefined as void;
    act(() => {
      stop = answerLibraryPlay(play);
    });
    expect(shown.container.textContent).toBe('can');
    expect(requestLibraryPlay(['a', 'b', 'c'])).toBe(true);
    expect(play).toHaveBeenCalledWith(['a', 'b', 'c'], 'a');
    act(() => stop());
    expect(shown.container.textContent).toBe('cannot');
  });

  // The control: no player, or nothing to play, plays nothing.
  it('says no when nobody can play, or there is nothing to', () => {
    const play = jest.fn();
    expect(requestLibraryPlay(['a'])).toBe(false);
    const stop = answerLibraryPlay(play);
    expect(requestLibraryPlay([])).toBe(false);
    expect(play).not.toHaveBeenCalled();
    stop();
  });

  it('keeps the newer player when an older one goes', () => {
    const older = jest.fn();
    const newer = jest.fn();
    const stopOlder = answerLibraryPlay(older);
    const stopNewer = answerLibraryPlay(newer);
    stopOlder();
    expect(requestLibraryPlay(['x'])).toBe(true);
    expect(newer).toHaveBeenCalledTimes(1);
    expect(older).not.toHaveBeenCalled();
    stopNewer();
  });
});
