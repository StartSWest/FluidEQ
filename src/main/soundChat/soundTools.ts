/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings, IEqSettings } from '../../common/dsp/chain';
import type {
  ISoundDraftCard,
  ISoundDraftCheck,
  ISoundMeasureCard,
  ISoundProfile,
  ISoundProgress,
  TSoundAnswer,
  TSoundAskWhat,
  TSoundKept,
} from '../../common/soundChat/soundChat';
import {
  SOUND_LISTENING_STOPPED,
  type TSoundAgentWhy,
} from '../../common/soundChat/soundAgentActivity';
import type { IMcpTool, IMcpToolResult } from '../studioAgent/mcpProtocol';
import createMeasureAlbum, { type ISoundAlbum } from './soundAlbumTool';
import createReadSound from './soundReadTool';
import soundToolList from './soundToolList';
import {
  SOUND_MEASURE_MOST_SECONDS,
  type TSoundRender,
  type TSoundRendered,
} from './soundRender';

/**
 * The tools the sound chat's assistant has, and all it has: reading the
 * sound and FluidEQ's own research, measuring the member's music, and
 * putting a draft on. Each answers in JSON, and a card in the chat is drawn
 * from that same answer (`soundCardOfText`), so what the member sees is what
 * the assistant was told.
 *
 * Nothing here takes a path, and nothing hands one back: a song is named by
 * the Library's id for it, or a Karaoke song by its pin's.
 */

export interface ISoundTrack {
  id: string;
  file: string;
  title: string;
  artist?: string;
  album?: string;
  genre?: string;
  year?: number;
  seconds?: number;
  /** What the Library already measured of it, when it has. */
  integratedLufs?: number;
  truePeakDbtp?: number;
}

export interface ISoundToolsDeps {
  /** Work the window does, asked of it; nothing while there is no window. */
  ask(what: TSoundAskWhat): Promise<TSoundAnswer>;
  library: {
    find(query: string): ISoundTrack[];
    track(id: string): ISoundTrack | undefined;
    karaoke(id: string): Promise<ISoundTrack | undefined>;
    album(id: string): ISoundAlbum | undefined;
  };
  render: TSoundRender;
  /** A measurement begun: its signal ends with the member's Cancel or Stop. */
  measuring(): { signal: AbortSignal; end(): void };
  progress(progress: ISoundProgress): void;
  /** What this chat has really measured and heard so far. */
  facts: {
    measured(): boolean;
    heard(): boolean;
    noteMeasured(): void;
    noteHeard(): void;
  };
  kept: {
    read(): TSoundKept | undefined;
    write(kept: TSoundKept | undefined): void;
  };
}

const said = (value: unknown): IMcpToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(value) }],
});

