/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import { useEffect, useState } from 'react';
import { SONG_NOTE_BLANK } from '../../common/soundChat/songNote';
import type { ISoundPin } from '../../common/soundChat/soundPins';
import { useTranslation } from '../utils/I18nContext';
import { ownAiPrompt } from './soundStartWords';

/** `pin` naming its record and nothing more. */
const nameOnly = ({ kind, name }: ISoundPin): ISoundPin => ({ kind, name });

/**
 * The request the member copies into an AI of their own, for the record Tune
 * with AI was pressed on. The id of a song from another player reads back as
 * its key, so it never leaves in it:
 *
 * - `@playing` has no file here and no tool takes its id: it goes by name.
 * - `@karaoke` is measured by its id, so main writes a note in its place
 *   (`main/soundChat/soundSongNotes.ts`). Until it answers, the request is
 *   being written; and where it cannot, the song goes by name.
 */
const useOwnAiRequest = (
  pin: ISoundPin | undefined,
): { text: string; isWriting: boolean } => {
  const { t } = useTranslation();
  const [answer, setAnswer] = useState<{ to: string; text?: string }>();
  const asked =
    pin?.kind === 'karaoke' && pin.id ? ownAiPrompt(pin, t) : undefined;

  useEffect(() => {
    if (asked === undefined) {
      return undefined;
    }
    let isCurrent = true;
    const ask = async () =>
      window.electron.ipcRenderer.soundRequestForAi?.(asked);
    ask()
      .catch((error: unknown) => {
        log.error('The request for an AI of the member’s own failed', error);
        return undefined;
      })
      .then((text) => {
        if (isCurrent) {
          setAnswer({ to: asked, ...(text ? { text } : {}) });
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [asked]);

  if (!pin || asked === undefined) {
    return {
      text: ownAiPrompt(pin?.kind === 'playing' ? nameOnly(pin) : pin, t),
      isWriting: false,
    };
  }
  if (answer?.to !== asked) {
    return {
      text: ownAiPrompt({ ...pin, id: SONG_NOTE_BLANK }, t),
      isWriting: true,
    };
  }
  return {
    text: answer.text ?? ownAiPrompt(nameOnly(pin), t),
    isWriting: false,
  };
};

export default useOwnAiRequest;
