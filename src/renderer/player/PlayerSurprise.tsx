/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import {
  SurpriseIcon,
  useSurpriseSpark,
} from '../library/LibrarySurpriseButton';
import { useTranslation } from '../utils/I18nContext';
import type { ILibraryDeck } from './libraryDeck';

/**
 * Surprise me among the transport keys, left of Previous, while the amp plays
 * the Library (Ivan, 2026-11-29: "add it to the left of the transport bar
 * next to the prev button but only if playing from the library"). The glyph
 * in a disc of the accent, made as the play key is, as it is a ball of the
 * accent on the Library's playing bar (`NowPlayingSurprise`).
 */
export const PlayerSurpriseKey = ({ library }: { library: ILibraryDeck }) => {
  const { t } = useTranslation();
  const { press, isSparking, sparkEnded } = useSurpriseSpark(library.surprise);
  const label = t('library.upNext.surprise');
  return (
    <button
      type="button"
      className={`player-dock__surprise library-surprise${
        isSparking ? ' is-sparking' : ''
      }`}
      aria-label={label}
      title={t('library.upNext.surpriseHint')}
      onClick={press}
      onAnimationEnd={sparkEnded}
    >
      <SurpriseIcon />
    </button>
  );
};

/**
 * Surprise me in the middle of an empty Up next (Ivan, 2026-11-29: "and also
 * in the center of the up next if nothing there"), filled as the Library's
 * own is, beside the quiet way into the Library. A library with nothing it
 * can play says so under it, as the Library's does: a press that visibly
 * does nothing reads as a broken button.
 */
export const QueueSurpriseButton = ({
  library,
  onAnswer,
}: {
  library: ILibraryDeck;
  onAnswer: (picked: string | null) => void;
}) => {
  const { t } = useTranslation();
  const { press, isSparking, sparkEnded } = useSurpriseSpark(
    library.surprise,
    onAnswer,
  );
  return (
    <button
      type="button"
      className={`button small library-surprise player-queue__surprise${
        isSparking ? ' is-sparking' : ''
      }`}
      title={t('library.upNext.surpriseHint')}
      onClick={press}
      onAnimationEnd={sparkEnded}
    >
      <SurpriseIcon />
      <span>{t('library.upNext.surprise')}</span>
    </button>
  );
};

/** Whether the last press found nothing the library could play. */
export const useNothingToPlay = () => {
  const [isNothingToPlay, setIsNothingToPlay] = useState(false);
  return {
    isNothingToPlay,
    onAnswer: (picked: string | null) => setIsNothingToPlay(picked === null),
  };
};
