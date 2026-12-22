/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song of the list whose file will not open is passed over, and the bar
 * names it (Ivan, 2026-12-15: an mp3 in his library that is 2.5 MB of one
 * repeated byte). It used to stop the list dead when cut to, and when crossed
 * into, the song before went on playing under its name.
 */
import '@testing-library/jest-dom';
import { act, cleanup, render } from '@testing-library/react';
import log from 'electron-log/renderer';
import type { ILibraryRoot, ILibraryTrack } from '../../common/library/types';
import { DSP_DEFAULTS } from '../../common/dsp/chain';
import { resetDspDiagnosticsForTests } from '../../renderer/dsp/diagnostics';
import { applyDspSettings } from '../../renderer/dsp/store';
import { LibraryProvider } from '../../renderer/library/LibraryContext';
import {
  ILibraryPlayerContextValue,
  LibraryPlayerProvider,
  useLibraryPlayer,
} from '../../renderer/library/player/LibraryPlayerContext';
import { I18nProvider } from '../../renderer/utils/I18nContext';
import createFakeLibraryStore, {
  IFakeLibraryStore,
} from '../utils/fakeLibraryStore';
import { createSourceAnalysisBridge } from '../utils/sourceAnalysisBridge';

jest.mock('renderer/utils/audioEngineApi', () => ({
  ...jest.requireActual('renderer/utils/audioEngineApi'),
  setSystemDspChain: jest.fn(() => Promise.resolve('not-fluid')),
}));

const root: ILibraryRoot = {
  id: 'r1',
  path: 'C:\\Music',
  addedAt: 1,
  trackCount: 3,
  karaokeSkipped: 0,
};

const song = (id: string, title: string): ILibraryTrack => ({
  id,
  rootId: 'r1',
  path: `C:\\Music\\${id}.mp3`,
  kind: 'audio',
  isPlayable: true,
  title,
  sizeBytes: 1,
  mtimeMs: 1,
  addedAt: 1,
});

const first = song('first', 'Before it');
const broken = song('broken', 'El mundo');
const after = song('after', 'The next one');
const third = song('third', 'The one after');

let latestPlayer: ILibraryPlayerContextValue | undefined;
let store: IFakeLibraryStore;

const Harness = () => {
  latestPlayer = useLibraryPlayer();
  return null;
};

/** Every hidden deck the player builds, in order, held so a test can speak
 * for it: jsdom never loads a source, so no deck fails on its own. */
const captureDecks = () => {
  const decks: HTMLAudioElement[] = [];
  const spy = jest.spyOn(window, 'Audio').mockImplementation(() => {
    const element = document.createElement('audio');
    decks.push(element);
    return element;
  });
  return { decks, release: () => spy.mockRestore() };
};

beforeAll(() => {
  // jsdom's play returns undefined and never starts anything.
  Object.defineProperty(HTMLMediaElement.prototype, 'play', {
    configurable: true,
    value: jest.fn().mockResolvedValue(undefined),
  });
  Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
    configurable: true,
    value: jest.fn(),
  });
});

beforeEach(() => {
  latestPlayer = undefined;
  window.localStorage.removeItem('fluideq.library.playback');
  store = createFakeLibraryStore([root], [first, broken, after, third]);
  window.electron = {
    ipcRenderer: {
      ...store.bridge,
      libraryTrackBytes: () => Promise.resolve(undefined),
      libraryTrackSignature: () => Promise.resolve(undefined),
      isLibraryFolderGone: () => Promise.resolve(false),
      setLibraryTrackNormalization: () => Promise.resolve(false),
      ...createSourceAnalysisBridge(),
    },
  } as unknown as typeof window.electron;
});

afterEach(async () => {
  await act(async () => {
    cleanup();
    applyDspSettings(DSP_DEFAULTS);
  });
});

const start = async (trackIds: string[], startId = broken.id) => {
  render(
    <I18nProvider>
      <LibraryProvider>
        <LibraryPlayerProvider>
          <Harness />
        </LibraryPlayerProvider>
      </LibraryProvider>
    </I18nProvider>,
  );
  await store.settle();
  act(() => {
    latestPlayer?.playTracks(trackIds, startId);
  });
  await store.settle();
};

/** The deck holding `trackId`'s file, as the loader pointed it there. */
const deckOf = (decks: readonly HTMLAudioElement[], trackId: string) =>
  decks.find((deck) => deck.getAttribute('src')?.includes(trackId));

