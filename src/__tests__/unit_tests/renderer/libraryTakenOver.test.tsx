/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A Library song goes on without the window's page and is taken over by the
 * next one, with nothing of it to be heard: the real Library, player, mirror
 * and rack store, and a host that records everything it is told.
 */
import '@testing-library/jest-dom';
import { act, cleanup, render } from '@testing-library/react';
import {
  LIBRARY_PLAYS_ON_CHANNEL,
  type ILibraryLeftAt,
  type IPlayingDeck,
} from '../../../common/libraryPlaysOn';
import {
  getPlaybackOwner,
  releasePlayback,
} from '../../../renderer/audio/playbackOwner';
import usePlayersAtWork from '../../../renderer/audio/playersAtWork';
import {
  announceWindowHolds,
  resetWindowHolds,
  useWindowHold,
} from '../../../renderer/shell/useWindowHold';
import { WINDOW_HOLD_CHANNEL } from '../../../common/windowHold';
import {
  readRackGate,
  resetRackGate,
} from '../../../renderer/dsp/rackPlacement';
import { setDspNativeState } from '../../../renderer/dsp/store';
import {
  beginTakeOver,
  readTakeOver,
  resetTakeOver,
} from '../../../renderer/dsp/takeOver';
import {
  readDspTrackLevelGains,
  setDspTrackLevelGains,
} from '../../../renderer/dsp/useDspEngine';
import { LibraryProvider } from '../../../renderer/library/LibraryContext';
import {
  LibraryPlayerProvider,
  useLibraryPlayerSession,
} from '../../../renderer/library/player/LibraryPlayerContext';
import { I18nProvider } from '../../../renderer/utils/I18nContext';
import {
  type ILibraryStoreBridge,
  installIpcRenderer,
  libraryRoot,
  libraryTrack,
  openLibraryStoreBridge,
} from '../../utils/libraryStoreBridge';
import { createSourceAnalysisBridge } from '../../utils/sourceAnalysisBridge';

const KEY = 'fluideq.songLeftPlaying';
const tracks = ['First', 'Second', 'Third'].map((title) =>
  libraryTrack({ title, path: `C:\\Music\\${title}.mp3`, durationMs: 240_000 }),
);
const [, SONG] = tracks;

let library: ILibraryStoreBridge | undefined;
let source: ReturnType<typeof createSourceAnalysisBridge>;
/** Everything the host was told that a listener could hear. */
let heard: string[] = [];
/** Every plan main was told, in order. */
let plans: unknown[] = [];
/** What the page said holds its window, every time it said so. */
let holds: unknown[] = [];
let playingDeck: IPlayingDeck | undefined;
let leftAt: ILibraryLeftAt | undefined;
let sayFrame: (frame: object) => void = () => undefined;
let session: ReturnType<typeof useLibraryPlayerSession> | undefined;

const Probe = () => {
  session = useLibraryPlayerSession();
  // The Library's hold on the window, as `WindowHolds` takes it.
  useWindowHold('library', usePlayersAtWork().library);
  return null;
};

const frameAt = (deckPositionSeconds: number, over: object = {}) => ({
  deckState: 1,
  deckPositionSeconds,
  deckDurationSeconds: 240,
  deviceGeneration: 3,
  ...over,
});

const yes =
  (name?: string) =>
  (...args: unknown[]) => {
    if (name) {
      heard.push([name, ...args].join(' '));
    }
    return Promise.resolve(true);
  };

/** What the page before this one left behind, and what the host is playing. */
const leave = (over: object = {}, deck: Partial<IPlayingDeck> = {}) => {
  window.localStorage.setItem(
    'fluideq.library.playback',
    JSON.stringify({
      trackIds: tracks.map(({ id }) => id),
      order: [0, 1, 2],
      position: 1,
      repeat: 'off',
      isShuffled: false,
      positionMs: 61_000,
    }),
  );
  window.sessionStorage.setItem(
    KEY,
    JSON.stringify({
      trackId: SONG.id,
      path: SONG.path,
      isRackInEngine: true,
      source: {
        version: 1,
        epoch: 777,
        libraryAudible: true,
        trackId: SONG.id,
        sendingRawAudio: false,
      },
      gains: [-4, 2],
      heard: { heardMs: 60_000, atMs: 61_000, isCounted: false },
      ...over,
    }),
  );
  playingDeck = {
    path: SONG.path,
    deck: 1,
    positionSeconds: 100,
    isPlaying: true,
    deviceGeneration: 3,
    ...deck,
  };
};

/** Everything the player has begun, let run to its end. */
const settle = async () => {
  for (let round = 0; round < 80; round += 1) {
    // eslint-disable-next-line no-await-in-loop -- one round of promises each, on purpose
    await act(async () => undefined);
  }
};
/**
 * Whatever the output was told of the sound. A song taken over is the one it
 * already has: a word of any other, or of none, starts the engine's graph
 * cold in the middle of it (Ivan, 2026-12-27: "cuando abro la app después de
 * estar minimizada se corta el audio de la lib").
 */