const failed = (reason: string): IMcpToolResult => ({
  content: [{ type: 'text', text: reason }],
  isError: true,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const WHY_NOT: Record<Exclude<TSoundRendered, { ok: true }>['reason'], string> =
  {
    'no-host':
      "FluidEQ's player could not be started to measure with. Work from the notes or from listen_live, and tell the member the song could not be measured.",
    unreadable:
      'That song could not be opened: its file may have moved. Try another, and say this one was not measured.',
    cancelled:
      'The member cancelled this measurement. Do not start it again unless they ask; work from what you have and say what was not measured.',
    failed:
      'The measurement did not finish. Try once more; if it fails again, say the song was not measured.',
  };

/** How a refusal of try_draft's own check begins. */
const REFUSED = 'The draft was not put on: ';

/**
 * Why a call failed, from the words it answered with, for the pane that
 * shows the member's own AI at work: those words are written for the
 * assistant, in English, and the pane says it in the member's language.
 */
export const soundFailureWhy = (reason: string): TSoundAgentWhy => {
  if (reason.startsWith(REFUSED)) {
    return 'refused';
  }
  if (
    reason.includes(WHY_NOT.cancelled) ||
    reason.startsWith(SOUND_LISTENING_STOPPED)
  ) {
    return 'cancelled';
  }
  return reason.includes(WHY_NOT.unreadable) ? 'unreadable' : 'other';
};

/** What a draft checked on a song may do to it, either way. */
const PEAK_MOST_DBTP = -1;
const LEVEL_MOST_LU = 1;
/** Refused this many times running, the next that can be heard goes on. */
const REFUSALS_MOST = 3;

/**
 * How much quieter than the sound from before a draft may be. A song that
 * sound lets peak over the ceiling is louder by what a draft has to take
 * off: a record mastered to +3.2 dBTP was refused twelve drafts running, no
 * limiter holding it at -1 without the 2 LU that takes, and the member was
 * left with nothing to hear or keep (Ivan, 2026-12-11: "is not offering to
 * keep preset").
 */
const quieterMost = (beforeDbtp: number) =>
  LEVEL_MOST_LU + Math.max(0, beforeDbtp - PEAK_MOST_DBTP);

/** A minute from a third of the way in: past the intro, into the song. */
const excerptOf = (track: ISoundTrack, args: Record<string, unknown>) => {
  const whole = track.seconds ?? 180;
  const seconds = Math.min(
    typeof args.seconds === 'number' && args.seconds >= 10 ? args.seconds : 60,
    120,
    whole,
  );
  const from =
    typeof args.from_seconds === 'number' && args.from_seconds >= 0
      ? Math.min(args.from_seconds, Math.max(0, whole - seconds))
      : Math.max(0, Math.min(whole / 3, whole - seconds));
  return { from, seconds };
};

const createSoundTools = ({
  ask,
  library,
  render,
  measuring,
  progress,
  facts,
  kept,
}: ISoundToolsDeps): IMcpTool[] => {
  /** A read the window answers, handed on as it came. */
  const fromWindow =
    (what: (args: Record<string, unknown>) => TSoundAskWhat | string) =>
    async (args: Record<string, unknown>): Promise<IMcpToolResult> => {
      const asked = what(args);
      if (typeof asked === 'string') {
        return failed(asked);
      }
      const answer = await ask(asked);
      return answer.ok ? said(answer.value) : failed(answer.reason);
    };

  const measured = async (
    track: ISoundTrack,
    from: number,
    seconds: number,
    through?: { settings: IDspSettings; curve?: IEqSettings },
    step?: [number, number],
  ): Promise<TSoundRendered> => {
    const { signal, end } = measuring();
    const [at, of] = step ?? [0, 1];
    try {
      return await render.render({
        file: track.file,
        from,
        seconds,
        signal,
        ...(through ? { through } : {}),
        onProgress: (done, total) =>
          progress({
            title: track.title,
            done: at * total + done,
            total: of * total,
          }),
      });
    } finally {
      end();
      if (at + 1 === of) {
        progress({ done: 0, total: 0 });
      }
    }
  };

  /** A Library song by its id, or a Karaoke song by its pin's. */
  const songOf = async (id: unknown): Promise<ISoundTrack | undefined> => {
    if (typeof id !== 'string') {
      return undefined;
    }
    return library.track(id) ?? library.karaoke(id);
  };

  const trackOf = async (
    args: Record<string, unknown>,
  ): Promise<ISoundTrack | string> =>
    (await songOf(args.track)) ??
    'No song has that id: not in the Library, nor a Karaoke song FluidEQ still has the file of. Call find_tracks and use an id exactly as it gives it; for a @karaoke pin it cannot find, listen_live with song set to its name.';

  const named = (track: ISoundTrack) => ({
    title: track.title,
    ...(track.artist ? { artist: track.artist } : {}),
    ...(track.album ? { album: track.album } : {}),
  });

  const measureTrack = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const track = await trackOf(args);
    if (typeof track === 'string') {
      return failed(track);
    }
    const whole = track.seconds ?? 240;
    const from =
      typeof args.from_seconds === 'number' && args.from_seconds > 0
        ? Math.min(args.from_seconds, whole)
        : 0;
    const seconds = Math.min(
      typeof args.seconds === 'number' && args.seconds >= 10
        ? args.seconds
        : whole - from,
      SOUND_MEASURE_MOST_SECONDS,
    );
    const result = await measured(track, from, Math.max(10, seconds));
    if (!result.ok) {
      return failed(WHY_NOT[result.reason]);
    }
    facts.noteMeasured();
    const card: ISoundMeasureCard = {
      card: 'measure',
      basis: 'measured',
      ...named(track),
      figures: result.figures,
    };
    return said({
      ...card,
      bandsHz:
        'spectrumDb holds 31 third-octave bands from 20 Hz to 20 kHz, dB relative to full scale',
    });
  };

  const checkDraft = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const track = await trackOf(args);
    if (typeof track === 'string') {
      return failed(track);
    }
    const playing = await ask({ what: 'playing' });
    if (!playing.ok) {
      return failed(playing.reason);
    }
    const profile = isRecord(playing.value)
      ? (playing.value.profile as ISoundProfile | undefined)
      : undefined;
    if (!profile) {
      return failed('FluidEQ could not read the profile playing.');
    }
    const { from, seconds } = excerptOf(track, args);
    const dry = await measured(track, from, seconds, undefined, [0, 2]);
    if (!dry.ok) {
      progress({ done: 0, total: 0 });
      return failed(WHY_NOT[dry.reason]);
    }
    const through = await measured(track, from, seconds, profile, [1, 2]);
    if (!through.ok) {
      return failed(WHY_NOT[through.reason]);
    }
    facts.noteMeasured();
    const card: ISoundMeasureCard = {
      card: 'measure',
      basis: 'measured',
      ...named(track),
      figures: dry.figures,
      through: through.figures,
    };
    return said({
      ...card,
      note: `figures is the song itself; through is the same ${Math.round(seconds)} s played through "${profile.name}", the Curve and the filters and nothing else of the member's sound.`,
    });
  };

  /** A draft's check on a song: its peak, its crest, its level against before. */
  const checkOn = async (
    track: ISoundTrack,
    before: { settings: IDspSettings; curve?: IEqSettings },
    draft: ISoundProfile,
  ): Promise<
    | { ok: true; check: ISoundDraftCheck; beforeDbtp: number }
    | { ok: false; reason: string }
  > => {
    const { from, seconds } = excerptOf(track, {});
    const was = await measured(track, from, seconds, before, [0, 2]);
    if (!was.ok) {
      progress({ done: 0, total: 0 });
      return { ok: false, reason: WHY_NOT[was.reason] };
    }
    const now = await measured(track, from, seconds, draft, [1, 2]);
    if (!now.ok) {
      return { ok: false, reason: WHY_NOT[now.reason] };
    }
    const { truePeakDbtp, integratedLufs, crestDb } = now.figures;
    if (
      truePeakDbtp === undefined ||
      integratedLufs === undefined ||
      crestDb === undefined ||
      was.figures.integratedLufs === undefined
    ) {
      return {
        ok: false,
        reason:
          'That stretch of the song is silence: nothing to check a draft on. Name another song.',
      };
    }
    return {
      ok: true,
      beforeDbtp: was.figures.truePeakDbtp ?? PEAK_MOST_DBTP,
      check: {
        title: track.title,
        truePeakDbtp,
        crestDb,
        againstBeforeLu:
          Math.round((integratedLufs - was.figures.integratedLufs) * 10) / 10,
      },
    };
  };

  /** Drafts refused since the last that was put on. */
  let refused = 0;

  const tryDraft = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const { check_on: checkId, ...draft } = args;
    const track = await songOf(checkId);
    if (checkId !== undefined && !track) {
      return failed(
        'check_on names no song. Use an id exactly as find_tracks gives it, or leave check_on out.',
      );
    }
    const asking = {
      what: 'draft' as const,
      draft,
      measured: facts.measured(),
      heard: facts.heard(),
    };
    const made = await ask({ ...asking, apply: false });
    if (!made.ok) {
      return failed(made.reason);
    }
    let check: ISoundDraftCheck | undefined;
    let unmet = '';
    if (track && isRecord(made.value)) {
      const checked = await checkOn(
        track,
        made.value.before as { settings: IDspSettings; curve?: IEqSettings },
        made.value.profile as ISoundProfile,
      );
      if (!checked.ok) {
        return failed(`The draft was not put on. ${checked.reason}`);
      }
      check = checked.check;
      const { beforeDbtp } = checked;
      const least = -quieterMost(beforeDbtp);
      const { truePeakDbtp, againstBeforeLu } = check;
      // Half a tenth over reads as the ceiling itself.
      const peaks = truePeakDbtp > PEAK_MOST_DBTP + 0.05;
      const isLouder = againstBeforeLu > LEVEL_MOST_LU;
      if (peaks || isLouder || againstBeforeLu < least) {
        const is = `on "${track.title}" it peaks at ${truePeakDbtp} dBTP and plays ${againstBeforeLu} LU against the profile from before`;
        // One that only falls short, and is no hotter than what they hear
        // now, is heard rather than refused for ever.
        if (
          refused < REFUSALS_MOST ||
          isLouder ||
          (peaks && truePeakDbtp > beforeDbtp)
        ) {
          refused += 1;
          return failed(
            `${REFUSED}${is}, which peaks at ${beforeDbtp} dBTP itself. Keep the peak at or under -1.0 dBTP and the loudness between ${least.toFixed(1)} and +${LEVEL_MOST_LU.toFixed(1)} LU, then call try_draft again.`,
          );
        }
        unmet = ` Not all of the check was met: ${is}. Tell the member in one sentence, and leave it on.`;
      }
    }
    const put = await ask({
      ...asking,
      apply: true,
      ...(check ? { check } : {}),
    });
    if (!put.ok) {
      return failed(put.reason);
    }
    refused = 0;
    const value = isRecord(put.value) ? put.value : {};
    kept.write(value.kept as TSoundKept | undefined);
    const card = value.card as ISoundDraftCard | undefined;
    return said({
      ...card,
      note: `${
        check
          ? `It is playing now, checked.${unmet}`
          : 'It is playing now, NOT checked on any song: say so, or check it with check_on or check_draft.'
      }${
        card?.curveOnly
          ? ' Equalizer APO is the engine: only the Curve is heard across the system; the filters play in the Library player alone. Tell the member.'
          : ''
      }`,
    });
  };

  const listenLive = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const seconds = Math.max(
      5,
      Math.min(typeof args.seconds === 'number' ? args.seconds : 20, 30),
    );
    const song = typeof args.song === 'string' ? args.song.trim() : '';
    const answer = await ask({
      what: 'live',
      seconds,
      ...(song ? { song } : {}),
    });
    if (!answer.ok) {
      return failed(answer.reason);
    }
    facts.noteHeard();
    return said(answer.value);
  };

  const keep = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const name = typeof args.name === 'string' ? args.name.trim() : '';
    if (!name) {
      return failed('Give the preset a name.');
    }
    const answer = await ask({ what: 'keep', name });
    if (!answer.ok) {
      return failed(answer.reason);
    }
    kept.write(undefined);
    return said(answer.value);
  };

  const bringBack = async (): Promise<IMcpToolResult> => {
    const now = kept.read();
    if (!now) {
      return failed(
        'There is nothing to bring back: no draft of this chat is playing.',
      );
    }
    const back: TSoundKept = { kind: 'before', before: now.before };
    const answer = await ask({ what: 'apply', kept: back });
    if (!answer.ok) {
      return failed(answer.reason);
    }
    kept.write(back);
    return said({
      done: 'The sound from before the chat is playing again. The draft is still in the chat: the member can bring it back from its card.',
    });
  };

  const findTracks = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const query = typeof args.query === 'string' ? args.query.trim() : '';
    if (!query) {
      return failed('Give words to search for.');
    }
    const found = library.find(query);
    return said({
      tracks: found.map(({ file: _file, ...track }) => track),
      ...(found.length === 0
        ? {
            note: 'Nothing in the Library matches. The member may not have it: say so, and offer listen_live while they play it in any program.',
          }
        : {}),
    });
  };

  return soundToolList({
    read_sound: createReadSound({ ask, track: library.track, said, failed }),
    list_presets: fromWindow(() => ({ what: 'presets' })),
    read_preset: fromWindow((args) =>
      typeof args.preset === 'string'
        ? { what: 'preset', preset: args.preset }
        : 'Give the preset: an id from list_presets.',
    ),
    read_genre_notes: fromWindow((args) =>
      typeof args.genre === 'string'
        ? { what: 'genre', genre: args.genre }
        : "Give the genre: a genre preset's id from list_presets.",
    ),
    find_tracks: findTracks,
    measure_track: measureTrack,
    measure_album: createMeasureAlbum({
      album: library.album,
      measured: (track, from, seconds, step) =>
        measured(track, from, seconds, undefined, step),
      ended: () => progress({ done: 0, total: 0 }),
      noteMeasured: facts.noteMeasured,
      said,
      failed,
    }),
    listen_live: listenLive,
    check_draft: checkDraft,
    try_draft: tryDraft,
    keep_as_preset: keep,
    bring_back: bringBack,
  });
};

export default createSoundTools;
