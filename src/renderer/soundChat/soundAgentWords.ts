/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import type {
  ISoundAgentStep,
  TSoundAgentWhy,
} from '../../common/soundChat/soundAgentActivity';
import {
  soundCardOfText,
  type TSoundCard,
  type TSoundTool,
} from '../../common/soundChat/soundChat';

/**
 * A call of the member's own AI as its line in the pane says it: what it
 * did, in FluidEQ's words and the member's language, a line of what came
 * out where there is one, and the card the built-in chat would draw from
 * the same answer. Read only from what the tool answered the assistant
 * with, never from what the assistant says about it.
 */

export type TSoundAgentTone = 'read' | 'measured' | 'draft' | 'saved' | 'live';

/** Which way each tool leans, for its mark on the line. */
export const SOUND_AGENT_TONE: Record<TSoundTool, TSoundAgentTone> = {
  read_sound: 'read',
  list_presets: 'read',
  read_preset: 'read',
  read_genre_notes: 'read',
  find_tracks: 'read',
  measure_track: 'measured',
  measure_album: 'measured',
  listen_live: 'measured',
  check_draft: 'measured',
  try_draft: 'draft',
  keep_as_preset: 'saved',
  bring_back: 'draft',
};

/** Said with the subject, or with the words for a thing unnamed. */
const UNNAMED: Partial<Record<TSoundTool, TranslationKey>> = {
  measure_track: 'soundChat.feed.someSong',
  measure_album: 'soundChat.feed.someAlbum',
  check_draft: 'soundChat.feed.someSong',
  read_preset: 'soundChat.feed.somePreset',
  read_genre_notes: 'soundChat.feed.somePreset',
  keep_as_preset: 'soundChat.feed.somePreset',
};

const DONE: Record<TSoundTool, TranslationKey> = {
  read_sound: 'soundChat.feed.read_sound.done',
  list_presets: 'soundChat.feed.list_presets.done',
  read_preset: 'soundChat.feed.read_preset.done',
  read_genre_notes: 'soundChat.feed.read_genre_notes.done',
  find_tracks: 'soundChat.feed.find_tracks.done',
  measure_track: 'soundChat.feed.measure_track.done',
  measure_album: 'soundChat.feed.measure_album.done',
  listen_live: 'soundChat.feed.listen_live.done',
  check_draft: 'soundChat.feed.check_draft.done',
  try_draft: 'soundChat.feed.try_draft.done',
  keep_as_preset: 'soundChat.feed.keep_as_preset.done',
  bring_back: 'soundChat.feed.bring_back.done',
};

/** Said while it runs, and kept, with its failure under it, when it failed. */
const DOING: Record<TSoundTool, TranslationKey> = {
  read_sound: 'soundChat.feed.read_sound.doing',
  list_presets: 'soundChat.feed.list_presets.doing',
  read_preset: 'soundChat.feed.read_preset.doing',
  read_genre_notes: 'soundChat.feed.read_genre_notes.doing',
  find_tracks: 'soundChat.feed.find_tracks.doing',
  measure_track: 'soundChat.feed.measure_track.doing',
  measure_album: 'soundChat.feed.measure_album.doing',
  listen_live: 'soundChat.feed.listen_live.doing',
  check_draft: 'soundChat.feed.check_draft.doing',
  try_draft: 'soundChat.feed.try_draft.doing',
  keep_as_preset: 'soundChat.feed.keep_as_preset.doing',
  bring_back: 'soundChat.feed.bring_back.doing',
};

export const SOUND_AGENT_WHY: Record<TSoundAgentWhy, TranslationKey> = {
  refused: 'soundChat.feed.why.refused',
  cancelled: 'soundChat.feed.why.cancelled',
  unreadable: 'soundChat.feed.why.unreadable',
  other: 'soundChat.feed.why.other',
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const answerOf = (step: ISoundAgentStep): Record<string, unknown> => {
  if (!step.answer) {
    return {};
  }
  try {
    const value: unknown = JSON.parse(step.answer);
    return isRecord(value) ? value : {};
  } catch {
    return {};
  }
};

const words = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== ''
    ? value.trim().slice(0, 200)
    : undefined;

/** What the sound read was, in a line: the output and what plays. */
const soundLine = (answer: Record<string, unknown>, t: Translate) => {
  const parts: string[] = [];
  const output = words(answer.output);
  if (output) {
    parts.push(output);
  }
  const own = isRecord(answer.yourSound) ? answer.yourSound.layers : undefined;
  if (Array.isArray(own)) {
    own.filter(isRecord).forEach((layer) => {
      const what = words(layer.what);
      const name = words(layer.name);
      if (!what || layer.heard === false) {
        return;
      }
      const strength =
        typeof layer.strengthPercent === 'number'
          ? ` ${Math.round(layer.strengthPercent)} %`
          : '';
      parts.push(`${what}${name ? ` ${name}` : ''}${strength}`);
    });
  }
  const playing = isRecord(answer.playing)
    ? words(answer.playing.name)
    : undefined;
  if (playing) {
    parts.push(playing);
  }
  const curve = Array.isArray(answer.curve) ? answer.curve.length : 0;
  parts.push(
    curve > 0
      ? t('soundChat.feed.curveBands', { count: String(curve) })
      : t('soundChat.feed.curveEmpty'),
  );
  if (answer.rackOn === false) {
    parts.push(t('soundChat.feed.rackOff'));
  }
  return parts.join(' · ');
};

export interface ISoundAgentLine {
  title: string;
  detail?: string;
  card?: TSoundCard;
}

export const soundAgentLine = (
  step: ISoundAgentStep,
  t: Translate,
  /** A preset's name in the member's language, by its id. */
  presetName: (id: string) => string | undefined,
): ISoundAgentLine => {
  const answer = answerOf(step);
  const named =
    words(answer.name) ??
    step.subject ??
    (step.presetId ? presetName(step.presetId) : undefined);
  const unnamed = UNNAMED[step.tool];
  const subject = named ?? (unnamed ? t(unnamed) : '');
  const title = t(step.state === 'done' ? DONE[step.tool] : DOING[step.tool], {
    subject,
  });
  if (step.state !== 'done') {
    return { title };
  }
  const card = step.answer ? soundCardOfText(step.answer) : undefined;
  switch (step.tool) {
    case 'read_sound':
      return { title, detail: soundLine(answer, t) };
    case 'find_tracks':
      return {
        title,
        detail: t('soundChat.feed.found', {
          count: String(
            Array.isArray(answer.tracks) ? answer.tracks.length : 0,
          ),
        }),
      };
    case 'list_presets':
      return {
        title,
        detail: t('soundChat.feed.presetsListed', {
          count: String(
            Array.isArray(answer.presets) ? answer.presets.length : 0,
          ),
        }),
      };
    case 'listen_live': {
      const playing = words(answer.playing);
      return {
        title,
        ...(playing ? { detail: playing } : {}),
        ...(card ? { card } : {}),
      };
    }
    default:
      return { title, ...(card ? { card } : {}) };
  }
};