const toldTheOutput = () =>
  source.requests.map(({ action, update }) => ({
    action,
    trackId: update?.trackId,
    libraryAudible: update?.libraryAudible,
  }));

const start = async () => {
  await beginTakeOver();
  render(
    <I18nProvider>
      <LibraryProvider>
        <LibraryPlayerProvider>
          <Probe />
        </LibraryPlayerProvider>
      </LibraryProvider>
    </I18nProvider>,
  );
  await settle();
};
const taken = () => expect(readTakeOver()).toBeUndefined();
const plan = () => plans[plans.length - 1];

/** The page's own decks, never drawn. */
let decks: HTMLAudioElement[] = [];
const RealAudio = window.Audio;

beforeAll(() => {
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
  window.localStorage.clear();
  window.sessionStorage.clear();
  heard = [];
  plans = [];
  decks = [];
  jest.spyOn(window, 'Audio').mockImplementation(() => {
    const deck = new RealAudio();
    decks.push(deck);
    return deck;
  });
  holds = [];
  resetWindowHolds();
  playingDeck = undefined;
  leftAt = undefined;
  resetTakeOver();
  releasePlayback('library');
  resetRackGate({ eqLoaded: true, engine: 'fluid' });
  setDspTrackLevelGains(0, 0);
  setDspNativeState('idle');
  library = openLibraryStoreBridge({
    roots: [libraryRoot('r1', 'C:\\Music')],
    tracks,
  });
  source = createSourceAnalysisBridge({ capable: true, prepare: true });
  const { sendMessage } = source;
  installIpcRenderer({
    ...library.channels,
    onLibraryTagJob: () => () => {},
    ...source,
    sendMessage: (channel: string, args: unknown[], id?: number) => {
      if (channel === LIBRARY_PLAYS_ON_CHANNEL) {
        plans.push(args[0]);
        return;
      }
      if (channel === WINDOW_HOLD_CHANNEL) {
        holds.push(args[0]);
        return;
      }
      sendMessage(channel, args, id);
    },
    readPlayingDeck: () => Promise.resolve(playingDeck),
    readLibraryLeftAt: () => Promise.resolve(leftAt),
    startDspHost: () => Promise.resolve({ state: 'ready' }),
    stopDspHost: yes('stop'),
    openDspHostDevice: yes(),
    closeDspHostDevice: yes('close'),
    applyDspHostChain: yes(),
    loadDspHostDeck: yes('load'),
    loadDspHostDeckFor: (purpose: string, path: string) => {
      heard.push(`${purpose} ${path}`);
      return Promise.resolve(purpose === 'spare' ? undefined : 0);
    },
    playDspHost: yes('play'),
    pauseDspHost: yes('pause'),
    seekDspHostDeck: yes('seek'),
    selectDspHostDeck: yes('select'),
    unloadDspHostDeck: yes('unload'),
    crossfadeDspHost: yes('crossfade'),
    setDspHostTrackGains: yes('gains'),
    setDspHostCrossfadeTable: yes(),
    setDspHostVolume: yes(),
    setDspHostNoiseProfile: yes(),
    supportsDspHostLayers: () => Promise.resolve(false),
    onDspHostTelemetry: (listener: typeof sayFrame) => {
      sayFrame = listener;
      return () => undefined;
    },
  } as unknown as Parameters<typeof installIpcRenderer>[0]);
});

afterEach(() => {
  jest.restoreAllMocks();
  cleanup();
  library?.close();
  library = undefined;
});

it('is taken over with the host told nothing but what comes next', async () => {
  leave();
  await start();
  // Playing from the first moment, and the Library's: nothing that starts
  // beside it may take the place for an empty one.
  expect(getPlaybackOwner()).toBe('library');
  expect(readRackGate()).toMatchObject({
    libraryAudible: true,
    librarySourceReady: true,
  });
  taken();
  await settle();
  expect(heard).toEqual([`spare ${tracks[2].path}`]);
  expect(session?.track?.id).toBe(SONG.id);
  expect(session?.isPlaying).toBe(true);
  // Said under the epoch the output knows, or it starts the song's graph cold.
  expect(toldTheOutput()).toEqual([]);
});

it('is this page’s from then on: a pause reaches the host', async () => {
  leave();
  await start();
  taken();
  heard.length = 0;
  act(() => session?.toggle());
  await settle();
  expect(heard).toContain('pause');
  expect(heard).toEqual(['pause']);
});

it('is taken over paused, where another program made it give way', async () => {
  leave({}, { isPlaying: false });
  await start();
  taken();
  expect(session?.isPlaying).toBe(false);
  expect(heard.filter((told) => !told.startsWith('spare'))).toEqual([]);
});

