/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Where the compact player says its own things stand, by the window's names
 * for them, and when it says so again: the theme's drawing of the window is
 * drawn from this behind the player.
 */

import {
  UNDER_THE_COVER,
  watchPlayer,
  type IPlayerReading,
} from 'renderer/player/playerPlaces';

const PLAYER = `
  <div class="player-title"><button class="player-title__mark"></button></div>
  <div class="player-hero"><span class="player-hero__art"></span></div>
  <div class="player-dock">
    <span class="seek-wave is-drawn"><input class="player-range--seek" max="230000"></span>
    <button class="player-dock__play"></button>
    <input class="player-range--volume" style="--fill: 40%" max="1" step="0.01" value="0.4">
  </div>
  <div class="player-eq__keys"></div>
  <div class="player-sound__drawer"></div>
  <section class="player-shelf"></section>
  <div class="player-foot"></div>`;

const PLACES: Record<string, number[]> = {
  '.player-title': [0, 0, 480, 38],
  '.player-dock': [0, 218, 480, 129],
  '.seek-wave': [64, 225, 348, 22],
  '.player-range--seek': [64, 225, 348, 22],
  '.player-dock__play': [215, 250, 50, 50],
  '.player-range--volume': [50, 313, 157, 16],
  '.player-eq__keys': [0, 347, 480, 52],
  '.player-sound__drawer': [0, 399, 480, 287],
  '.player-shelf': [0, 686, 480, 184],
  '.player-foot': [0, 870, 480, 30],
};

const box = (element: Element, [x, y, width, height]: number[]) => {
  const rect = { x, y, width, height, bottom: y + height } as DOMRect;
  jest.spyOn(element, 'getBoundingClientRect').mockReturnValue(rect);
  jest
    .spyOn(element, 'getClientRects')
    .mockReturnValue((width > 0 ? [rect] : []) as unknown as DOMRectList);
};

let resized: () => void = () => undefined;
const said: IPlayerReading[] = [];
let forget: () => void = () => undefined;
let root: HTMLElement;

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
/** A change is heard at the end of the turn and read in the frame after it. */
const heard = async () => {
  await Promise.resolve();
  await nextFrame();
  await nextFrame();
};

beforeEach(() => {
  Object.assign(globalThis, {
    // jsdom lays nothing out, and has nobody to say that a box changed.
    ResizeObserver: function ResizeObserver(tell: () => void) {
      resized = tell;
      const deaf = () => undefined;
      return { observe: deaf, unobserve: deaf, disconnect: deaf };
    },
  });
  root = document.createElement('div');
  root.className = 'mini-player';
  root.innerHTML = PLAYER;
  document.body.append(root);
  Object.entries(PLACES).forEach(([mark, place]) =>
    root.querySelectorAll(mark).forEach((one) => box(one, place)),
  );
  said.length = 0;
  forget = watchPlayer(root, (reading) => said.push(reading));
});

afterEach(() => {
  forget();
  root.remove();
  jest.restoreAllMocks();
});

const last = () => said[said.length - 1];

describe('what the player says of itself', () => {
  it('names its parts as the window names its zones, at once', () => {
    expect(said).toHaveLength(1);
    const { places, end, strip } = last();
    expect(places.zones).toEqual({
      title: { x: 0, y: 0, w: 480, h: 38 },
      player: {
        x: 0,
        y: 218 - UNDER_THE_COVER,
        w: 480,
        h: 129 + UNDER_THE_COVER,
      },
      bar: { x: 0, y: 347, w: 480, h: 52 },
      centre: { x: 0, y: 399, w: 480, h: 287 },
      list: { x: 0, y: 686, w: 480, h: 184 },
    });
    expect(end).toEqual({ x: 0, y: 870, w: 480, h: 30 });
    expect(strip).toBeUndefined();
  });

  it('tells a theme what it draws the song and the volume from', () => {
    const { places } = last();
    expect(places.page).toBe('player');
    expect(places.seconds).toBe(230);
    expect(places.loud).toBeCloseTo(0.4);
    expect(places.wave).toEqual({ x: 64, y: 225, w: 348, h: 22 });
    expect(places.volume).toEqual({ x: 50, y: 313, w: 157, h: 16 });
  });

  it('has no wave to stand a scale under until the song’s is drawn', async () => {
    root.querySelector('.seek-wave')?.classList.remove('is-drawn');
    await heard();
    expect(last().places.wave).toBeUndefined();
    expect(last().places.seek).toBeDefined();
  });
});

