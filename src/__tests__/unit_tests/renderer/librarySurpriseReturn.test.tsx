/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Back from a Surprise me (Ivan, 2026-12-10: "when I am listening to a nice
 * song and I accidentally click Surprise me, those previous songs are not
 * available anymore"), through the real Library, player and store: the list,
 * the picks and the second of the song it took him from.
 */
import '@testing-library/jest-dom';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { LibraryUpNextFoot } from '../../../renderer/library/LibraryUpNextControls';
import { LibraryProvider } from '../../../renderer/library/LibraryContext';
import {
  LibraryPlayerProvider,
  useLibraryPlayerSession,
} from '../../../renderer/library/player/LibraryPlayerContext';
import { forgetKeptList } from '../../../renderer/library/player/useSurpriseReturn';
import { I18nProvider } from '../../../renderer/utils/I18nContext';
import {
  type ILibraryStoreBridge,
  installIpcRenderer,
  libraryRoot,
  libraryTrack as track,
  openLibraryStoreBridge,
} from '../../utils/libraryStoreBridge';
import { createSourceAnalysisBridge } from '../../utils/sourceAnalysisBridge';

let bridge: ILibraryStoreBridge | undefined;
let session: ReturnType<typeof useLibraryPlayerSession> | undefined;
/** Every deck told to play, the last one the one heard. */
let heard: HTMLMediaElement[] = [];

/** The two decks the player built. */
const decks = new Set<HTMLMediaElement>();

const song = (title: string, genre: string) =>
  track({
    title,
    genre,
    path: `C:\\Music\\${genre}\\${title}.mp3`,
    durationMs: 240_000,
  });
const DISCO = ['One', 'Two', 'Three'].map((title) => song(title, 'Disco'));
const ROCK = ['Loud', 'Noise'].map((title) => song(title, 'Rock'));
const ids = DISCO.map((entry) => entry.id);

const Probe = () => {
  session = useLibraryPlayerSession();
  return <output aria-label="Player">{session.track?.id ?? ''}</output>;
};

let showPlayer: (value: boolean) => void = () => {};
const Shell = () => {
  const [isShown, setIsShown] = useState(true);
  showPlayer = setIsShown;
  return isShown ? (
    <LibraryProvider>
      <LibraryPlayerProvider>
        <LibraryUpNextFoot isQueueEmpty={false} />
        <Probe />
      </LibraryPlayerProvider>
    </LibraryProvider>
  ) : null;
};

beforeAll(() => {
  Object.defineProperty(HTMLMediaElement.prototype, 'play', {
    configurable: true,
    value: jest.fn(function play(this: HTMLMediaElement) {
      heard.push(this);
      return Promise.resolve();
    }),
  });
  ['pause', 'load'].forEach((name) =>
    Object.defineProperty(HTMLMediaElement.prototype, name, {
      configurable: true,
      value: jest.fn(),
    }),
  );
});

/** Everything the last step set going has its turn. */
const settled = () =>
  act(async () => {
    for (let turn = 0; turn < 30; turn += 1) {
      // eslint-disable-next-line no-await-in-loop -- one turn after another is the point
      await Promise.resolve();
    }
  });

beforeEach(async () => {
  decks.clear();
  window.localStorage.clear();
  // Keep playing off: the surprise stands alone, so a list that came back is
  // told apart from one drawn under it.
  window.localStorage.setItem('fluideq.library.keepPlaying', 'off');
  heard = [];
  const opened = openLibraryStoreBridge({
    roots: [libraryRoot('r1', 'C:\\Music')],
    tracks: [...DISCO, ...ROCK],
  });
  bridge = opened;
  installIpcRenderer({
    ...opened.channels,
    cancelLibraryScan: jest.fn(),
    libraryTrackBytes: () => Promise.resolve(undefined),
    onLibraryTagJob: () => () => {},
    ...createSourceAnalysisBridge(),
  });
  render(
    <I18nProvider>
      <Shell />
    </I18nProvider>,
  );
  await settled();
});

afterEach(() => {
  cleanup();
  forgetKeptList();
  bridge?.close();
  bridge = undefined;
});

const playing = () => screen.getByLabelText('Player');
const back = () =>
  screen.getByRole('button', { name: 'Back to what was playing' });

const start = async (trackId: string) => {
  act(() => session?.playTracks(ids, trackId));
  await settled();
  expect(playing()).toHaveTextContent(trackId);
};

/** Metadata in, as the decoder announces it. */
const loads = async () => {
  await act(async () => {
    decks.forEach((deck) => deck.dispatchEvent(new Event('loadedmetadata')));
  });
};

/** A press of Surprise me, and the song it draws. */
const surprise = async () => {
  await act(async () => {
    await session?.surprise();
  });
  await settled();
};

const goTo = (seconds: number) =>
  act(() => {
    decks.forEach((deck) => {
      deck.currentTime = seconds;
      deck.dispatchEvent(new Event('timeupdate'));
    });
  });

const RealAudio = window.Audio;
beforeAll(() => {
  window.Audio = function Audio() {
    const element = new RealAudio();
    // jsdom's own never moves.
    Object.defineProperty(element, 'currentTime', {
      writable: true,
      value: 0,
    });
    decks.add(element);
    return element;
  } as unknown as typeof window.Audio;
});
afterAll(() => {
  window.Audio = RealAudio;
});
describe('back from a Surprise me', () => {
  it('waits asleep until a surprise has replaced a list', async () => {
    await start(ids[1]);
    expect(back()).toBeDisabled();
  });

  it('plays the list again, on its song, at the second it was left', async () => {
    await start(ids[1]);
    await loads();
    goTo(42);
    expect(session?.readPositionMs()).toBe(42_000);
    await surprise();
    await waitFor(() => expect(playing()).not.toHaveTextContent(ids[1]));
    expect(session?.queue?.trackIds).not.toEqual(ids);
    await loads();
    goTo(3);
    heard = [];

    await userEvent.click(back());
    await settled();
    await waitFor(() => expect(playing()).toHaveTextContent(ids[1]));
    expect(session?.queue?.trackIds).toEqual(ids);
    expect(session?.queue?.position).toBe(1);
    // The deck is let load before it is moved, and is heard from there.
    expect(heard).toHaveLength(0);
    await loads();
    await waitFor(() => expect(heard.length).toBeGreaterThan(0));
    expect(heard[heard.length - 1].currentTime).toBe(42);
    expect(session?.readPositionMs()).toBe(42_000);
    expect(back()).toBeDisabled();
  });

  it('is the list from before the first of several surprises', async () => {
    await start(ids[0]);
    await surprise();
    await surprise();
    await userEvent.click(back());
    await settled();
    await waitFor(() => expect(playing()).toHaveTextContent(ids[0]));
    expect(session?.queue?.trackIds).toEqual(ids);
  });

  it('is let go once something is played by hand', async () => {
    await start(ids[0]);
    await surprise();
    expect(back()).toBeEnabled();
    act(() => session?.playTracks([ROCK[0].id], ROCK[0].id));
    await settled();
    expect(back()).toBeDisabled();
  });

  it('is still there when the Library is left and opened again', async () => {
    await start(ids[0]);
    await surprise();
    act(() => showPlayer(false));
    act(() => showPlayer(true));
    await settled();
    expect(back()).toBeEnabled();
    await waitFor(() => expect(playing()).not.toBeEmptyDOMElement());
    await userEvent.click(back());
    await settled();
    await waitFor(() => expect(playing()).toHaveTextContent(ids[0]));
    expect(session?.queue?.trackIds).toEqual(ids);
  });

  it('starts the song at its beginning when the queue comes round to it', async () => {
    await start(ids[1]);
    await loads();
    goTo(42);
    await surprise();
    await userEvent.click(back());
    await settled();
    await waitFor(() => expect(playing()).toHaveTextContent(ids[1]));
    await loads();
    act(() => session?.jumpToQueuePosition(2));
    await settled();
    await waitFor(() => expect(playing()).toHaveTextContent(ids[2]));
    act(() => session?.jumpToQueuePosition(1));
    await settled();
    await waitFor(() => expect(playing()).toHaveTextContent(ids[1]));
    await loads();
    expect(session?.readPositionMs()).toBe(0);
  });
});
