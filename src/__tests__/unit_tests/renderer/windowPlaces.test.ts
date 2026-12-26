/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Where the window's zones are said to stand. Each of these was drawn in the
 * wrong place once: a hidden page's list taken for the one in sight, a bar with
 * no height in a theme without a frame, a song's scale 20px under its line.
 */

import { partPage } from 'renderer/shell/windowGeometry';
import { watchWindow, type IWindowReading } from 'renderer/shell/windowPlaces';

const PAGE = { x: 135, y: 64, w: 1192, h: 642 };

describe('a page’s pane, parted', () => {
  it('runs its bar from side to side, with the list and the centre under it', () => {
    expect(
      partPage(
        PAGE,
        { x: 372, y: 65, w: 954, h: 48 },
        { x: 136, y: 65, w: 236, h: 640 },
      ),
    ).toEqual({
      bar: { x: 135, y: 64, w: 1192, h: 49 },
      list: { x: 135, y: 113, w: 237, h: 593 },
      centre: { x: 372, y: 113, w: 955, h: 593 },
    });
  });

  it('gives a column beside the bar its own part, from top to foot', () => {
    const parts = partPage(PAGE, { x: 372, y: 65, w: 650, h: 48 }, undefined);
    expect(parts.bar).toEqual({ x: 135, y: 64, w: 887, h: 49 });
    expect(parts.queue).toEqual({ x: 1022, y: 64, w: 305, h: 642 });
  });

  it('is all centre where it has neither', () => {
    expect(partPage(PAGE, undefined, undefined)).toEqual({ centre: PAGE });
  });

  it('starts its list at the top where it has no bar', () => {
    expect(
      partPage(PAGE, undefined, { x: 136, y: 65, w: 236, h: 640 }).list,
    ).toEqual({ x: 135, y: 64, w: 237, h: 642 });
  });
});

