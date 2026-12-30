/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type RefObject, useEffect, useRef, useState } from 'react';
import { useTranslation } from '../../utils/I18nContext';
import {
  featureFilmCaptionUrls,
  featureFilmLocale,
  featureFilmUrl,
  type IFeatureFilm,
  type IFilmCue,
} from './featureFilms';
import useFilmLine from './useFilmLine';

const NO_LINES: readonly IFilmCue[] = [];

/** Shared by Help and What's New: site subtitles and a stand-in must never drift between readers. Mount only once the reader asks to play. */
export default function useFilmPlayback(
  id: string,
  film: IFeatureFilm,
  video: RefObject<HTMLVideoElement | null>,
  isShown: boolean,
  onFailed: () => void,
) {
  const { t, locale } = useTranslation();
  // Set once the film itself could not be loaded and it has a stand-in; a
  // stand-in that fails too is the film failing.
  const [isStandIn, setStandIn] = useState(false);
  // The film's file on the site: its own, or its stand-in's.
  const name = (isStandIn && film.standIn) || id;
  // Verbatim subtitles: the reader's language if the site has it, else the
  // voice's (`featureFilmCaptionUrls`); a track the site refuses moves on to
  // the next on its own `error`.
  // The count of refusals belongs to one film in one language, so another
  // language, or the stand-in, starts again from its own.
  const captionUrls = featureFilmCaptionUrls(id, locale, name);
  const captionScope = `${name}.${locale}`;
  const [refused, setRefused] = useState({ scope: captionScope, count: 0 });
  const captionTry = Math.min(
    refused.scope === captionScope ? refused.count : 0,
    captionUrls.length - 1,
  );
  const captionSrc = film.spokenCaptions ? captionUrls[captionTry] : undefined;
  const hasNextCaption = captionTry < captionUrls.length - 1;
  // The reader's own language until it is refused, then the voice's.
  const captionLanguage =
    captionUrls.length > 1 && captionTry === 0
      ? locale
      : featureFilmLocale(locale, film);
  const isBundled = !!film.bundled?.[featureFilmLocale(locale, film)];
  const cue = useFilmLine(
    video,
    film.spokenCaptions ? NO_LINES : film.cues,
    isShown,
  );
  const captionTrack = useRef<HTMLTrackElement>(null);
  const [siteLine, setSiteLine] = useState('');

  // The site's captions are said in the line under the picture, as every
  // film's lines are, not drawn over it: kept hidden, read as each cue
  // starts and ends (the track element hears `cuechange` as its track does).
  useEffect(() => {
    const element = captionTrack.current;
    if (!element) {
      return undefined;
    }
    if (element.track) {
      element.track.mode = 'hidden';
    }
    const read = () =>
      setSiteLine(
        Array.from(element.track?.activeCues ?? [])
          .map((cue) =>
            'text' in cue && typeof cue.text === 'string' ? cue.text : '',
          )
          .join(' '),
      );
    const next = () => {
      if (hasNextCaption) {
        setRefused({ scope: captionScope, count: captionTry + 1 });
      }
    };
    element.addEventListener('cuechange', read);
    element.addEventListener('error', next);
    return () => {
      element.removeEventListener('cuechange', read);
      element.removeEventListener('error', next);
    };
  }, [captionSrc, hasNextCaption, captionScope, captionTry]);

  return {
    src: featureFilmUrl(id, locale, name),
    crossOrigin: !isBundled && captionSrc ? ('anonymous' as const) : undefined,
    subtitle: captionSrc ? siteLine : cue && t(cue.key),
    onError: () => {
      // Only a film that never began is not on the site yet. One cut off half
      // way is the connection: another film from its start is no answer to it.
      if (film.standIn && !isStandIn && !isShown) {
        setStandIn(true);
      } else {
        onFailed();
      }
    },
    tracks: captionSrc ? (
      <track
        // A new element for each source: a track that failed once is not
        // loaded again by changing its src.
        key={captionSrc}
        ref={captionTrack}
        kind="captions"
        src={captionSrc}
        srcLang={captionLanguage}
        default
      />
    ) : undefined,
  };
}