it('CONTROL: a song nobody left is cued, and waits for Play', async () => {
  leave();
  window.sessionStorage.clear();
  await start();
  await settle();
  expect(heard).toContain(`handoff ${SONG.path}`);
  expect(heard).toContain('pause');
  expect(session?.isPlaying).toBe(false);
});

// Ivan, 2026-12-27: "ahora las canciones no continúan": at the end of a song
// the page said that nothing held it, and was let go before the next began.
it('goes on to the next song with the window held all the way, and lets go when paused', async () => {
  leave();
  await start();
  taken();
  announceWindowHolds();
  await settle();
  act(() => sayFrame(frameAt(239.9)));
  await settle();
  act(() => sayFrame(frameAt(240, { deckState: 2 })));
  await settle();
  expect(session?.track?.id).toBe(tracks[2].id);
  expect(session?.isPlaying).toBe(true);
  expect(holds).toEqual([['library']]);
  // Control: paused, nothing is left to hold for.
  act(() => sayFrame(frameAt(1)));
  // The page's own deck reads its file, as it does whoever plays the song.
  decks.forEach((deck) => deck.dispatchEvent(new Event('loadedmetadata')));
  await settle();
  act(() => session?.toggle());
  await settle();
  expect(session?.isPlaying).toBe(false);
  expect(holds).toEqual([['library'], []]);
});

it('is brought up to the song main went on to while nobody was there', async () => {
  leave(
    {},
    {
      path: tracks[2].path,
      positionSeconds: 42,
      moved: {
        trackId: tracks[2].id,
        steps: 1,
        source: {
          version: 1,
          epoch: 777,
          libraryAudible: true,
          trackId: tracks[2].id,
          sendingRawAudio: false,
        },
        heard: { heardMs: 42_000, atMs: 42_000, isCounted: false },
      },
    },
  );
  await start();
  taken();
  expect(session?.track?.id).toBe(tracks[2].id);
  expect(session?.isPlaying).toBe(true);
  expect(session?.queue?.position).toBe(2);
  // The last of the list: there is not even one to ready. Not a word of it
  // is heard, and the output is told of no other sound.
  expect(heard).toEqual([]);
  expect(toldTheOutput()).toEqual([]);
});

it('opens on the song FluidEQ was closed on, waiting for Play', async () => {
  leave();
  window.sessionStorage.clear();
  playingDeck = undefined;
  leftAt = { trackId: tracks[2].id, steps: 1, positionMs: 90_000 };
  await start();
  expect(session?.track?.id).toBe(tracks[2].id);
  expect(session?.isPlaying).toBe(false);
});

it('is left alone when the host plays another song by now', async () => {
  leave({}, { path: tracks[0].path });
  await start();
  expect(readTakeOver()).toBeUndefined();
  await settle();
  expect(heard).toContain(`handoff ${SONG.path}`);
});

it('is not waited for on a host that is gone', async () => {
  leave();
  window.electron.ipcRenderer.startDspHost = () =>
    Promise.resolve({ state: 'failed' }) as never;
  await start();
  taken();
  expect(session?.track?.id).toBe(SONG.id);
  expect(session?.isPlaying).toBe(true);
});

it('is stopped when the queue comes back without it, and nothing waits', async () => {
  leave({ trackId: 'gone' });
  await start();
  taken();
  expect(heard).toContain('pause');
  expect(getPlaybackOwner()).toBeUndefined();
  // The output is told that the song is over, and only now.
  expect(toldTheOutput()[0]).toMatchObject({ trackId: undefined });
});

it('goes on alone in the middle, not at either end, and is written down as it is left', async () => {
  leave();
  await start();
  taken();
  act(() => sayFrame(frameAt(100.25)));
  await settle();
  expect(plan()).toEqual({
    path: SONG.path,
    trackId: SONG.id,
    wakeAtSeconds: 215,
    // What follows it, for main to go on to by itself.
    next: [tracks[2].id],
    isRepeated: false,
    fade: undefined,
    heard: expect.objectContaining({ isCounted: false }),
  });
  setDspTrackLevelGains(-3, 1);
  window.dispatchEvent(new Event('pagehide'));
  expect(
    JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null'),
  ).toMatchObject({
    trackId: SONG.id,
    path: SONG.path,
    isRackInEngine: true,
    source: { epoch: 777, libraryAudible: true },
    gains: [-3, 1],
    // A minute heard by the page before, forty seconds by nobody's page.
    heard: { isCounted: false },
  });
  expect(readDspTrackLevelGains()).toEqual([-3, 1]);
  // Less than the way back is worth is left: the page stays to the end.
  act(() => sayFrame(frameAt(200)));
  await settle();
  expect(plan()).toBeNull();
});
