/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  SOUND_ALBUM_SECONDS,
  SOUND_ALBUM_SONGS,
  albumFigures,
  albumSpread,
  albumStretch,
  pickAlbumSongs,
} from '../../common/soundChat/soundAlbum';
import { albumKeyOfPinId } from '../../common/soundChat/soundPins';
import type {
  ISoundFigures,
  ISoundMeasureCard,
} from '../../common/soundChat/soundChat';
import type { IMcpToolResult } from '../studioAgent/mcpProtocol';
import type { TSoundRendered } from './soundRender';
import type { ISoundTrack } from './soundTools';

/**
 * `measure_album`: a whole album as one reference. FluidEQ takes its songs
 * in its own order, all of them or the first twenty (`pickAlbumSongs`),
 * measures a stretch of each, and
 * answers with what they have in common and how far apart they are. The
 * limit is FluidEQ's and not the assistant's to raise: a hundred-song box
 * set costs what a ten-song record does.
 */

export interface ISoundAlbum {
  title: string;
  artist?: string;
  /** Its songs, in the album's own order. */
  tracks: ISoundTrack[];
}

export interface ISoundAlbumToolDeps {
  album(id: string): ISoundAlbum | undefined;
  /** One song's stretch, measured; `step` places it in the whole's progress. */
  measured(
    track: ISoundTrack,
    from: number,
    seconds: number,
    step: [number, number],
  ): Promise<TSoundRendered>;
  /** The progress line is taken down: nothing is being measured any more. */
  ended(): void;
  noteMeasured(): void;
  said(value: unknown): IMcpToolResult;
  failed(reason: string): IMcpToolResult;
}

/**
 * What the album's own tags call it: its genres, the commonest first, and
 * its years (Ivan, 2026-12-10: "is the agent considering album style or
 * genre to tune?"). Every song's tags, not only the measured ones': the
 * style is the record's, and a tag costs nothing to read.
 */
export const albumTags = (
  tracks: readonly ISoundTrack[],
): { genres?: string[]; years?: number[] } => {
  const counts = new Map<string, number>();
  tracks.forEach((track) => {
    const genre = track.genre?.trim();
    if (genre) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  });
  const genres = [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([genre]) => genre)
    .slice(0, 4);
  const years = [
    ...new Set(tracks.flatMap((track) => (track.year ? [track.year] : []))),
  ].sort((a, b) => a - b);
  return {
    ...(genres.length > 0 ? { genres } : {}),
    ...(years.length > 0 ? { years: years.slice(0, 4) } : {}),
  };
};

const createMeasureAlbum =
  ({
    album,
    measured,
    ended,
    noteMeasured,
    said,
    failed,
  }: ISoundAlbumToolDeps) =>
  async (args: Record<string, unknown>): Promise<IMcpToolResult> => {
    const found =
      typeof args.album === 'string'
        ? album(albumKeyOfPinId(args.album.trim()))
        : undefined;
    if (!found || found.tracks.length === 0) {
      return failed(
        'No album or set of songs of the Library has that id. Use the id of an @album or @songs pin as it is; with none, find_tracks for its songs and measure_track one to three of them.',
      );
    }
    const chosen = pickAlbumSongs(found.tracks);
    const songs: { title: string; figures: ISoundFigures }[] = [];
    const missed: string[] = [];
    let stopped = false;
    for (let at = 0; at < chosen.length && !stopped; at += 1) {
      const track = chosen[at];
      const { from, seconds } = albumStretch(track.seconds);
      // One at a time: the player that measures is one player.
      // eslint-disable-next-line no-await-in-loop
      const result = await measured(track, from, seconds, [at, chosen.length]);
      if (result.ok) {
        songs.push({ title: track.title, figures: result.figures });
      } else if (result.reason === 'cancelled') {
        stopped = true;
      } else {
        missed.push(track.title);
      }
    }
    ended();
    const figures = albumFigures(songs.map((song) => song.figures));
    if (!figures) {
      return failed(
        stopped
          ? 'The member cancelled this measurement. Do not start it again unless they ask; work from what you have and say the album was not measured.'
          : 'None of the songs chosen from this album could be measured: their files may have moved. Say so, and work from the notes or from what you know.',
      );
    }
    noteMeasured();
    const card: ISoundMeasureCard = {
      card: 'measure',
      basis: 'measured',
      title: found.title,
      ...(found.artist ? { artist: found.artist } : {}),
      figures,
    };
    return said({
      ...card,
      album: {
        songs: found.tracks.length,
        measured: songs.map((song) => ({
          title: song.title,
          ...(song.figures.integratedLufs !== undefined
            ? { integratedLufs: song.figures.integratedLufs }
            : {}),
          ...(song.figures.truePeakDbtp !== undefined
            ? { truePeakDbtp: song.figures.truePeakDbtp }
            : {}),
          spectrumDb: song.figures.spectrumDb,
        })),
        spread: albumSpread(songs.map((song) => song.figures)),
        ...albumTags(found.tracks),
        ...(missed.length > 0 ? { couldNotMeasure: missed } : {}),
        ...(stopped ? { cancelled: true } : {}),
      },
      note: `figures is the album as one sound: the mean of ${songs.length} of its ${found.tracks.length} songs, ${SOUND_ALBUM_SECONDS} s of each at most, and the true peak is the highest of them. FluidEQ measured the album's songs in its own order, all of them or its first ${SOUND_ALBUM_SONGS} where it has more: say how many of how many it was made from, name the songs only when some were left out or could not be measured, and do not measure the rest one by one to get around the limit. spread says how far apart the songs are; past about 8 dB in a band, one preset is a compromise, and say so. genres and years are the album's own tags, where it has them: the style the record was made in. spectrumDb holds 31 third-octave bands from 20 Hz to 20 kHz.`,
    });
  };

export default createMeasureAlbum;
