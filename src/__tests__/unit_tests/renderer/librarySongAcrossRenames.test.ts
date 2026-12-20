/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The song playing stays the song playing when a tag write renames it.
 *
 * The rename gives it a new id. The player read the old id as removed in
 * the moment before it had read the new one, which stops a song; and then
 * loaded the new id as a new song, from the top.
 */
import { renderHook } from '@testing-library/react';
import {
  noteTrackRename,
  type TTrackRenames,
} from '../../../common/library/trackRenames';
import type { ILibraryTrack } from '../../../common/library/types';
import {
  readDspInputAnalysis,
  setDspInputAnalysis,
} from '../../../renderer/dsp/store';
import {
  adoptRenamedSong,
  useSongAcrossRenames,
} from '../../../renderer/library/player/useSongAcrossRenames';

// The measuring shown is also told to main; there is no main here.
jest.mock('../../../renderer/dsp/sourceAnalysis', () => ({
  publishDspSourceAnalysis: () => undefined,
}));

const OLD_PATH = 'D:\\Music\\Evanescence\\01 - Sweet Sacrifice.mp3';
const NEW_PATH = 'D:\\Music\\Evanescence\\01 Sweet Sacrifice.mp3';

const song = (id: string, path: string): ILibraryTrack => ({
  id,
  rootId: 'r1',
  path,
  kind: 'audio',
  isPlayable: true,
  title: 'Sweet Sacrifice',
  artist: 'Evanescence',
  sizeBytes: 11,
  mtimeMs: 1_700_000_000_000,
  addedAt: 1,
});

const OLD = song('old', OLD_PATH);
const NEW = song('new', NEW_PATH);

interface IProps {
  read: ILibraryTrack | undefined;
  trackId: string | undefined;
}

const STARTED: IProps = { read: OLD, trackId: 'old' };

describe('the song on the deck across a rename', () => {
  it('stays the song while its old id reads as gone and its new one is not read yet', () => {
    const renames: TTrackRenames = new Map();
    const { result, rerender } = renderHook(
      ({ read, trackId }: IProps) =>
        useSongAcrossRenames(read, trackId, renames),
      { initialProps: STARTED },
    );
    expect(result.current.track).toBe(OLD);

    noteTrackRename(renames, { from: 'old', to: 'new' });
    rerender({ read: undefined, trackId: 'old' });
    expect(result.current.track).toBe(OLD);

    rerender({ read: NEW, trackId: 'new' });
    expect(result.current.track).toBe(NEW);
    expect(result.current.renamedFromPath).toBe(OLD_PATH);
  });

  it('control: a song removed, not renamed, is gone', () => {
    const renames: TTrackRenames = new Map();
    const { result, rerender } = renderHook(
      ({ read, trackId }: IProps) =>
        useSongAcrossRenames(read, trackId, renames),
      { initialProps: STARTED },
    );

    rerender({ read: undefined, trackId: 'old' });

    expect(result.current.track).toBeUndefined();
  });

  it('says nothing was renamed when the player moves on to another song', () => {
    const renames: TTrackRenames = new Map();
    const { result, rerender } = renderHook(
      ({ read, trackId }: IProps) =>
        useSongAcrossRenames(read, trackId, renames),
      { initialProps: STARTED },
    );
    noteTrackRename(renames, { from: 'old', to: 'new' });
    rerender({ read: NEW, trackId: 'new' });

    const next = song('next', 'D:\\Music\\Evanescence\\02 Call Me When.mp3');
    rerender({ read: next, trackId: 'next' });

    expect(result.current.renamedFromPath).toBeUndefined();
  });
});

describe('the loader meeting the song it holds under a new id', () => {
  const deck = {} as HTMLMediaElement;
  const other = {} as HTMLMediaElement;

  it('loads nothing, and the element answers for the new id', () => {
    const renames: TTrackRenames = new Map();
    noteTrackRename(renames, { from: 'old', to: 'new' });
    const held = new Map([
      [deck, 'old'],
      [other, 'before'],
    ]);
    setDspInputAnalysis({ trackId: 'old', status: 'analyzing', fraction: 0.4 });

    expect(adoptRenamedSong(held, deck, 'new', renames)).toBe(true);

    expect(held.get(deck)).toBe('new');
    expect(held.get(other)).toBe('before');
    // The measuring stopped with the old load: said idle, not left counting.
    expect(readDspInputAnalysis()).toEqual(
      expect.objectContaining({ trackId: 'new', status: 'idle' }),
    );
  });

  it('control: another song is loaded as any song is', () => {
    const renames: TTrackRenames = new Map();
    noteTrackRename(renames, { from: 'old', to: 'new' });
    const held = new Map([[deck, 'old']]);

    expect(adoptRenamedSong(held, deck, 'next', renames)).toBe(false);
    expect(held.get(deck)).toBe('old');
  });

  it('control: a retry of the same id is loaded again', () => {
    const held = new Map([[deck, 'old']]);

    expect(adoptRenamedSong(held, deck, 'old', new Map())).toBe(false);
  });
});
