/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which id a renamed song has now: the player and the media it plays from
 * know the song playing by the id it was loaded under.
 */
import {
  currentTrackIdOf,
  noteTrackRename,
  type TTrackRenames,
} from '../../../common/library/trackRenames';

describe('songs renamed this session', () => {
  it('follow a song through every rename', () => {
    const renames: TTrackRenames = new Map();
    noteTrackRename(renames, { from: 'a', to: 'b' });
    noteTrackRename(renames, { from: 'b', to: 'c' });

    expect(currentTrackIdOf(renames, 'a')).toBe('c');
    expect(currentTrackIdOf(renames, 'b')).toBe('c');
    expect(currentTrackIdOf(renames, 'c')).toBe('c');
  });

  it('control: a song never renamed is itself', () => {
    const renames: TTrackRenames = new Map();
    noteTrackRename(renames, { from: 'a', to: 'b' });

    expect(currentTrackIdOf(renames, 'x')).toBe('x');
  });

  it('come home when Undo names a file back, never round in a loop', () => {
    const renames: TTrackRenames = new Map();
    noteTrackRename(renames, { from: 'a', to: 'b' });
    noteTrackRename(renames, { from: 'z', to: 'y' });
    noteTrackRename(renames, { from: 'b', to: 'a' });

    expect(currentTrackIdOf(renames, 'a')).toBe('a');
    expect(currentTrackIdOf(renames, 'b')).toBe('a');
    expect(currentTrackIdOf(renames, 'z')).toBe('y');
  });

  it('take no note of a change of case alone, which keeps the id', () => {
    const renames: TTrackRenames = new Map();
    noteTrackRename(renames, { from: 'a', to: 'a' });

    expect(renames.size).toBe(0);
  });
});
