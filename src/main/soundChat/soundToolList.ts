/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  SOUND_ALBUM_SECONDS,
  SOUND_ALBUM_SONGS,
} from '../../common/soundChat/soundAlbum';
import { SOUND_FILTERS } from '../../common/soundChat/soundDraft';
import type { TSoundTool } from '../../common/soundChat/soundChat';
import type { IMcpTool } from '../studioAgent/mcpProtocol';
import { SOUND_MEASURE_MOST_SECONDS } from './soundRender';

/**
 * The sound chat's tools as its assistant meets them: each one's name, what
 * it says it does, and what it takes. What each does is `soundTools.ts`.
 *
 * The descriptions are the assistant's only manual for the tools, read with
 * every message, so each says what comes back and when to reach for it, and
 * no more.
 */

const OBJECT = { type: 'object', additionalProperties: false } as const;

const TRACK = {
  type: 'string',
  description:
    "A song's id, exactly as find_tracks gave it or as a @song or @karaoke pin carries it.",
};

const READS = { readOnlyHint: true };
const WRITES = { readOnlyHint: false, destructiveHint: false };

type TSpec = Omit<IMcpTool, 'call'>;

const SPECS: Record<TSoundTool, TSpec> = {
  read_sound: {
    name: 'read_sound',
    title: 'Read the sound playing',
    description:
      'The output, the engine, the profile playing: its Curve band by band and every filter with each value a draft can change. And music: the song playing now, or paused last, with its album, and the ids measure_track and measure_album take for them. Call it first.',
    inputSchema: { ...OBJECT, properties: {} },
    annotations: READS,
  },
  list_presets: {
    name: 'list_presets',
    title: 'List the presets',
    description:
      "Every whole-chain preset, FluidEQ's and the member's own: id, name and group, and whether it has genre notes.",
    inputSchema: { ...OBJECT, properties: {} },
    annotations: READS,
  },
  read_preset: {
    name: 'read_preset',
    title: 'Read a preset',
    description:
      'One preset whole, by its id from list_presets: its Curve and its filters, in the shape try_draft takes.',
    inputSchema: {
      ...OBJECT,
      properties: { preset: { type: 'string' } },
      required: ['preset'],
    },
    annotations: READS,
  },
  read_genre_notes: {
    name: 'read_genre_notes',
    title: "Read a genre's notes",
    description:
      "FluidEQ's research for a genre preset, by that preset's id from list_presets: where its sound comes from, why its curve moves where it does, which filters it keeps off, and records to hear it in.",
    inputSchema: {
      ...OBJECT,
      properties: { genre: { type: 'string' } },
      required: ['genre'],
    },
    annotations: READS,
  },
  find_tracks: {
    name: 'find_tracks',
    title: "Search the member's Library",
    description:
      "Songs in the member's own Library matching a title, an artist or an album: each one's id, names, length, and the loudness the Library already measured where it has.",
    inputSchema: {
      ...OBJECT,
      properties: { query: { type: 'string' } },
      required: ['query'],
    },
    annotations: READS,
  },
  measure_track: {
    name: 'measure_track',
    title: 'Measure a song',
    description: `Measures a song of the member's Library, or a song of the Karaoke from its @karaoke pin's id, without playing it: its long-term spectrum in 31 third-octave bands, integrated and loudest short-term loudness, true peak, crest, loudness range and stereo width. The whole song unless from_seconds and seconds name a stretch; ${SOUND_MEASURE_MOST_SECONDS / 60} minutes at most. Takes a few seconds; the member sees its progress and can cancel.`,
    inputSchema: {
      ...OBJECT,
      properties: {
        track: TRACK,
        from_seconds: { type: 'number' },
        seconds: { type: 'number' },
      },
      required: ['track'],
    },
    annotations: READS,
  },
  measure_album: {
    name: 'measure_album',
    title: 'Measure an album',
    description: `Measures an album of the member's Library as one sound, without playing it, from the id of its @album pin, or read_sound's music.album for the album playing. A @songs pin - a folder, a playlist, a genre or songs the member picked - is measured the same way, from its id. FluidEQ measures every song of it in its own order - the first ${SOUND_ALBUM_SONGS} of a longer one - ${SOUND_ALBUM_SECONDS} seconds of each, and answers with their mean, each song's own figures and how far apart they are. The limit is the same for any album. Takes a few seconds a song, so a long album takes a minute or two; the member sees its progress and can cancel.`,
    inputSchema: {
      ...OBJECT,
      properties: {
        album: {
          type: 'string',
          description:
            "An album's id, exactly as its @album pin or read_sound's music.album gives it, or a set's, exactly as its @songs pin gives it.",
        },
      },
      required: ['album'],
    },
    annotations: READS,
  },
  listen_live: {
    name: 'listen_live',
    title: 'Listen to what is playing',
    description:
      'Measures what is coming out of the computer now, from any program, for up to 30 seconds: where its energy sits, band by band, at the output and so after the profile playing. The answer says what was playing. It hears whatever plays at that moment, which may no longer be the reference the member gave: for a pinned song, pass song. Needs music playing; the member sees it listening and can stop it.',
    inputSchema: {
      ...OBJECT,
      properties: {
        seconds: { type: 'number' },
        song: {
          type: 'string',
          description:
            'The pinned song this listening is for, as its @playing pin names it. FluidEQ then refuses when another song is playing, or when the song changes on the way. Leave it out only to hear the output as it is, whatever plays.',
        },
      },
    },
    annotations: READS,
  },
  check_draft: {
    name: 'check_draft',
    title: 'Check the profile playing on a song',
    description:
      'Plays a minute of a Library song through the profile playing now - the Curve and the filters - without it being heard, and measures it beside the song itself: how the loudness, the true peak and the spectrum moved. Use it on a draft after try_draft, on a song other than the one it was checked on.',
    inputSchema: {
      ...OBJECT,
      properties: {
        track: TRACK,
        from_seconds: { type: 'number' },
        seconds: { type: 'number' },
      },
      required: ['track'],
    },
    annotations: READS,
  },
  try_draft: {
    name: 'try_draft',
    title: 'Put a draft on',
    description: `Puts a draft on for the member to hear; it saves nothing. Over the profile playing, over a preset named in start_from, or as a new preset built from nothing with start_from "new" (an empty rack and no curve: everything the sound needs is in this draft). curve replaces the Curve whole: a list of bands {type: peak | low_shelf | high_shelf, hz, db, q, why}. filters changes only the values named, filter by filter (${SOUND_FILTERS.join(', ')}), with the names read_sound uses; why gives one line a filter. With check_on (a Library song's id, or a @karaoke pin's) the draft is first played through that song unheard, and is refused, with the figures, if it peaks over -1.0 dBTP or moves the loudness by more than 1 LU - quieter by more than that is right where the sound from before peaks over -1.0 dBTP itself, by as much as it is over.`,
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'A short name for the sound.' },
        basis: {
          type: 'string',
          enum: ['measured', 'heard', 'notes', 'knowledge'],
        },
        start_from: {
          type: 'string',
          description:
            'A preset id from list_presets to build on, or "new" for a new preset from nothing.',
        },
        curve: { type: 'array', items: { type: 'object' } },
        filters: { type: 'object' },
        why: { type: 'object', additionalProperties: { type: 'string' } },
        check_on: TRACK,
      },
      required: ['name', 'basis'],
      additionalProperties: false,
    },
    annotations: WRITES,
  },
  keep_as_preset: {
    name: 'keep_as_preset',
    title: 'Save the draft as a preset',
    description:
      "Saves the draft playing as a preset of the member's own, under a name of its own: never over another. Only when the member has asked, in words, for it to be saved.",
    inputSchema: {
      ...OBJECT,
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
    annotations: WRITES,
  },
  bring_back: {
    name: 'bring_back',
    title: 'Bring back the sound from before',
    description:
      "Puts the member's sound back as it was before this chat's first draft. Only when the member asks to go back.",
    inputSchema: { ...OBJECT, properties: {} },
    annotations: WRITES,
  },
};

/** Every tool, each with what it does. */
const soundToolList = (
  calls: Record<TSoundTool, IMcpTool['call']>,
): IMcpTool[] =>
  (Object.keys(SPECS) as TSoundTool[]).map((tool) => ({
    ...SPECS[tool],
    call: calls[tool],
  }));

export default soundToolList;
