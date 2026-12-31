/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import FeatureFilm from 'renderer/components/featureTour/FeatureFilm';
import {
  FEATURE_FILMS,
  featureFilmCaptionUrls,
  featureFilmUrl,
  filmCueAt,
} from 'renderer/components/featureTour/featureFilms';
import { INTRO_FILM } from 'renderer/components/featureTour/walkthroughFilm';
import FILM_POSTERS from 'renderer/components/featureTour/filmPosters';
import { I18nProvider } from 'renderer/utils/I18nContext';
import { LOCALES, loadLocale, translate } from 'common/i18n';
import en from 'common/i18n/en';

/** The video's clock, which jsdom does not run. */
const playTo = (video: HTMLVideoElement, seconds: number) => {
  Object.defineProperty(video, 'currentTime', {
    configurable: true,
    get: () => seconds,
  });
};

let frames: FrameRequestCallback[] = [];
beforeEach(() => {
  frames = [];
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => frames.push(callback));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  // jsdom has no media pipeline: a play resolves, a pause does nothing.
  jest
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => undefined);
  jest
    .spyOn(HTMLMediaElement.prototype, 'play')
    .mockImplementation(() => Promise.resolve());
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

/** One painted frame: every callback waiting on it runs once. */
const paint = () =>
  act(() => {
    const waiting = frames;
    frames = [];
    waiting.forEach((callback) => callback(performance.now()));
  });

const drawing = <span data-testid="drawing">the slide drawing</span>;
const watchKey = () =>
  screen.getByRole('button', { name: en['tour.film.watch'] });
const openFilm = () => {
  fireEvent.click(watchKey());
  const dialog = screen.getByRole('dialog');
  return {
    dialog,
    video: dialog.querySelector('video') as HTMLVideoElement,
  };
};

it('keeps the drawing alone and offers nothing for a slide with no film', () => {
  render(<FeatureFilm id="song-sound">{drawing}</FeatureFilm>);
  expect(screen.getByTestId('drawing')).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: en['tour.film.watch'] }),
  ).toBeNull();
});