describe('when it says so again', () => {
  it('does as the volume moves', async () => {
    const volume = root.querySelector<HTMLInputElement>(
      '.player-range--volume',
    );
    expect(volume).not.toBeNull();
    if (volume) {
      volume.value = '0.8';
      volume.style.setProperty('--fill', '80%');
    }
    await heard();
    expect(said).toHaveLength(2);
    expect(last().places.loud).toBeCloseTo(0.8);
  });

  it('does as the sound is folded away', async () => {
    root.querySelector('.player-sound__drawer')?.remove();
    await heard();
    expect(last().places.zones.centre).toBeUndefined();
  });

  it('says nothing as the song goes on, nor of a box that is where it was', async () => {
    root
      .querySelector<HTMLElement>('.player-range--seek')
      ?.style.setProperty('--fill', '12%');
    await heard();
    resized();
    await heard();
    expect(said).toHaveLength(1);
  });
});

/**
 * A laptop of 768 lines with the sound and the queue both open: the body
 * scrolls, and on 2026-12-24 the panels and the volume's drawing stayed where
 * they were while the keys went up under them.
 */
describe('on a screen too low for all that is open', () => {
  const GONE = 60;
  let body: HTMLElement;

  beforeEach(() => {
    forget();
    body = document.createElement('div');
    body.className = 'player-body';
    root
      .querySelectorAll(
        '.player-hero, .player-dock, .player-eq__keys, .player-sound__drawer, .player-shelf',
      )
      .forEach((part) => body.append(part));
    root.querySelector('.player-title')?.after(body);
    box(body, [0, 38, 472, 604]);
    // Everything in it stands as much higher as it is scrolled.
    Object.entries(PLACES).forEach(([mark, [x, y, w, h]]) =>
      body
        .querySelectorAll(mark)
        .forEach((one) => box(one, [x, y - GONE, w, h])),
    );
    body.scrollTop = GONE;
    said.length = 0;
    forget = watchPlayer(root, (reading) => said.push(reading));
  });

  it('says what scrolls, and everything in it as it stands unscrolled', () => {
    const { places, scroll, end } = last();
    expect(scroll).toEqual({ element: body, top: 38, height: 870 - 38 });
    expect(places.zones.title?.y).toBe(0);
    expect(places.zones.bar?.y).toBe(347);
    expect(places.zones.list?.y).toBe(686);
    expect(places.volume?.y).toBe(313);
    expect(places.wave?.y).toBe(225);
    expect(places.size.H).toBe(870);
    expect(end?.y).toBe(870);
  });

  it('says nothing as it is scrolled on', async () => {
    Object.entries(PLACES).forEach(([mark, [x, y, w, h]]) =>
      body.querySelectorAll(mark).forEach((one) => box(one, [x, y - 20, w, h])),
    );
    body.scrollTop = 20;
    resized();
    await heard();
    expect(said).toHaveLength(1);
  });

  it('has nothing to scroll once all of it fits', async () => {
    Object.entries(PLACES).forEach(([mark, place]) =>
      body.querySelectorAll(mark).forEach((one) => box(one, place)),
    );
    body.scrollTop = 0;
    box(body, [0, 38, 480, 832]);
    resized();
    await heard();
    expect(last().scroll).toBeUndefined();
    expect(last().places.zones.list?.y).toBe(686);
  });
});
