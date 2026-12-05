/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The song playing written at once: paused for the write, its file let go,
 * and played on from the same second (Ivan, 2026-12-05: "write the current
 * playing item even if we need to stop it for a sec"). It used to wait for
 * the end of the song.
 */
import { DECK_EMPTY, DECK_READY } from '../../../common/dsp/deckState';
import { createDeckRelease } from '../../../main/dspHost/deckRelease';
import type { DspHostSupervisor } from '../../../main/dspHost/supervisor';
import type { IHostTelemetry } from '../../../main/dspHost/wire';

const SONG = 'D:/Music/Evanescence/The Open Door/01 Sweet Sacrifice.mp3';
const NEXT = 'D:/Music/Evanescence/The Open Door/02 Call Me When.mp3';
const OTHER = 'D:/Music/Evanescence/The Open Door/03 Weight of the World.mp3';

/** A host that does what it is told and writes down what it was told. */
const fakeHost = () => {
  const calls: string[] = [];
  let state = 'ready';
  let loads = true;
  const said =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args.map(String)].join(' '));
      return Promise.resolve(true);
    };
  const host = {
    getState: () => state,
    setPlaying: said('setPlaying'),
    unloadDeck: said('unloadDeck'),
    seekDeck: said('seekDeck'),
    loadDeck: (deck: number, path: string) => {
      calls.push(`loadDeck ${deck} ${path}`);
      return Promise.resolve(loads);
    },
    loadDeckFor: (purpose: string, path: string, seconds: number) => {
      calls.push(`loadDeckFor ${purpose} ${path} ${seconds}`);
      return Promise.resolve(purpose === 'handoff' ? 1 : null);
    },
  } as unknown as DspHostSupervisor;
  return {
    host,
    calls,
    stop: () => {
      state = 'stopped';
    },
    refuseLoads: () => {
      loads = false;
    },
  };
};

const frame = (over: Partial<IHostTelemetry> = {}): IHostTelemetry => ({
  sequence: 1,
  appliedRevision: 0,
  framesProcessed: 0,
  latencyFrames: 0,
  deviceGeneration: 1,
  peak: [0, 0],
  callbackP50Us: 0,
  callbackP99Us: 0,
  xruns: 0,
  drops: 0,
  repairedSamples: 0,
  sampleRate: 48_000,
  channels: 2,
  activeDeck: 0,
  deckState: DECK_READY,
  deckPositionSeconds: 83.5,
  deckDurationSeconds: 185.6,
  ...over,
});

/** SONG heard on deck 0 at 83.5 s, NEXT readied for the free deck. */
const playingSong = () => {
  const fake = fakeHost();
  let current = fake.host;
  const release = createDeckRelease(() => current);
  release.decks.heard = 0;
  release.decks.paths = [SONG, undefined];
  release.decks.spare = { path: NEXT, seconds: 0.4 };
  release.windowTelemetry(frame());
  return {
    ...fake,
    release,
    restart: () => {
      current = fakeHost().host;
    },
  };
};

