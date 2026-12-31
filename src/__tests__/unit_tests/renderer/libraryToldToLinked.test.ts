/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a linked computer is told of the Library, whichever half of FluidEQ
 * tells it: main, carrying the queue on with the window's page let go, says
 * of a song what the page says of it; and a page that takes that song over is
 * nobody pressing play.
 */
import { renderHook } from '@testing-library/react';
import type { ILibraryTrack } from 'common/library/types';
import { describeLibraryForRemote } from 'common/remoteNowPlaying';
import {
  type ITransportSource,
  useTransportSources,
} from 'renderer/audio/transportSource';
import usePublishedTransport from 'renderer/library/player/usePublishedTransport';
import {
  describeForRemote,
  seenAsPageStarts,
  startedHere,
} from 'renderer/remoteAudio/useRemoteNowPlayingBroadcast';
import { libraryTrack } from '../../utils/libraryStoreBridge';

let mockTakenOver: { deck: { isPlaying: boolean } } | undefined;
jest.mock('renderer/dsp/takeOver', () => ({
  ...jest.requireActual('renderer/dsp/takeOver'),
  readTakeOverBegun: () => mockTakenOver,
}));

const nothing = () => undefined;
const noSurprise = async () => null;

/** What the page says of a song it plays, by its own player and its own bar. */
const byThePage = (
  track: ILibraryTrack,
  positionMs: number,
  durationMs: number,
) => {
  const player = renderHook(() =>
    usePublishedTransport({
      track,
      isPlaying: true,
      retainWhenHidden: false,
      publishedPositionMs: positionMs,
      publishedDurationMs: durationMs,
      toggle: nothing,
      skip: nothing,
      isUnplayable: false,
      seek: nothing,
      surprise: noSurprise,
    }),
  );
  const bar = renderHook(() => useTransportSources().library);
  const described = describeForRemote(bar.result.current);
  bar.unmount();
  player.unmount();
  return described;
};

describe('a Library song, as a linked computer is told of it', () => {
  const song = libraryTrack({
    title: 'First',
    path: 'C:\\Music\\First.mp3',
    artist: 'Somebody',
    album: 'An album',
    albumArtist: 'Various',
  });

  it.each<[string, ILibraryTrack, number, number]>([
    ['whole', song, 61_250.7, 240_000],
    ['with no artist', { ...song, artist: undefined }, 0, 240_000],
    ['with no album', { ...song, album: undefined }, 0, 240_000],
    ['still being read', { ...song, isPending: true }, 0, 240_000],
    ['of no known length', song, 5_000, 0],
    [
      'with names longer than the wire takes',
      { ...song, title: 'x'.repeat(400), artist: 'y'.repeat(400) },
      5_000,
      240_000,
    ],
    ['with no name', { ...song, title: ' ' }, 5_000, 240_000],
  ])(
    'is the same from main as from the page: %s',
    (_name, track, position, duration) => {
      expect(describeLibraryForRemote(track, position, duration)).toEqual(
        byThePage(track, position, duration),
      );
    },
  );

  it('is somebody’s song', () => {
    // The control of the comparison above: neither says nothing.
    expect(byThePage(song, 0, 240_000)).toMatchObject({
      title: 'First',
      subtitle: 'Somebody',
      library: { album: 'An album', albumArtist: 'Various' },
      canNext: true,
    });
  });
});

describe('a page that takes over the song that plays', () => {
  const playing: ITransportSource = {
    owner: 'library',
    title: 'First',
    isPlaying: true,
    positionMs: 0,
    durationMs: 0,
    toggle: nothing,
  };

  it('is nobody pressing play', () => {
    mockTakenOver = { deck: { isPlaying: true } };
    expect(startedHere(seenAsPageStarts(), playing)).toBe(false);
  });

  it('leaves a press a press, on a song it found paused or on none at all', () => {
    mockTakenOver = { deck: { isPlaying: false } };
    expect(startedHere(seenAsPageStarts(), playing)).toBe(true);
    mockTakenOver = undefined;
    expect(startedHere(seenAsPageStarts(), playing)).toBe(true);
  });
});