describe('a song whose file will not open', () => {
  it('is passed over, and the bar names it while the next one plays', async () => {
    const { decks, release } = captureDecks();
    try {
      await start([broken.id, after.id, third.id]);
      expect(latestPlayer?.track?.id).toBe(broken.id);

      // Main says whether the song's folder is there, a turn later.
      await act(async () => {
        deckOf(decks, broken.id)?.dispatchEvent(new Event('error'));
      });
      await store.settle();

      expect(latestPlayer?.track?.id).toBe(after.id);
      expect(latestPlayer?.isUnplayable).toBe(false);
      expect(latestPlayer?.unplayableNotice).toEqual({
        title: 'El mundo',
        skipped: true,
      });

      // The word goes with the next change of song.
      act(() => {
        latestPlayer?.skip(1);
      });
      await store.settle();
      expect(latestPlayer?.track?.id).toBe(third.id);
      expect(latestPlayer?.unplayableNotice).toBeUndefined();
    } finally {
      release();
    }
  });

  it('starts counting afresh once a song between two broken ones opens', async () => {
    // b1, a good song, b2, on repeat: from b2 the list goes round to b1, and
    // b1 was passed over before the good song played. Counted as the same run
    // it would stop the list there; the good song opening ended that run.
    const { decks, release } = captureDecks();
    try {
      await start([broken.id, after.id, third.id]);
      act(() => {
        latestPlayer?.cycleRepeat();
      });
      expect(latestPlayer?.repeat).toBe('all');

      // Main says whether the song's folder is there, a turn later.
      await act(async () => {
        deckOf(decks, broken.id)?.dispatchEvent(new Event('error'));
      });
      await store.settle();
      expect(latestPlayer?.track?.id).toBe(after.id);
      // The good song's file opens.
      act(() => {
        deckOf(decks, after.id)?.dispatchEvent(new Event('loadedmetadata'));
      });

      act(() => {
        latestPlayer?.skip(1);
      });
      await store.settle();
      // Main says whether the song's folder is there, a turn later.
      await act(async () => {
        deckOf(decks, third.id)?.dispatchEvent(new Event('error'));
      });
      await store.settle();

      expect(latestPlayer?.track?.id).toBe(broken.id);
      expect(latestPlayer?.isUnplayable).toBe(false);
      expect(latestPlayer?.unplayableNotice).toEqual({
        title: 'The one after',
        skipped: true,
      });
    } finally {
      release();
    }
  });

  it('stops there, and says so, when nothing comes after it', async () => {
    const { decks, release } = captureDecks();
    try {
      await start([broken.id]);

      // Main says whether the song's folder is there, a turn later.
      await act(async () => {
        deckOf(decks, broken.id)?.dispatchEvent(new Event('error'));
      });

      expect(latestPlayer?.track?.id).toBe(broken.id);
      expect(latestPlayer?.isPlaying).toBe(false);
      expect(latestPlayer?.isUnplayable).toBe(true);
      expect(latestPlayer?.unplayableNotice).toEqual({
        title: 'El mundo',
        skipped: false,
      });
    } finally {
      release();
    }
  });

  it('is passed over when crossed into, not left under the song before', async () => {
    resetDspDiagnosticsForTests();
    // The failed crossfade is reported, as it should be; not this case's subject.
    const quiet = [
      jest.spyOn(log, 'warn').mockImplementation(() => undefined),
      jest.spyOn(log, 'error').mockImplementation(() => undefined),
    ];
    applyDspSettings({
      ...DSP_DEFAULTS,
      normalizer: { ...DSP_DEFAULTS.normalizer, mode: 'off' },
      crossfade: { ...DSP_DEFAULTS.crossfade, enabled: true },
    });
    const { decks, release } = captureDecks();
    try {
      await start([first.id, broken.id, after.id], first.id);
      const [outgoing, incoming] = decks;
      // The song before is playing, which is what makes the change a crossfade.
      Object.defineProperty(outgoing, 'paused', {
        configurable: true,
        get: () => false,
      });
      // What a real element holds once its file has failed to open.
      Object.defineProperty(incoming, 'error', {
        configurable: true,
        get: () => ({ code: 4 }),
      });
      const play = HTMLMediaElement.prototype.play as jest.Mock;
      play.mockImplementationOnce(() =>
        Promise.reject(
          new DOMException('no supported sources', 'NotSupportedError'),
        ),
      );

      act(() => {
        latestPlayer?.skip(1);
      });
      expect(latestPlayer?.track?.id).toBe(broken.id);
      await act(async () => {
        incoming.dispatchEvent(new Event('error'));
        await Promise.resolve();
        await Promise.resolve();
      });
      await store.settle();

      expect(latestPlayer?.track?.id).toBe(after.id);
      expect(latestPlayer?.unplayableNotice).toEqual({
        title: 'El mundo',
        skipped: true,
      });
    } finally {
      release();
      quiet.forEach((spy) => spy.mockRestore());
    }
  });
});
