/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useEffectEvent, useRef } from 'react';
import { DSP_PRESETS } from '../../common/dsp/presets';
import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import type { TranslationKey } from '../../common/i18n/en';
import {
  isSoundDraftId,
  type ISoundDraftCard,
  type ISoundMeasureCard,
  type TSoundAnswer,
  type TSoundAsk,
  type TSoundKept,
} from '../../common/soundChat/soundChat';
import {
  makeSoundDraft,
  type ISoundDraftWords,
  type TSoundFilter,
} from '../../common/soundChat/soundDraft';
import {
  useLiveAudioControl,
  useLiveAudioFrames,
} from '../audio/LiveAudioContext';
import {
  SOUND_NEW_START,
  isPinnedSong,
} from '../../common/soundChat/soundPins';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import {
  NONE_CHAIN_ID,
  dspPresetName,
  resolveDspPreset,
  resolveDspPresetCurve,
} from '../dsp/dspPresetCatalog';
import { readDspSettings, useDspSettings } from '../dsp/store';
import {
  ensureUserDspPresetsLoaded,
  findUserDspPreset,
} from '../dsp/userDspPresets';
import { useFluidEqContext, useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import {
  answerSoundAsk,
  keepSoundPlaying,
  loadSoundKept,
  noteSoundSaved,
  onSoundAsk,
  onSoundProgress,
  readSoundChat,
  setSoundHearing,
  setSoundProgress,
  soundDraftOrigin,
} from './soundChatStore';
import { listenToOutput } from './soundLive';
import {
  readGenreNotes,
  readPreset,
  readPresets,
  readSound,
} from './soundReads';
import {
  heardCurve,
  keepSoundDraft,
  playSoundBefore,
  playSoundDraft,
  soundBefore,
} from './soundSound';

const FILTER_TITLES: Record<TSoundFilter, TranslationKey> = {
  denoise: 'dsp.denoise.title',
  deEsser: 'dsp.deEsser.title',
  exciter: 'dsp.exciter.title',
  bassForge: 'dsp.bassForge.title',
  eq: 'dsp.eq.title',
  bassPunch: 'dsp.bassPunch.title',
  dimension: 'dsp.dimension.title',
  dynamics: 'dsp.dynamics.title',
  maximizer: 'dsp.maximizer.title',
  master: 'dsp.master.title',
};

const BAND_TYPES = {
  peak: 'soundChat.row.type.peak',
  low_shelf: 'soundChat.row.type.low_shelf',
  high_shelf: 'soundChat.row.type.high_shelf',
} as const;

const no = (reason: string): TSoundAnswer => ({ ok: false, reason });
const yes = (value: unknown): TSoundAnswer => ({ ok: true, value });

/**
 * What is playing, as the window knows it now: read while a listening is
 * under way, which a render's own copy would not follow.
 */
let playingNow: { title: string; artist?: string } | undefined;

const namedAs = (song: { title: string; artist?: string }): string =>
  song.artist ? `${song.title} — ${song.artist}` : song.title;

/** Set while the output is being listened to; its Cancel flips it. */
let listening: { cancelled: boolean } | undefined;

/** The member's Cancel on the "Listening" line. */
export const cancelSoundListening = () => {
  if (listening) {
    listening.cancelled = true;
  }
};

/**
 * The window's half of the sound chat's tools, wherever the member is: a
 * reply goes on while they look at another page, and a tool that reads the
 * sound or puts a draft on still has to be answered. Mounted with the app,
 * it draws nothing.
 *
 * It is also where a draft left playing when FluidEQ was closed is taken
 * off again: a draft is a thing being tried in a chat, and the sound a
 * member starts the day with is their own.
 */
const SoundChatResponder = () => {
  const { t } = useTranslation();
  const layers = useFluidEqLayers();
  const { isLoading } = useFluidEqContext();
  const status = useKnownAudioEngineStatus();
  const frames = useLiveAudioFrames();
  const { claim } = useLiveAudioControl();
  const { identity: playingIdentity, isPlaying } = useNowPlayingIdentity();
  const playingTitle = isPlaying ? playingIdentity?.title : undefined;
  const playingArtist = isPlaying ? playingIdentity?.artist : undefined;
  useEffect(() => {
    playingNow =
      playingTitle === undefined
        ? undefined
        : {
            title: playingTitle,
            ...(playingArtist ? { artist: playingArtist } : {}),
          };
  }, [playingTitle, playingArtist]);

  const words = (): ISoundDraftWords => ({
    on: t('soundChat.row.on'),
    off: t('soundChat.row.off'),
    none: t('soundChat.row.none'),
    band: (index) => t('soundChat.row.band', { index: String(index) }),
    bandType: (type) => t(BAND_TYPES[type]),
    filter: (filter) => t(FILTER_TITLES[filter]),
  });

  const draftOf = async (
    ask: Extract<TSoundAsk, { what: 'draft' }>,
  ): Promise<TSoundAnswer> => {
    await ensureUserDspPresetsLoaded();
    const raw = ask.draft as Record<string, unknown>;
    const { kept } = readSoundChat();
    const fromId =
      typeof raw.start_from === 'string' ? raw.start_from : undefined;
    let start = { settings: readDspSettings(), curve: heardCurve(layers) };
    let from: string | undefined;
    if (fromId === SOUND_NEW_START) {
      // A new preset starts from a rack with nothing in it and no curve.
      // None is that rack switched off; a draft is one that plays.
      const clean = resolveDspPreset(NONE_CHAIN_ID, readDspSettings());
      if (!clean) {
        return no('A new preset cannot be started here.');
      }
      from = t('soundChat.mode.new');
      start = { settings: { ...clean, enabled: true }, curve: undefined };
    } else if (fromId !== undefined) {
      const settings = resolveDspPreset(fromId, readDspSettings());
      const factory = DSP_PRESETS.find((preset) => preset.id === fromId);
      from =
        findUserDspPreset(fromId)?.name ??
        (factory ? dspPresetName(factory, t) : undefined);
      if (!settings || from === undefined || isSoundDraftId(fromId)) {
        return no(
          'start_from names no preset. Use an id exactly as list_presets gives it.',
        );
      }
      start = { settings, curve: resolveDspPresetCurve(fromId) };
    }
    const { start_from: _start, ...draft } = raw;
    const made = makeSoundDraft(
      draft,
      start,
      { measured: ask.measured, heard: ask.heard },
      words(),
    );
    if (!made.ok) {
      return no(made.reason);
    }
    // A draft that changes a preset is that preset, changed, and is called
    // so wherever it is named (Ivan, 2026-12-09: "if we are tuning something
    // we need to set Preset original name (Custom) for example Disco
    // (Custom)"): the words the DSP page already gives a chain changed by
    // hand. Only a new preset takes the name the assistant gave it; a draft
    // changed again keeps the name it has.
    const playingNowSettings = readDspSettings();
    const playingId = playingNowSettings.presetId;
    // The preset this draft is a version of: the one named, the one playing,
    // the one a draft already playing came from, or the one a rack changed
    // by hand was picked as.
    let origin: string | undefined;
    if (fromId === SOUND_NEW_START) {
      origin = undefined;
    } else if (fromId !== undefined) {
      origin = fromId;
    } else if (isSoundDraftId(playingId)) {
      origin = soundDraftOrigin();
    } else {
      origin = playingId || rackModifiedFrom(playingNowSettings);
    }
    const originFactory = DSP_PRESETS.find((one) => one.id === origin);
    const base =
      origin === undefined
        ? undefined
        : (findUserDspPreset(origin)?.name ??
          (originFactory ? dspPresetName(originFactory, t) : undefined));
    if (origin !== undefined && base !== undefined) {
      made.profile.name = t('dsp.chainModified', { name: base });
      made.profile.tunedFrom = origin;
    }
    // The sound to come back to: the one from before this chat's first
    // draft, kept for as long as a draft of it is playing.
    const before =
      kept && isSoundDraftId(playingId) ? kept.before : soundBefore(layers);
    const card: ISoundDraftCard = {
      card: 'draft',
      name: made.profile.name,
      basis: made.basis,
      rows: made.rows,
      curveOnly: status?.engine === 'apo',
      ...(from ? { from } : {}),
      ...(ask.check ? { check: ask.check } : {}),
    };
    if (!ask.apply) {
      return yes({
        profile: made.profile,
        before: { settings: start.settings, curve: start.curve },
        card,
      });
    }
    const next: TSoundKept = { kind: 'draft', profile: made.profile, before };
    await playSoundDraft(made.profile, layers);
    keepSoundPlaying(next, false);
    // The card of a draft that played carries the sound itself, so this
    // very draft can be put on again later, from its card.
    return yes({ card: { ...card, profile: made.profile }, kept: next });
  };

  const live = async (
    seconds: number,
    song: string | undefined,
  ): Promise<TSoundAnswer> => {
    // A listening for a pinned song hears that song or nothing: the Library
    // moves on to the next one while the assistant works (Ivan, 2026-12-09:
    // "I reference song A ... then the lib started to play next song B").
    // While another plays, or nothing does, the listening waits and its line
    // in the chat asks the member to play it.
    const first = playingNow;
    const mine = { cancelled: false };
    listening = mine;
    const release = claim('display');
    try {
      const heard = await listenToOutput({
        frames,
        seconds,
        onProgress: (done, total, waiting) =>
          setSoundProgress({
            done,
            total,
            live: true,
            ...(waiting ? { waiting } : {}),
            ...(waiting === 'other' && song ? { title: song } : {}),
          }),
        isCancelled: () => mine.cancelled,
        // The song a listening was for giving way to another ends it.
        isOver: () =>
          song !== undefined &&
          playingNow !== undefined &&
          !isPinnedSong(song, playingNow),
      });
      if (!heard.ok && heard.reason === 'changed') {
        return no(
          `"${playingNow ? namedAs(playingNow) : 'Another song'}" is playing, not the pinned "${song ?? ''}", and the member did not play it again in the two minutes FluidEQ asked them to. Nothing of the other song was used. Tell the member, and go on from what you measured or know; listen again only when they say it is playing.`,
        );
      }
      const last = playingNow;
      if (!heard.ok) {
        return no(
          heard.reason === 'silent'
            ? 'Nothing is playing: FluidEQ asked the member to play the music and waited two minutes with no sound. Tell them, and listen again only when they say it is playing.'
            : 'The member stopped the listening. Do not start it again unless they ask.',
        );
      }
      const card: ISoundMeasureCard = {
        card: 'measure',
        basis: 'heard',
        title: last ? last.title : t('soundChat.live.title'),
        ...(last?.artist ? { artist: last.artist } : {}),
        figures: heard.figures,
      };
      // With no song asked for, two songs may be in what was heard.
      const moved =
        first && last && namedAs(first) !== namedAs(last)
          ? ` The song changed on the way: it began on "${namedAs(first)}".`
          : '';
      return yes({
        ...card,
        playing: last
          ? namedAs(last)
          : 'FluidEQ cannot tell which song this was: no player named it.',
        note: `${song && !first ? 'FluidEQ could not tell what was playing, so this may not be the pinned song: say so. ' : ''}Heard at the output, after the profile playing: its Curve and filters are in it. spectrumDb is a shape, 31 third-octave bands from 20 Hz to 20 kHz anchored to the output meter; there is no loudness or true peak from a live listen.${moved}`,
      });
    } finally {
      release();
      if (listening === mine) {
        listening = undefined;
      }
      setSoundProgress(undefined);
    }
  };

  const answer = async (ask: TSoundAsk): Promise<TSoundAnswer> => {
    switch (ask.what) {
      case 'read':
        return yes(readSound(layers, status?.engine, t));
      case 'presets':
        await ensureUserDspPresetsLoaded();
        return yes(readPresets(t));
      case 'preset': {
        await ensureUserDspPresetsLoaded();
        const preset = readPreset(ask.preset, t);
        return preset
          ? yes(preset)
          : no(
              'No preset has that id. Use one exactly as list_presets gives it.',
            );
      }
      case 'genre': {
        const notes = readGenreNotes(ask.genre, t);
        return notes
          ? yes(notes)
          : no(
              'That preset has no notes: only the genre presets do (hasNotes in list_presets).',
            );
      }
      case 'live':
        return live(ask.seconds, ask.song);
      case 'draft':
        return draftOf(ask);
      case 'playing': {
        const settings = readDspSettings();
        const curve = heardCurve(layers);
        return yes({
          profile: {
            name:
              findUserDspPreset(settings.presetId)?.name ??
              t('soundChat.playingNow'),
            settings,
            ...(curve ? { curve } : {}),
          },
        });
      }
      case 'keep': {
        const { kept } = readSoundChat();
        if (kept?.kind !== 'draft') {
          return no('No draft is playing: there is nothing to save.');
        }
        const saved = await keepSoundDraft(ask.name, kept.profile, layers);
        keepSoundPlaying(undefined, false);
        noteSoundSaved(saved.name);
        return yes({ card: 'kept', name: saved.name });
      }
      case 'apply': {
        if (ask.kept.kind === 'draft') {
          await playSoundDraft(ask.kept.profile, layers);
        } else {
          // Said first, so the watch on the sound keeps the draft as the
          // chat's own while the sound from before goes on.
          setSoundHearing('before');
          await playSoundBefore(ask.kept.before, layers);
        }
        keepSoundPlaying(ask.kept, false);
        return yes({});
      }
      default:
        return no('FluidEQ does not know that request.');
    }
  };

  const onAsk = useEffectEvent((ask: TSoundAsk) => {
    answer(ask)
      .catch((error: unknown) =>
        no(`FluidEQ could not do that: ${String(error)}`),
      )
      .then((result) => answerSoundAsk(ask.id, result))
      .catch(() => undefined);
  });

  useEffect(() => onSoundAsk(onAsk), []);
  useEffect(
    () =>
      onSoundProgress((progress) =>
        setSoundProgress(progress.total > 0 ? progress : undefined),
      ),
    [],
  );

  // Once the sound is read from disk: the draft the chat left is the chat's
  // again, playing or not. A draft playing when FluidEQ closed goes on
  // playing (Ivan, 2026-12-09: "it needs to keeps is custom setting until
  // user manually resets"); it used to give way to the sound from before.
  const settled = useRef(false);
  const settle = useEffectEvent(async () => {
    const kept = await loadSoundKept();
    if (kept?.kind !== 'draft') {
      return;
    }
    keepSoundPlaying(kept, false);
    setSoundHearing(
      isSoundDraftId(readDspSettings().presetId) ? 'draft' : 'before',
    );
  });
  useEffect(() => {
    if (isLoading || settled.current) {
      return;
    }
    settled.current = true;
    settle().catch(() => undefined);
  }, [isLoading]);

  // A chain that takes the draft's place - picked from a list, or put on by
  // the next song's own sound - leaves the draft the chat's: its card keeps
  // Before, Draft and Keep, and the DSP page lists it. It used to be let go
  // there, and a song changing took the draft and every way back to it
  // (2026-12-09). Picked again from that list, it is the one heard.
  const { presetId } = useDspSettings();
  useEffect(() => {
    const { kept, hearing } = readSoundChat();
    if (kept?.kind !== 'draft') {
      return;
    }
    const heard = isSoundDraftId(presetId) ? 'draft' : 'before';
    if (heard !== hearing) {
      setSoundHearing(heard);
    }
  }, [presetId]);

  return null;
};

export default SoundChatResponder;
