/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { HELP_CHAPTERS } from 'common/helpGuide';
import { loadLocale, translate } from 'common/i18n';
import HelpChapter from 'renderer/help/HelpChapter';
import HelpFilm from 'renderer/help/HelpFilm';
import HELP_FILMS from 'renderer/help/helpFilms';
import { I18nProvider } from 'renderer/utils/I18nContext';
import {
  FEATURE_FILMS,
  featureFilmUrl,
  filmCueAt,
} from 'renderer/components/featureTour/featureFilms';
import FILM_POSTERS from 'renderer/components/featureTour/filmPosters';
import en from 'common/i18n/en';
import { installWatchingObserver } from '../../utils/watchingObserver';

let frames: FrameRequestCallback[] = [];
beforeAll(() =>
  Promise.all(['es', 'ja'].map((locale) => loadLocale(locale as 'es' | 'ja'))),
);
beforeEach(() => {
  frames = [];
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => frames.push(callback));
  jest
    .spyOn(window, 'cancelAnimationFrame')
    .mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  window.localStorage.clear();
});
const paint = () =>
  act(() => {
    const waiting = frames;
    frames = [];
    waiting.forEach((callback) => callback(performance.now()));
  });
const playTo = (video: HTMLVideoElement, seconds: number) => {
  video.currentTime = seconds;
  paint();
};
const openFilm = () => {
  const { container } = render(<HelpFilm id="how-it-works" />);
  fireEvent.click(screen.getByRole('button'));
  const video = container.querySelector('video');
  if (!video) {
    throw new Error('Help did not mount its film');
  }
  return {
    container,
    video,
    subtitle: () => container.querySelector('figcaption'),
  };
};
const trackOf = (video: HTMLVideoElement) => {
  const track = video.querySelector('track');
  if (!track) {
    throw new Error('Help did not mount a timing or caption track');
  }
  return track;
};

it('places one introduction film in the first chapter, with no older card beside it', () => {
  const topic = HELP_CHAPTERS.find((chapter) => chapter.id === 'start');
  if (!topic) {
    throw new Error('Help has no first chapter');
  }
  expect(HELP_FILMS.start).toEqual(['how-it-works']);
  const { container } = render(
    <HelpChapter
      chapter={{
        ...topic,
        number: 1,
        title: en['help.start.title'],
        intro: en['help.start.intro'],
        steps: ['Try it'],
        tip: en['help.start.tip'],
      }}
      onEnlarge={() => undefined}
    />,
  );
  expect(container.querySelectorAll('[data-film="how-it-works"]')).toHaveLength(
    1,
  );
  expect(container.querySelector('.help-video')).toBeNull();
});

it('keeps a bundled poster and fetches neither film nor track before Play', () => {
  // The poster is drawn only near the reader; the setup's observer never
  // reports, so this one says the film is in view.
  const observer = installWatchingObserver();
  const { container } = render(<HelpFilm id="how-it-works" />);
  observer.comeNear();
  observer.restore();
  expect(container.querySelector('video')).toBeNull();
  expect(container.querySelector('track')).toBeNull();
  const poster = container.querySelector('img');
  expect(poster).toHaveAttribute('src', FILM_POSTERS['how-it-works']);
  expect(poster?.getAttribute('src')).not.toMatch(/^https?:/);
  fireEvent.click(screen.getByRole('button'));
  const video = container.querySelector('video');
  expect(video).toHaveAttribute('src', featureFilmUrl('how-it-works', 'en'));
  expect(video).toHaveAttribute('controls');
  expect(video).toHaveAttribute('crossorigin', 'anonymous');
  expect(video?.querySelector('track')).toHaveAttribute(
    'src',
    'https://fluideq.com/video/whatsnew/how-it-works.en.vtt',
  );
});

/** The caption track saying `text`, as the browser does when a cue starts. */
const say = (track: HTMLTrackElement, text: string) => {
  Object.defineProperty(track, 'track', {
    configurable: true,
    value: { activeCues: [{ text }] },
  });
  fireEvent(track, new Event('cuechange'));
};

it('says the site’s words under the introduction, never a line of its own', () => {
  const { video, subtitle } = openFilm();
  fireEvent.playing(video);
  const [name] = FEATURE_FILMS['how-it-works'].cues;
  expect(filmCueAt(FEATURE_FILMS['how-it-works'].cues, name.from)).toBe(name);
  playTo(video, (name.from + name.to) / 2);
  // Until the site says something the line holds the film's name, as it did
  // before Play: its one cue is never said as a line.
  expect(subtitle()).toHaveTextContent(en['tour.walkthrough.title']);
  say(trackOf(video), 'Whatever the take on the site says');
  expect(subtitle()).toHaveTextContent('Whatever the take on the site says');
  expect(subtitle()).not.toHaveTextContent(en['tour.walkthrough.title']);
});

it('plays the walkthrough with its own captions while the introduction is not on the site, then offers a fresh retry if both fail', () => {
  const { video, subtitle, container } = openFilm();
  fireEvent.error(video);
  expect(video).toHaveAttribute(
    'src',
    'https://fluideq.com/video/whatsnew/walkthrough.en.mp4',
  );
  const track = trackOf(video);
  expect(track).toHaveAttribute('kind', 'captions');
  expect(track).toHaveAttribute(
    'src',
    'https://fluideq.com/video/whatsnew/walkthrough.en.vtt',
  );
  say(track, 'The walkthrough’s own line');
  expect(subtitle()).toHaveTextContent('The walkthrough’s own line');
  fireEvent.error(video);
  expect(screen.getByRole('status')).toHaveTextContent(en['help.video.failed']);
  fireEvent.click(screen.getByRole('button', { name: en['help.video.retry'] }));
  expect(container.querySelector('video')).not.toBe(video);
  expect(container.querySelector('video')).toHaveAttribute(
    'src',
    featureFilmUrl('how-it-works', 'en'),
  );
  expect(container.querySelector('track')).toHaveAttribute(
    'src',
    'https://fluideq.com/video/whatsnew/how-it-works.en.vtt',
  );
});

it('offers a retry, not the older film, when the introduction is cut off half way', () => {
  const { video, container } = openFilm();
  fireEvent.playing(video);
  fireEvent.error(video);
  expect(container.querySelector('video')).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent(en['help.video.failed']);
});

it.each(['es', 'ja'] as const)(
  'discloses English audio in %s before Play and keeps the note under the playing film',
  (locale) => {
    window.localStorage.setItem('fluideq.locale', locale);
    const { container } = render(
      <I18nProvider>
        <HelpFilm id="how-it-works" />
      </I18nProvider>,
    );
    const note = translate(locale, 'tour.film.englishAudio');
    expect(screen.getByRole('button')).toHaveAccessibleName(
      expect.stringContaining(note),
    );
    expect(screen.getByRole('button')).toHaveTextContent(note);
    fireEvent.click(screen.getByRole('button'));
    const video = container.querySelector('video');
    expect(video).toHaveAttribute('src', featureFilmUrl('how-it-works', 'en'));
    expect(container.querySelector('figcaption')).toHaveTextContent(note);
  },
);
