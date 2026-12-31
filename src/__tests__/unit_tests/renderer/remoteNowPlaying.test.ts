/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * What the listener draws for a sender, and which sender it draws.
 *
 * The pure halves of the two hooks: what a sender's bar becomes on the wire,
 * which sender gets the one bar, and what counts as somebody pressing play on
 * the sending machine — the one thing the one-player rule acts on across the
 * wire. How each link carries its description is `linkRecords.test.ts`.
 */

import type { IRemoteNowPlaying } from 'common/remoteAudio';
import {
  describeSystemForRemote,
  nowPlayingWireKey,
} from 'common/remoteNowPlaying';
import type { ISystemMediaSnapshot } from 'main/systemMedia';
import { sessionSource } from 'renderer/audio/useSystemMediaSource';
import type { ITransportSource } from 'renderer/audio/transportSource';
import type { TPlaybackOwner } from 'renderer/audio/playbackOwner';
import {
  describeForRemote,
  pickSourceForRemote,
  startedHere,
} from 'renderer/remoteAudio/useRemoteNowPlayingBroadcast';
import {
  nowPlayingSenders,
  pickRemoteNowPlaying,
} from 'renderer/remoteAudio/useRemoteNowPlayingSource';

const playing = (isPlaying: boolean): IRemoteNowPlaying => ({
  title: 'Song',
  isPlaying,
  positionMs: 0,
  durationMs: 0,
  canNext: false,
  canPrevious: false,
  canStep: false,
  canStop: false,
});

const computer = (id: string, nowPlaying?: IRemoteNowPlaying) => ({
  id,
  name: id.toUpperCase(),
  nowPlaying,
});

describe('describeForRemote', () => {
  const source: ITransportSource = {
    owner: 'system',
    title: 'Song',
    subtitle: 'Artist',
    isPlaying: true,
    positionMs: 12_345.6,
    durationMs: Number.NaN,
    toggle: () => undefined,
    nudge: () => undefined,
    next: () => undefined,
  };

  it('says of another program what main says of it while the page is let go', () => {
    const reading: ISystemMediaSnapshot = {
      app: 'Spotify.exe',
      title: 'Song',
      artist: ' Artist ',
      isPlaying: true,
      positionMs: 12_345.6,
      durationMs: 200_000,
      canNext: true,
      canPrevious: false,
      canSeek: true,
      playing: ['Spotify.exe'],
      coverId: '',
    };
    const readings: ISystemMediaSnapshot[] = [
      reading,
      { ...reading, artist: '', isPlaying: false, canSeek: false },
      { ...reading, title: 'x'.repeat(400), artist: 'y'.repeat(400) },
      { ...reading, durationMs: 0, positionMs: -1, canNext: false },
      { ...reading, title: ' ' },
    ];
    readings.forEach((one) => {
      const byThePage = describeForRemote(sessionSource(one, undefined));
      const byMain = describeSystemForRemote(one);
      expect(byMain).toEqual(byThePage);
      expect(nowPlayingWireKey(byMain)).toBe(nowPlayingWireKey(byThePage));
    });
  });

  it('is nothing for an empty bar', () => {
    expect(describeForRemote(undefined)).toBeUndefined();
    expect(describeForRemote({ ...source, title: '  ' })).toBeUndefined();
  });

  it('carries the bar and says which buttons the source answers', () => {
    expect(describeForRemote(source)).toEqual({
      title: 'Song',
      subtitle: 'Artist',
      artist: undefined,
      isPlaying: true,
      // Whole, and a clock that could not be measured is zero, not NaN — the
      // validator on the other end rejects anything else.
      positionMs: 12_345,
      durationMs: 0,
      canNext: true,
      canPrevious: false,
      canStep: true,
      canStop: false,
    });
  });

  it('offers a step for a seekable, measured source too', () => {
    const seekable: ITransportSource = {
      ...source,
      nudge: undefined,
      seek: () => undefined,
      durationMs: 1000,
    };
    expect(describeForRemote(seekable)?.canStep).toBe(true);
    // Seekable but unmeasured is a page we can only ask to play or pause.
    expect(describeForRemote({ ...seekable, durationMs: 0 })?.canStep).toBe(
      false,
    );
  });
});

