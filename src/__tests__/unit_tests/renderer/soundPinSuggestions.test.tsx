/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What is playing is offered first when pinning: its album, its artist and
 * its genre, each as the pin its own list would make.
 */
import { renderHook, waitFor } from '@testing-library/react';
import { albumKey } from 'common/library/grouping';
import { albumPinId } from 'common/soundChat/soundPins';
import type { ISongIdentity } from 'common/songIdentity';
import useSoundPinSuggestions from 'renderer/soundChat/useSoundPinSuggestions';

let playing: ISongIdentity | undefined;
jest.mock('renderer/audio/nowPlayingIdentity', () => ({
  useNowPlayingIdentity: () => ({ identity: playing, isPlaying: true }),
}));

const track = {
  id: 't9',
  kind: 'audio',
  title: 'Laugh away',
  artist: 'YUI',
  album: 'I LOVED YESTERDAY',
  genre: 'J-MUSIC',
};
const queryLibrary = jest.fn(async () => [track]);

beforeEach(() => {
  queryLibrary.mockClear();
  (window as unknown as { electron: unknown }).electron = {
    ipcRenderer: { queryLibrary },
  };
});

describe('what is playing, suggested when pinning', () => {
  it('offers the album, artist and genre of a song from the Library', async () => {
    playing = {
      key: 'library:t9',
      title: 'Laugh away',
      artist: 'YUI',
      source: 'library',
    };
    const { result, unmount } = renderHook(() => useSoundPinSuggestions());
    await waitFor(() => expect(result.current.album).toBeDefined());
    expect(queryLibrary).toHaveBeenCalledWith({ type: 'tracks', ids: ['t9'] });
    expect(result.current.album?.pin).toEqual({
      kind: 'album',
      name: 'I LOVED YESTERDAY — YUI',
      id: albumPinId(albumKey(track)),
    });
    expect(result.current.artist?.pin).toEqual({ kind: 'artist', name: 'YUI' });
    expect(result.current.genre?.pin).toEqual({
      kind: 'genre',
      name: 'J-MUSIC',
    });
    unmount();
  });

  it("offers only the artist of another program's song, and asks the Library nothing", () => {
    playing = {
      key: 'system:x',
      title: 'Peg',
      artist: 'Steely Dan',
      source: 'system',
    };
    const { result, unmount } = renderHook(() => useSoundPinSuggestions());
    expect(result.current).toEqual({
      artist: {
        title: 'Steely Dan',
        pin: { kind: 'artist', name: 'Steely Dan' },
      },
    });
    expect(queryLibrary).not.toHaveBeenCalled();
    unmount();
  });

  it('offers nothing while nothing plays', () => {
    playing = undefined;
    const { result, unmount } = renderHook(() => useSoundPinSuggestions());
    expect(result.current).toEqual({});
    unmount();
  });
});