describe('what the window says of itself', () => {
  const box = (element: Element, [x, y, width, height]: number[]) => {
    const rect = { x, y, width, height, bottom: y + height } as DOMRect;
    jest.spyOn(element, 'getBoundingClientRect').mockReturnValue(rect);
    jest
      .spyOn(element, 'getClientRects')
      .mockReturnValue((width > 0 ? [rect] : []) as unknown as DOMRectList);
  };
  const add = (markup: string, places: Record<string, number[]>) => {
    document.body.innerHTML = markup;
    Object.entries(places).forEach(([mark, place]) =>
      document.querySelectorAll(mark).forEach((one) => box(one, place)),
    );
  };
  const read = () => {
    let said: IWindowReading | undefined;
    const forget = watchWindow((reading) => {
      said = reading;
    });
    forget();
    return said;
  };
  const readOnce = () => read()?.places;
  const readList = () => read()?.list?.places;

  beforeAll(() => {
    // jsdom lays nothing out, and has nobody to say that a box changed.
    const deaf = () => undefined;
    Object.assign(globalThis, {
      ResizeObserver: function ResizeObserver() {
        return { observe: deaf, unobserve: deaf, disconnect: deaf };
      },
    });
  });

  afterEach(() => {
    document.body.innerHTML = '';
    jest.restoreAllMocks();
  });

  it('gives a page with no bar of its own its row, with the list folded', () => {
    add(
      '<div class="library-workspace"><div class="studio-rail"><div class="studio-rail__head"></div></div><div class="library-main"></div></div>',
      {
        '.studio-rail__head': [0, 0, 0, 0],
        '.library-main': [192, 65, 792, 610],
      },
    );
    expect(readOnce()?.bar).toEqual({ x: 192, y: 65, w: 792, h: 48 });
  });

  it('takes the page in sight, and not one left open behind it', () => {
    add(
      '<div class="remote-audio__bar"></div><div class="dsp-studio__bar"></div>',
      {
        '.remote-audio__bar': [0, 0, 0, 0],
        '.dsp-studio__bar': [135, 65, 1190, 47],
      },
    );
    expect(readOnce()?.bar).toEqual({ x: 135, y: 65, w: 1190, h: 47 });
  });

  const songBar = (wave: string) =>
    add(
      `<div class="now-playing-bar"><span class="${wave}"><input class="now-playing-bar__seek" max="230000"></span></div>`,
      {
        '.now-playing-bar': [0, 716, 1366, 52],
        '.seek-wave': [646, 722, 260, 40],
        '.now-playing-bar__seek': [646, 722, 260, 40],
      },
    );

  it('has a place for the song’s wave only while one is drawn', () => {
    songBar('seek-wave is-drawn');
    expect(readOnce()?.wave).toEqual({ x: 646, y: 722, w: 260, h: 40 });
    songBar('seek-wave');
    const places = readOnce();
    expect(places?.wave).toBeUndefined();
    expect(places?.seek).toEqual({ x: 646, y: 722, w: 260, h: 40 });
    expect(places?.seconds).toBe(230);
  });

  it('says how far up the volume is', () => {
    add(
      '<div class="now-playing-bar"><input type="range" class="now-playing-bar__volume-slider" max="100" value="54"></div>',
      { '.now-playing-bar__volume-slider': [1183, 734, 102, 16] },
    );
    expect(readOnce()?.volume).toEqual({ x: 1183, y: 734, w: 102, h: 16 });
    expect(readOnce()?.loud).toBe(0.54);
  });

  it('says where a page stands as it opens, and not in the next frame', async () => {
    const waiting = jest.spyOn(window, 'requestAnimationFrame');
    const bar = { '.dsp-studio__bar': [135, 65, 1190, 47] };
    add('<div class="dsp-studio__bar"></div>', bar);
    document.documentElement.dataset.page = 'dsp';
    const said: IWindowReading[] = [];
    const forget = watchWindow((reading) => said.push(reading));
    await Promise.resolve();
    said.length = 0;
    waiting.mockClear();

    add('<div class="library-main"></div>', {
      '.library-main': [240, 65, 1085, 600],
    });
    document.documentElement.dataset.page = 'library';
    // Its attribute has been heard: no frame has gone by.
    await Promise.resolve();
    expect(said).toHaveLength(1);
    expect(said[0].places.page).toBe('library');
    expect(said[0].places.bar).toEqual({ x: 240, y: 65, w: 1085, h: 48 });

    // What else may have moved is for the frame, as it was.
    document.documentElement.dataset.windowInk = 'dark';
    await Promise.resolve();
    expect(said).toHaveLength(1);
    expect(waiting).toHaveBeenCalled();
    forget();
    delete document.documentElement.dataset.page;
    delete document.documentElement.dataset.windowInk;
  });

  it('says of each filter whether it is on and which one is open', () => {
    add(
      `<div class="studio-rail__body">
        <div class="dsp-rail-row"></div>
        <div class="dsp-rail-row is-active is-off"></div>
      </div>`,
      {
        '.studio-rail__body': [100, 50, 200, 600],
        '.dsp-rail-row': [110, 80, 180, 30],
      },
    );
    // A list's rows are read by what they are laid out to, scrolled or not.
    document
      .querySelectorAll('.dsp-rail-row')
      .forEach((row) =>
        Object.defineProperty(row, 'offsetHeight', { value: 30 }),
      );
    expect(readList()?.rows.map(({ isOn, isOpen }) => [isOn, isOpen])).toEqual([
      [true, false],
      [false, true],
    ]);
  });

  it('says where a page with no music and one with no game have their picture', () => {
    add(
      `<div class="library-empty__art gallery-empty__art"></div>
      <div class="library-empty__art records"></div>
      <svg class="games-empty__art"></svg>`,
      {
        '.gallery-empty__art': [10, 10, 168, 128],
        '.records': [600, 200, 168, 128],
        '.games-empty__art': [620, 220, 168, 101],
      },
    );
    // Not the empty page of Plus, which wears the Library's clothes.
    expect(readOnce()?.records).toEqual({ x: 600, y: 200, w: 168, h: 128 });
    expect(readOnce()?.pad).toEqual({ x: 620, y: 220, w: 168, h: 101 });
  });
});
