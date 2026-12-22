/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The page's half of what a theme stands round the compact player: what it
 * tells main to draw, and how bright the light in the crown is. The drawing is
 * main's (`outsideOrnaments.test.ts`).
 */

import { act, render } from '@testing-library/react';
import { LiveAudioPicture } from 'renderer/audio/LiveAudioContext';
import { createLiveFrameStore } from 'renderer/audio/liveFrameStore';
import WindowOrnaments from 'renderer/ornaments/WindowOrnaments';
import PlayerCrownLight, {
  crownLightOf,
} from 'renderer/player/PlayerCrownLight';
import { piecesFor, setPlayerPieces } from 'renderer/store/playerPieces';
import drawThemeOrnaments from 'renderer/store/wornOrnaments';
import { packOf, themeFile } from '../../../utils/lookPackKit';

const PLAYER = {
  crown: { picture: 'grain', light: 'screw', height: 56, past: 22 },
  plinth: { picture: 'screw', height: 44 },
};
const THEME = packOf(themeFile({ player: PLAYER }));

const wearOutsideOrnaments = jest.fn();
const lightPlayerCrown = jest.fn();
const onSystem = (platform: string) => {
  window.electron = {
    platform,
    ipcRenderer: { wearOutsideOrnaments, lightPlayerCrown },
  } as unknown as typeof window.electron;
};

/** The frames asked for, run one after another at 60 a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const runFrame = () => {
  const due = frames;
  frames = [];
  now += 1000 / 60;
  due.forEach((frame) => frame(now));
};
const runFrames = (count: number) =>
  act(() => Array.from({ length: count }).forEach(runFrame));

beforeEach(() => {
  jest.clearAllMocks();
  frames = [];
  now = 0;
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((frame) => frames.push(frame));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
  onSystem('win32');
});

afterEach(() => {
  setPlayerPieces(true);
  act(() => drawThemeOrnaments(undefined));
  jest.restoreAllMocks();
});

const level = (averageDb: number) => ({
  levelDb: averageDb + 10,
  peakDb: averageDb + 12,
  isClipping: false,
  averageDb,
});

describe('what main is told to stand round the player', () => {
  const told = () => wearOutsideOrnaments.mock.lastCall?.[0];

  it('is the theme’s pieces with their own pictures and no others', () => {
    render(<WindowOrnaments />);
    act(() => drawThemeOrnaments(THEME, piecesFor(THEME)));
    expect(told().player).toEqual(PLAYER);
    expect(Object.keys(told().playerPictures).sort()).toEqual([
      'grain',
      'screw',
    ]);
    expect(told().ornaments).toEqual([]);
  });

  it('is nothing once the listener takes them off, or off Windows', () => {
    expect(piecesFor(THEME)).toBe(THEME);
    setPlayerPieces(false);
    expect(piecesFor(THEME)).toBeUndefined();
    setPlayerPieces(true);
    onSystem('darwin');
    expect(piecesFor(THEME)).toBeUndefined();
  });

  it('stands beside another pack’s lights, as at Christmas', () => {
    const lights = packOf(
      themeFile({
        ornaments: [
          { place: 'outside-top', picture: 'grain', width: 40, height: 20 },
        ],
      }),
    );
    render(<WindowOrnaments />);
    act(() => drawThemeOrnaments(lights, THEME));
    expect(told().ornaments).toHaveLength(1);
    expect(told().player).toEqual(PLAYER);
  });
});

describe('the light in the crown', () => {
  it('is out in silence, full at a loud record, and between in between', () => {
    expect(crownLightOf([])).toBe(0);
    expect(crownLightOf([level(-60)])).toBe(0);
    expect(crownLightOf([level(-8)])).toBe(1);
    expect(crownLightOf([level(-28)])).toBeCloseTo(0.5);
    // The louder channel's, not the last one's.
    expect(crownLightOf([level(-28), level(-60)])).toBeCloseTo(0.5);
  });

  const play = (theme = THEME) => {
    const store = createLiveFrameStore({
      graphPoints: [],
      isClipping: false,
      outputLevels: [],
      points: [],
      waveform: [],
    });
    act(() => drawThemeOrnaments(theme, theme));
    const view = render(
      <LiveAudioPicture frames={store}>
        <PlayerCrownLight />
      </LiveAudioPicture>,
    );
    return { store, view };
  };
  const sent = () => lightPlayerCrown.mock.calls.map(([at]) => at as number);

  it('comes up with the music, a step at a time, and goes out with it', () => {
    const { store } = play();
    act(() => store.publish({ outputLevels: [level(-8)] }));
    runFrames(90);
    const rise = sent();
    expect(rise.length).toBeGreaterThan(5);
    expect(rise).toEqual([...rise].sort((a, b) => a - b));
    expect(rise[rise.length - 1]).toBe(1);
    act(() => store.publish({ outputLevels: [level(-60)] }));
    runFrames(400);
    expect(sent().pop()).toBe(0);
    // Arrived, it asks for no more frames.
    expect(frames).toHaveLength(0);
  });

  it('goes out when the player goes', () => {
    const { store, view } = play();
    act(() => store.publish({ outputLevels: [level(-8)] }));
    runFrames(90);
    view.unmount();
    expect(sent().pop()).toBe(0);
  });

  it('listens to nothing under a crown with no light', () => {
    const { crown } = PLAYER;
    const { store } = play(
      packOf(themeFile({ player: { crown: { ...crown, light: undefined } } })),
    );
    act(() => store.publish({ outputLevels: [level(-8)] }));
    runFrames(10);
    expect(lightPlayerCrown).not.toHaveBeenCalled();
  });
});
