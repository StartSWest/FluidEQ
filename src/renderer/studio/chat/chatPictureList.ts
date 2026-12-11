/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import type { IStudioChatStep, TStudioChatEntry } from 'common/studioChat';
import type { TSoundTool } from 'common/soundChat/soundChat';

/** Each step as the chat says it: done, and while it is happening. */
export const STEP_WORDS: Record<
  IStudioChatStep['kind'],
  { done: TranslationKey; now: TranslationKey }
> = {
  look: { done: 'studioChat.step.look', now: 'studioChat.step.lookNow' },
  hear: { done: 'studioChat.step.hear', now: 'studioChat.step.hearNow' },
  read: { done: 'studioChat.step.read', now: 'studioChat.step.readNow' },
  write: { done: 'studioChat.step.write', now: 'studioChat.step.writeNow' },
  search: { done: 'studioChat.step.search', now: 'studioChat.step.searchNow' },
  picture: {
    done: 'studioChat.step.picture',
    now: 'studioChat.step.pictureNow',
  },
  make: { done: 'studioChat.step.make', now: 'studioChat.step.makeNow' },
  pack: { done: 'studioChat.step.pack', now: 'studioChat.step.packNow' },
  animation: {
    done: 'studioChat.step.animation',
    now: 'studioChat.step.animationNow',
  },
  sheet: { done: 'studioChat.step.sheet', now: 'studioChat.step.sheetNow' },
  compact: {
    done: 'studioChat.step.compact',
    now: 'studioChat.step.compactNow',
  },
  scenes: { done: 'studioChat.step.scenes', now: 'studioChat.step.scenesNow' },
  ideas: { done: 'studioChat.step.ideas', now: 'studioChat.step.ideasNow' },
  question: {
    done: 'studioChat.step.question',
    now: 'studioChat.step.questionNow',
  },
  // One of the sound chat's tools none of its own lines names (`stepLabel`).
  sound: { done: 'soundChat.step.other', now: 'soundChat.step.otherNow' },
  other: { done: 'studioChat.step.other', now: 'studioChat.step.otherNow' },
};

type TStepWords = { done: TranslationKey; now: TranslationKey };

/** The sound chat's tools, each as its own line in a reply. */
const SOUND_STEP_WORDS: Record<TSoundTool, TStepWords> = {
  read_sound: {
    done: 'soundChat.step.read_sound',
    now: 'soundChat.step.read_soundNow',
  },
  list_presets: {
    done: 'soundChat.step.list_presets',
    now: 'soundChat.step.list_presetsNow',
  },
  read_preset: {
    done: 'soundChat.step.read_preset',
    now: 'soundChat.step.read_presetNow',
  },
  read_genre_notes: {
    done: 'soundChat.step.read_genre_notes',
    now: 'soundChat.step.read_genre_notesNow',
  },
  find_tracks: {
    done: 'soundChat.step.find_tracks',
    now: 'soundChat.step.find_tracksNow',
  },
  measure_track: {
    done: 'soundChat.step.measure_track',
    now: 'soundChat.step.measure_trackNow',
  },
  measure_album: {
    done: 'soundChat.step.measure_album',
    now: 'soundChat.step.measure_albumNow',
  },
  listen_live: {
    done: 'soundChat.step.listen_live',
    now: 'soundChat.step.listen_liveNow',
  },
  check_draft: {
    done: 'soundChat.step.check_draft',
    now: 'soundChat.step.check_draftNow',
  },
  try_draft: {
    done: 'soundChat.step.try_draft',
    now: 'soundChat.step.try_draftNow',
  },
  keep_as_preset: {
    done: 'soundChat.step.keep_as_preset',
    now: 'soundChat.step.keep_as_presetNow',
  },
  bring_back: {
    done: 'soundChat.step.bring_back',
    now: 'soundChat.step.bring_backNow',
  },
};

type TTranslate = (
  key: TranslationKey,
  vars?: Record<string, string>,
) => string;

/** A step in words, as its line in the reply says it. */
export const stepLabel = (t: TTranslate, step: IStudioChatStep) => {
  // Each of the sound chat's tools says what it is doing in its own words.
  if (step.sound) {
    // A draft FluidEQ checked on the song and sent back to be adjusted: it
    // was never put on, and the assistant tries again by itself.
    if (step.sound.tool === 'try_draft' && step.state === 'failed') {
      return t('soundChat.step.try_draftAgain');
    }
    const own = SOUND_STEP_WORDS[step.sound.tool];
    return t(step.state === 'running' ? own.now : own.done);
  }
  const words = STEP_WORDS[step.kind];
  return t(step.state === 'running' ? words.now : words.done, {
    file: step.file ?? t('studioChat.step.theScene'),
  });
};

/** One picture in the conversation, as the viewer shows it. */
export interface IChatPicture {
  key: string;
  src: string;
  name: string;
  /** May carry transparency: shown on the checks. */
  cutOut: boolean;
}

/**
 * A picture that may carry transparency, shown on the checks: any picture
 * but a look kept as PNG — any Claude opened or wrote.
 */
export const isCutOut = (step: IStudioChatStep) =>
  step.kind === 'picture' ||
  (step.kind !== 'look' && step.picture?.startsWith('data:image/png') === true);

/** A picture's key: its message, or its reply and step. */
export const pictureKey = (entryId: string, stepId?: string) =>
  stepId === undefined ? entryId : `${entryId}/${stepId}`;

/**
 * Every picture in the conversation, in the order they appear: the stage as
 * the member attached it, each look Claude took, each picture made for it.
 * The viewer steps through them all.
 */
export const chatPicturesOf = (
  entries: readonly TStudioChatEntry[],
  t: TTranslate,
): IChatPicture[] =>
  entries.flatMap((entry): IChatPicture[] => {
    if (entry.kind === 'me') {
      return entry.picture
        ? [
            {
              key: pictureKey(entry.id),
              src: entry.picture,
              name: t('studioChat.attachedNote'),
              cutOut: false,
            },
          ]
        : [];
    }
    return entry.steps.flatMap((step) =>
      step.picture
        ? [
            {
              key: pictureKey(entry.id, step.id),
              src: step.picture,
              name: stepLabel(t, step),
              cutOut: isCutOut(step),
            },
          ]
        : [],
    );
  });