describe('a tag write of the song playing', () => {
  it('pauses it, lets the file go, and plays it on from the same second', async () => {
    const { release, host, calls } = playingSong();

    const putBack = await release.release(host, SONG, true);
    expect(calls).toEqual(['setPlaying false', 'unloadDeck 0']);

    calls.length = 0;
    await putBack();
    expect(calls).toEqual([
      `loadDeck 0 ${SONG}`,
      'seekDeck 0 83.5',
      `loadDeckFor spare ${NEXT} 0.4`,
      'setPlaying true',
    ]);
    expect(release.decks.paths[0]).toBe(SONG);
  });

  it('control: a song nobody holds is written without touching the player', async () => {
    const { release, host, calls } = playingSong();

    const putBack = await release.release(host, OTHER, true);
    await putBack();

    expect(calls).toEqual([]);
  });

  it('stays paused when it was paused', async () => {
    const { release, host, calls } = playingSong();

    const putBack = await release.release(host, SONG, false);
    await putBack();

    expect(calls).not.toContain('setPlaying false');
    expect(calls).not.toContain('setPlaying true');
    expect(calls).toContain('seekDeck 0 83.5');
  });

  it('shows the window the song still there, paused at its second, while it is out', async () => {
    const { release, host } = playingSong();
    const putBack = await release.release(host, SONG, true);

    // What the host says while the deck is empty...
    const seen = release.windowTelemetry(
      frame({ deckState: DECK_EMPTY, deckPositionSeconds: 0 }),
    );
    // ...is not what the window is told: an empty deck reads as no song.
    expect(seen.deckState).toBe(DECK_READY);
    expect(seen.activeDeck).toBe(0);
    expect(seen.deckPositionSeconds).toBe(83.5);
    expect(seen.deckDurationSeconds).toBe(185.6);

    await putBack();
    const after = release.windowTelemetry(frame({ deckPositionSeconds: 83.6 }));
    expect(after.deckPositionSeconds).toBe(83.6);
  });

  it('keeps a pause pressed during the write, and does not play on', async () => {
    const { release, host, calls } = playingSong();
    const putBack = await release.release(host, SONG, true);

    expect(release.intercept('pause', 0, undefined)).toBe(true);
    calls.length = 0;
    await putBack();

    expect(calls).not.toContain('setPlaying true');
  });

  it('lands a seek asked for during the write where it was asked', async () => {
    const { release, host, calls } = playingSong();
    const putBack = await release.release(host, SONG, true);

    expect(release.intercept('seek', 0, 120)).toBe(true);
    // The bar shows the seek at once, as it would have without the write.
    expect(
      release.windowTelemetry(frame({ deckState: DECK_EMPTY }))
        .deckPositionSeconds,
    ).toBe(120);
    calls.length = 0;
    await putBack();

    expect(calls).toContain('seekDeck 0 120');
  });

  it('passes on a seek of the other deck, the next song being cued there', async () => {
    const { release, host } = playingSong();
    await release.release(host, SONG, true);

    expect(release.intercept('seek', 1, 3)).toBeUndefined();
  });

  it('is not brought back over another song the window moved to meanwhile', async () => {
    const { release, host, calls } = playingSong();
    const putBack = await release.release(host, SONG, true);

    expect(release.intercept('crossfade', 1, 4000)).toBeUndefined();
    calls.length = 0;
    await putBack();

    expect(calls).toEqual([]);
    // And the window is told what the host says from then on.
    expect(
      release.windowTelemetry(frame({ activeDeck: 1, deckPositionSeconds: 2 }))
        .activeDeck,
    ).toBe(1);
  });

  it('is not brought back over a song the window loaded meanwhile', async () => {
    const { release, host, calls } = playingSong();
    const putBack = await release.release(host, SONG, true);

    release.noteLoad();
    calls.length = 0;
    await putBack();

    expect(calls).toEqual([]);
  });

  it('is still brought back when the window empties the other deck meanwhile', async () => {
    const { release, host, calls } = playingSong();
    const putBack = await release.release(host, SONG, true);

    expect(release.intercept('unload', 1, undefined)).toBeUndefined();
    calls.length = 0;
    await putBack();

    expect(calls).toContain(`loadDeck 0 ${SONG}`);
  });

  it('is brought back from its new name when the write renamed it', async () => {
    const { release, host, calls } = playingSong();
    const renamed =
      'D:/Music/Evanescence/The Open Door/01 - Sweet Sacrifice.mp3';
    const putBack = await release.release(host, SONG, true);
    calls.length = 0;

    await putBack(renamed);

    expect(calls[0]).toBe(`loadDeck 0 ${renamed}`);
    expect(calls).toContain('seekDeck 0 83.5');
    expect(release.decks.paths[0]).toBe(renamed);
  });

  it('is not loaded into a host that restarted during the write', async () => {
    const { release, host, calls, restart } = playingSong();
    const putBack = await release.release(host, SONG, true);
    restart();
    calls.length = 0;

    await putBack();

    expect(calls).toEqual([]);
  });

  it('is left alone without the host having said where the song is', async () => {
    const fake = fakeHost();
    const release = createDeckRelease(() => fake.host);
    release.decks.paths = [SONG, undefined];

    await release.release(fake.host, SONG, true);

    expect(fake.calls).toEqual([]);
  });

  it('stops masking the deck once it is back, even when the load failed', async () => {
    const { release, host, refuseLoads } = playingSong();
    const putBack = await release.release(host, SONG, true);
    refuseLoads();

    await putBack();

    expect(
      release.windowTelemetry(frame({ deckState: DECK_EMPTY })).deckState,
    ).toBe(DECK_EMPTY);
  });
});

describe('a tag write of the next song readied on the free deck', () => {
  it('empties the free deck and readies it again afterwards', async () => {
    const { release, host, calls } = playingSong();

    const putBack = await release.release(host, NEXT, true);
    expect(calls).toEqual(['unloadDeck 1']);

    calls.length = 0;
    await putBack();
    expect(calls).toEqual([`loadDeckFor spare ${NEXT} 0.4`]);
  });

  it('leaves it for the window to name again when the write renamed it', async () => {
    const { release, host, calls } = playingSong();

    const putBack = await release.release(host, NEXT, true);
    calls.length = 0;
    await putBack('D:/Music/Evanescence/The Open Door/02 - Call Me When.mp3');

    expect(calls).toEqual([]);
  });
});