it('shows the drawing whole with a key under it, and fetches nothing until the key is pressed', () => {
  const { container } = render(
    <FeatureFilm id="each-ear">{drawing}</FeatureFilm>,
  );
  expect(screen.getByTestId('drawing')).toBeInTheDocument();
  // No film is drawn in the slide: it was a cropped strip under the picture.
  expect(container.querySelector('video')).toBeNull();
  expect(
    screen.getByTestId('drawing').compareDocumentPosition(watchKey()),
  ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

it("opens the film large, from its start, in the reader's language, with its sound and a frame of it until it plays", () => {
  render(<FeatureFilm id="each-ear">{drawing}</FeatureFilm>);
  const { dialog, video } = openFilm();
  expect(dialog).toHaveAccessibleName(
    en[FEATURE_FILMS['each-ear'].cues[0].key],
  );
  expect(video.getAttribute('src')).toBe(
    'https://fluideq.com/video/whatsnew/each-ear.en.mp4',
  );
  expect(video).toHaveAttribute('src', featureFilmUrl('each-ear', 'en'));
  expect(video).toHaveAttribute('poster', FILM_POSTERS['each-ear']);
  // A press is the reader asking to watch it: heard.
  expect(video.muted).toBe(false);
  // The slide's picture stays where it was, under the larger film.
  expect(screen.getByTestId('drawing')).toBeInTheDocument();
});

it('shows the line being said under the film, and none before the first', () => {
  render(<FeatureFilm id="each-ear">{drawing}</FeatureFilm>);
  const { dialog, video } = openFilm();
  fireEvent.playing(video);
  const subtitle = () => dialog.querySelector('.feature-film__subtitle');
  const [intro, menu] = FEATURE_FILMS['each-ear'].cues;

  playTo(video, intro.from / 2);
  paint();
  expect(subtitle()).toBeEmptyDOMElement();

  playTo(video, (intro.from + intro.to) / 2);
  paint();
  expect(subtitle()).toHaveTextContent(en[intro.key]);

  playTo(video, menu.from + 0.1);
  paint();
  expect(subtitle()).toHaveTextContent(en[menu.key]);
  expect(subtitle()).not.toHaveTextContent(en[intro.key]);
});

it('turns the sound off and on again from its own key', () => {
  render(<FeatureFilm id="each-ear">{drawing}</FeatureFilm>);
  const { video } = openFilm();
  fireEvent.playing(video);
  fireEvent.click(
    screen.getByRole('button', { name: en['tour.film.soundOff'] }),
  );
  expect(video.muted).toBe(true);
  fireEvent.click(
    screen.getByRole('button', { name: en['tour.film.soundOn'] }),
  );
  expect(video.muted).toBe(false);
});

it('closes alone on Escape and gives the focus back to the key', () => {
  const tourEscape = jest.fn();
  document.addEventListener('keydown', tourEscape);
  render(<FeatureFilm id="custom-looks">{drawing}</FeatureFilm>);
  const { video } = openFilm();
  fireEvent.playing(video);
  const close = screen.getByRole('button', { name: en['tour.film.close'] });
  expect(close).toHaveFocus();

  fireEvent.keyDown(close, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  // Only the film: the What's New dialog's own Escape never heard it.
  expect(tourEscape).not.toHaveBeenCalled();
  expect(watchKey()).toHaveFocus();
  document.removeEventListener('keydown', tourEscape);
});

it('says so when the site cannot send the film, and its key puts the slide back as it was', () => {
  render(<FeatureFilm id="each-ear">{drawing}</FeatureFilm>);
  const { dialog, video } = openFilm();
  fireEvent.error(video);
  // Still open, on the film's own frame: a press that shut again at once
  // looked like Watch had done nothing.
  expect(screen.getByRole('dialog')).toBe(dialog);
  expect(screen.getByRole('status')).toHaveTextContent(
    en['tour.film.unavailable'],
  );
  expect(video).toHaveAttribute('poster', FILM_POSTERS['each-ear']);
  // Nothing to hear, so no sound key; the close key has the focus.
  expect(
    screen.queryByRole('button', { name: en['tour.film.soundOff'] }),
  ).toBeNull();
  const close = screen.getByRole('button', { name: en['tour.film.close'] });
  expect(close).toHaveFocus();

  fireEvent.click(close);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByTestId('drawing')).toBeInTheDocument();
  expect(watchKey()).toHaveFocus();
});

describe('the introduction, whose subtitles are the site’s', () => {
  const intro = FEATURE_FILMS[INTRO_FILM];
  const captionTrack = (video: HTMLVideoElement) =>
    video.querySelector('track') as HTMLTrackElement;

  it('plays from an address of its own and asks for its words beside it, across origins', () => {
    render(<FeatureFilm id={INTRO_FILM}>{drawing}</FeatureFilm>);
    const { video } = openFilm();
    // Not the walkthrough's, which every published version goes on playing.
    expect(video.getAttribute('src')).toBe(
      'https://fluideq.com/video/whatsnew/how-it-works.en.mp4',
    );
    const track = captionTrack(video);
    expect(track).toHaveAttribute('kind', 'captions');
    expect(track.getAttribute('src')).toBe(
      'https://fluideq.com/video/whatsnew/how-it-works.en.vtt',
    );
    expect(track).toHaveAttribute('default');
    // Without it the browser refuses a track from another origin.
    expect(video).toHaveAttribute('crossorigin', 'anonymous');
    // Nothing asks for the keyed timings a 2.4 build reads.
    expect(video.querySelectorAll('track')).toHaveLength(1);
  });

  it('draws none of the app’s words over it, and says the site’s line as it starts', () => {
    render(<FeatureFilm id={INTRO_FILM}>{drawing}</FeatureFilm>);
    const { dialog, video } = openFilm();
    fireEvent.playing(video);
    const subtitle = () => dialog.querySelector('.feature-film__subtitle');
    const [name] = intro.cues;
    playTo(video, (name.from + name.to) / 2);
    paint();
    // Its one cue is its name, never a line: the take's words are its own.
    expect(subtitle()).toBeEmptyDOMElement();

    const track = captionTrack(video);
    Object.defineProperty(track, 'track', {
      value: {
        mode: 'hidden',
        activeCues: [{ text: 'A line the new take says' }],
      },
    });
    act(() => {
      track.dispatchEvent(new Event('cuechange'));
    });
    expect(subtitle()).toHaveTextContent('A line the new take says');
  });

  it('asks for the reader’s language first and falls back to the English the voice speaks', () => {
    expect(featureFilmCaptionUrls(INTRO_FILM, 'de')).toEqual([
      'https://fluideq.com/video/whatsnew/how-it-works.de.vtt',
      'https://fluideq.com/video/whatsnew/how-it-works.en.vtt',
    ]);
    // The film is voiced in English alone, so German never asks for a
    // German film; English readers ask once.
    expect(featureFilmUrl(INTRO_FILM, 'de')).toBe(
      'https://fluideq.com/video/whatsnew/how-it-works.en.mp4',
    );
    expect(featureFilmCaptionUrls(INTRO_FILM, 'en')).toEqual([
      'https://fluideq.com/video/whatsnew/how-it-works.en.vtt',
    ]);
  });

  it('is the film’s kind that asks: a film timed in the build fetches no track', () => {
    render(<FeatureFilm id="each-ear">{drawing}</FeatureFilm>);
    const { video } = openFilm();
    expect(video.querySelector('track')).toBeNull();
    expect(video).not.toHaveAttribute('crossorigin');
  });
});

describe('the introduction, before and after it is on the site', () => {
  const SITE = 'https://fluideq.com/video/whatsnew';
  beforeAll(() => loadLocale('de'));
  afterEach(() => window.localStorage.clear());

  /** Opens the film as a German reader, whose subtitles are a file of their own. */
  const openInGerman = () => {
    window.localStorage.setItem('fluideq.locale', 'de');
    render(
      <I18nProvider>
        <FeatureFilm id={INTRO_FILM}>{drawing}</FeatureFilm>
      </I18nProvider>,
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(translate('de', 'tour.film.watch')),
      }),
    );
    const dialog = screen.getByRole('dialog');
    const video = dialog.querySelector('video');
    if (!video) {
      throw new Error('the film did not open');
    }
    return { dialog, video };
  };
  /** The site's answer to each address, until it sends one or all are refused. */
  const answer = (
    video: HTMLVideoElement,
    isThere: (url: string) => boolean,
  ) => {
    const asked: string[] = [];
    for (;;) {
      const src = video.getAttribute('src') ?? '';
      if (asked.includes(src)) {
        return { asked, played: undefined };
      }
      asked.push(src);
      if (isThere(src)) {
        fireEvent.playing(video);
        return { asked, played: src };
      }
      fireEvent.error(video);
    }
  };
  const captions = (video: HTMLVideoElement) =>
    video.querySelector('track')?.getAttribute('src');

  it('not uploaded yet: plays the walkthrough, with the walkthrough’s subtitles in the reader’s language', () => {
    const { dialog, video } = openInGerman();
    // Its own subtitles are refused too, before the film is: the count of
    // refusals must not be carried over to the walkthrough's.
    const own = video.querySelector('track');
    act(() => {
      own?.dispatchEvent(new Event('error'));
    });
    expect(captions(video)).toBe(`${SITE}/how-it-works.en.vtt`);

    const { asked, played } = answer(video, (url) =>
      url.includes('/walkthrough.'),
    );
    expect(asked).toEqual([
      `${SITE}/how-it-works.en.mp4`,
      `${SITE}/walkthrough.en.mp4`,
    ]);
    expect(played).toBe(`${SITE}/walkthrough.en.mp4`);
    expect(screen.queryByRole('status')).toBeNull();
    expect(video).toHaveAttribute('crossorigin', 'anonymous');

    const track = video.querySelector('track');
    expect(track).toHaveAttribute('src', `${SITE}/walkthrough.de.vtt`);
    expect(track).toHaveAttribute('srclang', 'de');
    Object.defineProperty(track, 'track', {
      value: { mode: 'hidden', activeCues: [{ text: 'Das ist FluidEQ.' }] },
    });
    act(() => {
      track?.dispatchEvent(new Event('cuechange'));
    });
    expect(dialog.querySelector('.feature-film__subtitle')).toHaveTextContent(
      'Das ist FluidEQ.',
    );
    // A language the site has no walkthrough subtitles for reads the English.
    act(() => {
      track?.dispatchEvent(new Event('error'));
    });
    expect(captions(video)).toBe(`${SITE}/walkthrough.en.vtt`);
  });

  it('uploaded: plays the introduction with its own subtitles and never asks for the walkthrough', () => {
    const { video } = openInGerman();
    const { asked, played } = answer(video, () => true);
    expect(played).toBe(`${SITE}/how-it-works.en.mp4`);
    expect(asked).toHaveLength(1);
    expect(captions(video)).toBe(`${SITE}/how-it-works.de.vtt`);
  });

  it('no network: asks for both once, then says it cannot play', () => {
    const { video } = openInGerman();
    const { asked, played } = answer(video, () => false);
    expect(played).toBeUndefined();
    expect(asked).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent(
      translate('de', 'tour.film.unavailable'),
    );
  });

  it('cut off half way: says so, and does not start the walkthrough instead', () => {
    const { video } = openInGerman();
    fireEvent.playing(video);
    fireEvent.error(video);
    expect(video).toHaveAttribute('src', `${SITE}/how-it-works.en.mp4`);
    expect(screen.getByRole('status')).toHaveTextContent(
      translate('de', 'tour.film.unavailable'),
    );
  });
});

describe('every film in the catalogue', () => {
  it.each(Object.entries(FEATURE_FILMS))(
    '%s has a bundled frame, opens on what it is, then says only what the dictionary has, in order',
    (id, film) => {
      expect(FILM_POSTERS[id]).toBeTruthy();
      expect(film.width).toBeGreaterThan(0);
      expect(film.height).toBeGreaterThan(0);
      expect(film.cues[0].key.endsWith('.intro')).toBe(true);
      let previousEnd = 0;
      film.cues.forEach((cue) => {
        expect(en[cue.key]).toBeTruthy();
        expect(cue.from).toBeGreaterThanOrEqual(previousEnd);
        expect(cue.to).toBeGreaterThan(cue.from);
        previousEnd = cue.to;
      });
      expect(filmCueAt(film.cues, film.cues[0].from)).toBe(film.cues[0]);
      expect(filmCueAt(film.cues, previousEnd)).toBeUndefined();
    },
  );
});

describe('the introduction’s name', () => {
  beforeAll(() =>
    Promise.all(LOCALES.map((locale) => loadLocale(locale.code))),
  );

  it.each(LOCALES.map((locale) => locale.code))(
    'names no version in %s, so a new take at the same link never contradicts it',
    (locale) => {
      const { cues, spokenCaptions } = FEATURE_FILMS[INTRO_FILM];
      expect(spokenCaptions).toBe(true);
      expect(cues).toHaveLength(1);
      const name = translate(locale, cues[0].key);
      // Help's title and the player's label: the film's own name.
      expect(name).toBe(translate(locale, 'tour.walkthrough.title'));
      expect(name).not.toMatch(/\d\.\d/);
    },
  );
});
