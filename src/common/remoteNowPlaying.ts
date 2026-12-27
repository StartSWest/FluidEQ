/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What this computer tells a linked one about its own player, in the words
 * both ends of FluidEQ use to say it: the window while its page is there
 * (`renderer/remoteAudio/useRemoteNowPlayingBroadcast.ts`), and main while it
 * is let go (`main/remoteAudioStandIn.ts`). One description in one place, or
 * a song would change its name on the other computer's bar each time the
 * window here was put away.
 */

import type { ILibraryTrack } from './library/types';
import { type IRemoteNowPlaying, remoteLibrarySongOf } from './remoteAudio';
import { libraryTrackIdentity } from './songIdentity';

/** The longest title, artist or line that goes over the wire. */
const LONGEST_TEXT = 256;

export const wireText = (text: string): string => text.slice(0, LONGEST_TEXT);

/** A player's clock, made safe for the wire: whole, finite, not negative. */
export const wireMs = (value: number): number =>
  Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;

/** One reading of another program that plays here (`main/systemMedia.ts`). */
export interface ISystemPlayerReading {
  app: string;
  title: string;
  artist: string;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  canNext: boolean;
  canPrevious: boolean;
  canSeek: boolean;
}

/**
 * Another program of this computer, as Windows says it plays: what the window
 * describes for the same reading (`useSystemMediaSource`, `describeForRemote`),
 * held to it by a test.
 */
export const describeSystemForRemote = (
  snapshot: ISystemPlayerReading,
): IRemoteNowPlaying | undefined => {
  if (!snapshot.title.trim()) {
    return undefined;
  }
  const line = snapshot.artist || snapshot.app;
  const artist = snapshot.artist.trim();
  return {
    title: wireText(snapshot.title),
    subtitle: line ? wireText(line) : undefined,
    artist: artist ? wireText(artist) : undefined,
    isPlaying: snapshot.isPlaying,
    positionMs: wireMs(snapshot.positionMs),
    durationMs: wireMs(snapshot.durationMs),
    canNext: snapshot.canNext,
    canPrevious: snapshot.canPrevious,
    canStep: snapshot.canSeek,
    canStop: true,
  };
};

/**
 * A song of this computer's Library that main carries on with, the page let
 * go: what the window describes for the same song (`usePublishedTransport`,
 * `describeForRemote`), held to it by a test.
 */
export const describeLibraryForRemote = (
  song: ILibraryTrack,
  positionMs: number,
  durationMs: number,
): IRemoteNowPlaying | undefined => {
  if (!song.title.trim()) {
    return undefined;
  }
  const artist = libraryTrackIdentity(song)?.artist;
  const library = remoteLibrarySongOf(song);
  return {
    title: wireText(song.title),
    subtitle: wireText(song.artist ?? '') || undefined,
    artist: artist && wireText(artist),
    ...(library ? { library } : {}),
    isPlaying: true,
    positionMs: wireMs(positionMs),
    durationMs: wireMs(durationMs),
    canNext: true,
    canPrevious: true,
    canStep: durationMs > 0,
    canStop: false,
  };
};

/**
 * Everything a message would say, so two that say the same are one: the
 * whole second of the position, never every tick of it.
 */
export const nowPlayingWireKey = (
  playing: IRemoteNowPlaying | undefined,
  sound?: { key: string; kind: string },
): string =>
  playing
    ? JSON.stringify([
        sound?.key,
        sound?.kind,
        playing.title,
        playing.subtitle,
        playing.artist,
        playing.library?.album,
        playing.library?.albumArtist,
        playing.library !== undefined,
        playing.isPlaying,
        playing.durationMs,
        Math.floor(playing.positionMs / 1000),
        playing.canNext,
        playing.canPrevious,
        playing.canStep,
        playing.canStop,
      ])
    : '';
