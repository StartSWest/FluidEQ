/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Translate } from '../../common/i18n';
import type { TranslationKey } from '../../common/i18n/en';
import {
  withPins,
  type ISoundPin,
  type TSoundPinKind,
} from '../../common/soundChat/soundPins';

/**
 * What the assistant is asked first, by the kind of reference pinned: the
 * message Tune with AI starts on by itself, and the request the pane writes
 * for an AI of the member's own for the same record, so both are asked the
 * same thing (Ivan, 2026-12-15: "prompts to copy depending on the context
 * same as we do with claude").
 */
const START_WORDS: Partial<Record<TSoundPinKind, TranslationKey>> = {
  album: 'soundChat.start.album',
  songs: 'soundChat.start.songs',
  library: 'soundChat.start.song',
  // A song playing in the Karaoke or another program is a song all the same.
  karaoke: 'soundChat.start.song',
  playing: 'soundChat.start.song',
};

/** The words a chat on `kind` starts with. */
export const soundStartWords = (kind: TSoundPinKind, t: Translate): string =>
  t(START_WORDS[kind] ?? 'soundChat.start.any');

/**
 * The message for an AI of the member's own: the pin line its brief reads
 * (`soundBrief.ts`, "Pinned references"), what Tune with AI would ask, and
 * which tools to do it with - an assistant with many servers would not know
 * this is FluidEQ's to do. With nothing to pin, the sound as it is. As it
 * stands it is FluidEQ's own: what the member copies is `useOwnAiRequest`.
 */
export const ownAiPrompt = (
  pin: ISoundPin | undefined,
  t: Translate,
): string =>
  pin
    ? withPins(
        [pin],
        `${soundStartWords(pin.kind, t)} ${t('soundChat.own.prompt.tools')}`,
      )
    : t('soundChat.own.prompt.sound');