describe('pickSourceForRemote', () => {
  const paused: ITransportSource = {
    owner: 'system',
    title: 'Song',
    isPlaying: false,
    positionMs: 0,
    durationMs: 0,
    toggle: () => undefined,
  };

  it('keeps describing the machine\x27s player after it is paused', () => {
    // The sender's own bar drops a paused browser tab; the listener's bar
    // must not, or the press that paused it has nothing left to resume.
    expect(pickSourceForRemote({ system: paused }, undefined, undefined)).toBe(
      paused,
    );
  });

  it('never describes back the song another computer is playing here', () => {
    // Both ways, the bar here also shows the linked computer's song. Sent
    // back, it named that computer's own song on its "From" lane.
    const received: ITransportSource = {
      ...paused,
      owner: 'remote',
      title: 'Their song',
      isPlaying: true,
    };
    expect(
      pickSourceForRemote({ remote: received }, undefined, 'remote'),
    ).toBeUndefined();
    expect(
      pickSourceForRemote(
        { remote: received, system: paused },
        undefined,
        'remote',
      ),
    ).toBe(paused);
    const library: ITransportSource = {
      ...paused,
      owner: 'library',
      isPlaying: true,
    };
    expect(
      pickSourceForRemote({ remote: received, library }, 'library', 'remote'),
    ).toBe(library);
  });

  it('still prefers the bar\x27s own answer while there is one', () => {
    const library: ITransportSource = { ...paused, owner: 'library' };
    expect(
      pickSourceForRemote({ library, system: paused }, undefined, 'library'),
    ).toBe(library);
    expect(pickSourceForRemote({}, undefined, undefined)).toBeUndefined();
  });
});

describe('pickRemoteNowPlaying', () => {
  it('is the sender that is playing, then whoever described itself', () => {
    const idle = computer('a', playing(false));
    const loud = computer('b', playing(true));
    expect(pickRemoteNowPlaying([idle, loud])).toBe(loud);
    expect(pickRemoteNowPlaying([idle, computer('c')])).toBe(idle);
    expect(pickRemoteNowPlaying([computer('c')])).toBeUndefined();
  });

  it('prefers the sender that started last while it still plays', () => {
    // Two senders playing with the one-player switch off: the bar shows the
    // one whose user pressed play most recently, not the first to connect.
    const first = computer('a', playing(true));
    const latest = computer('b', playing(true));
    expect(pickRemoteNowPlaying([first, latest], 'b')).toBe(latest);
    // A preference for a sender that has since paused is no preference.
    expect(
      pickRemoteNowPlaying([first, computer('b', playing(false))], 'b'),
    ).toBe(first);
  });
});

describe('nowPlayingSenders', () => {
  it('is who turned up playing, for deciding who to pause and nothing else', () => {
    expect(nowPlayingSenders(new Set(['a']), ['a', 'b'])).toEqual(['b']);
    expect(nowPlayingSenders(new Set(['a', 'b']), ['a', 'b'])).toEqual([]);
    expect(nowPlayingSenders(new Set(), [])).toEqual([]);
  });
});

describe('startedHere', () => {
  const source = (
    owner: TPlaybackOwner,
    isPlaying: boolean,
  ): ITransportSource => ({
    owner,
    title: 'Song',
    isPlaying,
    positionMs: 0,
    durationMs: 0,
    toggle: () => undefined,
  });
  const seen = (entries: [TPlaybackOwner, boolean][]) =>
    new Map<TPlaybackOwner, boolean>(entries);

  it('is this player going from paused to playing', () => {
    expect(
      startedHere(seen([['library', false]]), source('library', true)),
    ).toBe(true);
  });

  it('is not a player that was already playing', () => {
    // The loop: the listener pauses the library here, the bar falls through
    // to the browser tab that was already going on this machine, and the
    // description flips to playing with nobody at the keyboard. Called a
    // press, it stopped the listener's own music and paused this one again.
    expect(startedHere(seen([['system', true]]), source('system', true))).toBe(
      false,
    );
  });

  it('is a player that turns up playing, seen before or not', () => {
    // One player at a time keeps every case: a program launched straight
    // into playing publishes its session already playing, and somebody
    // plainly pressed play on it. Only a player this machine already knew
    // was playing is excluded, which is what keeps the loop shut.
    expect(startedHere(seen([]), source('library', true))).toBe(true);
    expect(startedHere(seen([['system', true]]), source('library', true))).toBe(
      true,
    );
  });

  it('is nothing at all while nothing plays', () => {
    expect(
      startedHere(seen([['library', false]]), source('library', false)),
    ).toBe(false);
    expect(startedHere(seen([['library', false]]), undefined)).toBe(false);
  });
});
