/** @jest-environment node */
import type { IEngineHealth } from '../../../common/engineHealth';
import createSoundNow from '../../../main/soundNow';
import type { ISystemMediaSnapshot } from '../../../main/systemMedia';
import {
  beginWork,
  isWorkUnderway,
  noteWorkOver,
  onWorkOver,
  watchWork,
} from '../../../main/workUnderway';

/** What an update waits for before it installs itself. */

let audible: boolean[] = [];
jest.mock('electron', () => ({
  webContents: {
    getAllWebContents: () =>
      audible.map((isAudible) => ({
        isDestroyed: () => false,
        isCurrentlyAudible: () => isAudible,
      })),
  },
}));

const running = (...locked: boolean[]): IEngineHealth => ({
  outputs: locked.map((isLocked, index) => ({
    endpoint: `{${index}}`,
    locked: isLocked,
    processing: isLocked,
    owner: true,
    problems: [],
  })),
});

const media = (over: Partial<ISystemMediaSnapshot>): ISystemMediaSnapshot => ({
  app: 'Spotify.exe',
  title: '',
  artist: '',
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  canNext: false,
  canPrevious: false,
  canSeek: false,
  playing: [],
  coverId: '',
  ...over,
});

beforeEach(() => {
  audible = [];
});

it('hears a page of FluidEQ’s own, another player, and any output the engine runs', () => {
  const sound = createSoundNow(jest.fn());
  expect(sound.isPlaying()).toBe(false);

  audible = [false, true];
  expect(sound.isPlaying()).toBe(true);
  audible = [false, false];
  expect(sound.isPlaying()).toBe(false);

  sound.onMedia(media({ isPlaying: true }));
  expect(sound.isPlaying()).toBe(true);
  sound.onMedia(media({ playing: ['Chrome'] }));
  expect(sound.isPlaying()).toBe(true);
  // Nobody watching the players: the last reading says nothing.
  sound.onMedia(undefined);
  expect(sound.isPlaying()).toBe(false);

  sound.onHealth(running(false, true));
  expect(sound.isPlaying()).toBe(true);
  sound.onHealth(running(false, false));
  expect(sound.isPlaying()).toBe(false);
});

it('says it is quiet once the last output is let go, and never between two songs', () => {
  const onQuiet = jest.fn();
  const sound = createSoundNow(onQuiet);
  sound.onHealth(running(false));
  sound.onHealth(running(true, true));
  sound.onHealth(running(true, false));
  // The player between one song and the next.
  sound.onMedia(media({ isPlaying: true }));
  sound.onMedia(media({ isPlaying: false }));
  expect(onQuiet).not.toHaveBeenCalled();
  sound.onHealth(running(false, false));
  expect(onQuiet).toHaveBeenCalledTimes(1);
});

const turn = () =>
  new Promise<void>((resolve) => {
    setImmediate(resolve);
  });

it('does not wait for the outputs FluidEQ holds open itself', () => {
  let isHeld = false;
  const quiet = jest.fn();
  const sound = createSoundNow(quiet, () => isHeld);
  const second = running(true);
  second.outputs[0].split = {
    state: 'waiting',
  } as unknown as (typeof second.outputs)[0]['split'];
  sound.onHealth(second);
  expect(sound.isPlaying()).toBe(false);

  // The lights, which listen to the main output for as long as they are on.
  sound.onHealth(running(true));
  expect(sound.isPlaying()).toBe(true);
  isHeld = true;
  expect(sound.isPlaying()).toBe(false);
  audible = [true];
  expect(sound.isPlaying()).toBe(true);
});

it('tells when a player closes, and not when it only pauses', () => {
  const quiet = jest.fn();
  const sound = createSoundNow(quiet);
  sound.onMedia(media({ isPlaying: true }));
  sound.onMedia(media({}));
  expect(quiet).not.toHaveBeenCalled();
  sound.onMedia(media({ isPlaying: true }));
  sound.onMedia(undefined);
  expect(quiet).toHaveBeenCalledTimes(1);
});

it('counts work until the last of it ends, and waits for what follows at once', async () => {
  const over = jest.fn();
  onWorkOver(over);
  const first = beginWork();
  const second = beginWork();
  first();
  first();
  await turn();
  expect(isWorkUnderway()).toBe(true);
  expect(over).not.toHaveBeenCalled();

  // One ends and the next begins in the same breath: not over.
  second();
  const third = beginWork();
  await turn();
  expect(over).not.toHaveBeenCalled();
  // Nor while somebody else still says so.
  let isBusy = true;
  const forget = watchWork(() => isBusy);
  third();
  await turn();
  expect(over).not.toHaveBeenCalled();
  isBusy = false;
  noteWorkOver();
  await turn();
  expect(over).toHaveBeenCalledTimes(1);
  forget();
});
