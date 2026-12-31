/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The question on the desktop (`main/awayCard.ts`): drawn with the window's
 * words and the real figure, placed at the foot of FluidEQ's screen once the
 * page says how tall it came out, never taking the keyboard, and gone on its
 * answer or when the window takes the question back.
 */

import type { BrowserWindow } from 'electron';
import {
  OUT_OF_SIGHT_CARD_CHANNEL,
  OUT_OF_SIGHT_CARD_DRAWN_CHANNEL,
  type IOutOfSightCard,
} from '../../../common/outOfSight';

interface IFakeCard {
  options: { focusable?: boolean; show?: boolean; webPreferences?: object };
  heard: Map<string, (event: unknown, ...args: unknown[]) => void>;
  loadFile: jest.Mock;
  setBounds: jest.Mock;
  showInactive: jest.Mock;
  show: jest.Mock;
  close: jest.Mock;
  destroyed: boolean;
}
const mockCards: IFakeCard[] = [];
/** Each place the card asked the system which screen it is on. */
const mockPlacesAsked: unknown[] = [];

jest.mock('electron', () => {
  class FakeWindow {
    destroyed = false;

    heard = new Map<string, (event: unknown, ...args: unknown[]) => void>();

    closed: (() => void)[] = [];

    webContents = {
      ipc: {
        on: (
          channel: string,
          listener: (event: unknown, ...args: unknown[]) => void,
        ) => this.heard.set(channel, listener),
      },
    };

    loadFile = jest.fn(() => Promise.resolve());

    setBounds = jest.fn();

    showInactive = jest.fn();

    show = jest.fn();

    close = jest.fn(() => {
      this.destroyed = true;
      this.closed.forEach((listener) => listener());
    });

    constructor(public options: object) {
      mockCards.push(this as unknown as IFakeCard);
    }

    on(event: string, listener: () => void) {
      if (event === 'closed') {
        this.closed.push(listener);
      }
    }

    isDestroyed() {
      return this.destroyed;
    }
  }
  const display = { workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
  return {
    BrowserWindow: FakeWindow,
    screen: {
      getDisplayMatching: (place: unknown) => {
        mockPlacesAsked.push(place);
        return display;
      },
      getPrimaryDisplay: () => display,
    },
    session: {
      fromPartition: () => ({
        setPermissionRequestHandler: jest.fn(),
        setPermissionCheckHandler: jest.fn(),
      }),
    },
  };
});

// eslint-disable-next-line import/first -- the Electron boundary is installed first
import { createAwayCard, megabytesOf } from '../../../main/awayCard';

const CARD: IOutOfSightCard = {
  player: 'karaoke',
  what: 'Karaoke · FluidEQ is out of sight',
  title: 'The song keeps playing',
  detail: 'The window stays in memory: {mb} MB. Stop the song to free it.',
  keep: 'Keep playing',
  free: 'Stop and free {mb} MB',
  always: 'Don’t ask me again',
  foot: 'Change it any time in the menu.',
  close: 'Close',
};

const app = {
  isDestroyed: () => false,
  isMinimized: () => true,
  getNormalBounds: () => ({ x: 0, y: 0, width: 1280, height: 900 }),
  getBounds: () => ({ x: -32000, y: -32000, width: 160, height: 28 }),
} as unknown as BrowserWindow;

const asking = () => {
  const onAnswer = jest.fn();
  const card = createAwayCard({ appWindow: () => app, onAnswer });
  return { card, onAnswer };
};
/** What the card was opened with, by name. */
const saidTo = (window: IFakeCard) =>
  new URLSearchParams(
    (window.loadFile.mock.calls[0][1] as { search: string }).search,
  );
const last = () => mockCards[mockCards.length - 1];

beforeEach(() => {
  mockCards.length = 0;
  mockPlacesAsked.length = 0;
});

describe('the figure the card names', () => {
  it('is what the page’s process holds as its own, to the nearest ten megabytes', () => {
    const metrics = [
      { pid: 1, memory: { workingSetSize: 90_000, privateBytes: 80_000 } },
      { pid: 2, memory: { workingSetSize: 700_000, privateBytes: 655_360 } },
    ] as Electron.ProcessMetric[];
    expect(megabytesOf(metrics, 2)).toBe(640);
    // Control: another process's is another figure.
    expect(megabytesOf(metrics, 1)).toBe(80);
  });

  it('is what it has in memory where the system does not say what is its own', () => {
    const metrics = [
      { pid: 2, memory: { workingSetSize: 430_080 } },
    ] as Electron.ProcessMetric[];
    expect(megabytesOf(metrics, 2)).toBe(420);
  });

  it('is never nothing: a process that cannot be read is said small, not as zero', () => {
    expect(megabytesOf([], 2)).toBe(10);
  });
});

describe('the question on the desktop', () => {
  it('is drawn with the window’s words, its player and the figure in place', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    const said = saidTo(last());
    expect(said.get('player')).toBe('karaoke');
    expect(said.get('title')).toBe('The song keeps playing');
    expect(said.get('detail')).toBe(
      'The window stays in memory: 420 MB. Stop the song to free it.',
    );
    expect(said.get('free')).toBe('Stop and free 420 MB');
    expect(String(last().loadFile.mock.calls[0][0])).toMatch(
      /away-card\.html$/,
    );
  });

  it('wears the window’s colours, and only what is plainly a colour', () => {
    const { card } = asking();
    card.ask({
      card: CARD,
      megabytes: 420,
      colours: {
        accent: '#00e5cf',
        base: ' rgb(13, 32, 48) ',
        text: 'url(javascript:1)',
        ink: '#000000',
      },
    });
    const said = saidTo(last());
    expect(said.get('accent')).toBe('#00e5cf');
    expect(said.get('base')).toBe('rgb(13, 32, 48)');
    expect(said.has('text')).toBe(false);
    // Not one of the five its page declares.
    expect(said.has('ink')).toBe(false);
  });

  it('never takes the keyboard: made unseen, unfocusable, and shown inactive once laid out', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    const window = last();
    expect(window.options).toMatchObject({ focusable: false, show: false });
    expect(window.showInactive).not.toHaveBeenCalled();

    window.heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.(
      {},
      {
        width: 460,
        height: 186,
      },
    );
    // At the foot of FluidEQ's own screen, its margin clear of both edges.
    expect(window.setBounds).toHaveBeenCalledWith({
      x: 1920 - 460 - 26,
      y: 1040 - 186 - 26,
      width: 460,
      height: 186,
    });
    expect(window.showInactive).toHaveBeenCalledTimes(1);
    expect(window.show).not.toHaveBeenCalled();
  });

  it('does not take a height that is not one', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    last().heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.({}, { height: 90000 });
    expect(last().setBounds).toHaveBeenCalledWith(
      expect.objectContaining({ height: 220 }),
    );
    // Nor one of nothing, or less: a card that tall is no card on the desktop.
    [0, -40].forEach((height) => {
      last().setBounds.mockClear();
      last().heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.({}, { height });
      expect(last().setBounds).toHaveBeenCalledWith(
        expect.objectContaining({ height: 220 }),
      );
    });
  });

  it('keeps its page apart: sandboxed, with no Node, and its bridge its own', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    // The words in it come from the window, and one day from a translation
    // somebody else wrote: nothing it shows may reach the computer.
    expect(last().options.webPreferences).toMatchObject({
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    });
  });

  it('is put on the screen FluidEQ’s window is on, by where it stands when it is not minimised', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    last().heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.({}, { height: 186 });
    // Minimised, its own bounds are Windows' parking place, off every screen.
    expect(mockPlacesAsked).toEqual([{ x: 0, y: 0, width: 1280, height: 900 }]);

    // Control: in the tray it is not minimised, and its bounds are its place.
    mockPlacesAsked.length = 0;
    const hidden = {
      isDestroyed: () => false,
      isMinimized: () => false,
      getNormalBounds: () => ({ x: 9, y: 9, width: 9, height: 9 }),
      getBounds: () => ({ x: 2000, y: 100, width: 1280, height: 900 }),
    } as unknown as BrowserWindow;
    const other = createAwayCard({
      appWindow: () => hidden,
      onAnswer: jest.fn(),
    });
    other.ask({ card: CARD, megabytes: 420 });
    last().heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.({}, { height: 186 });
    expect(mockPlacesAsked).toEqual([
      { x: 2000, y: 100, width: 1280, height: 900 },
    ]);
  });

  it('closes on its answer and says which player it was about', () => {
    const { card, onAnswer } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    const window = last();
    // Anything but one of the two keys is no answer.
    window.heard.get(OUT_OF_SIGHT_CARD_CHANNEL)?.({}, 'ask');
    expect(onAnswer).not.toHaveBeenCalled();
    expect(window.close).not.toHaveBeenCalled();

    window.heard.get(OUT_OF_SIGHT_CARD_CHANNEL)?.({}, 'free');
    expect(onAnswer.mock.calls).toEqual([['karaoke', 'free', false]]);
    expect(window.close).toHaveBeenCalledTimes(1);
    // Pressed twice before it had gone: answered once.
    window.heard.get(OUT_OF_SIGHT_CARD_CHANNEL)?.({}, 'keep');
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('says that the answer is for good only with its box ticked', () => {
    const { card, onAnswer } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    last().heard.get(OUT_OF_SIGHT_CARD_CHANNEL)?.({}, 'keep', true);
    expect(onAnswer.mock.calls).toEqual([['karaoke', 'keep', true]]);
  });

  it('closed by its X keeps it playing this time, whatever its box says', () => {
    const { card, onAnswer } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    last().heard.get(OUT_OF_SIGHT_CARD_CHANNEL)?.({}, 'closed', true);
    expect(last().close).toHaveBeenCalledTimes(1);
    expect(onAnswer.mock.calls).toEqual([['karaoke', 'keep', false]]);
  });

  it('is taken away unanswered when the window takes the question back', () => {
    const { card, onAnswer } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    card.close();
    expect(last().close).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
    // Nothing left to take away.
    card.close();
    expect(last().close).toHaveBeenCalledTimes(1);
  });

  it('asks one question at a time: a newer one takes the older one’s place', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    card.ask({ card: { ...CARD, player: 'video' }, megabytes: 640 });
    expect(mockCards).toHaveLength(2);
    expect(mockCards[0].close).toHaveBeenCalledTimes(1);
    expect(mockCards[1].close).not.toHaveBeenCalled();
  });

  it('lays out and shows only the card that is the open one', () => {
    const { card } = asking();
    card.ask({ card: CARD, megabytes: 420 });
    card.ask({ card: { ...CARD, player: 'video' }, megabytes: 640 });
    const [older, newer] = mockCards;
    // Told to close and not gone yet, as a real window is for a moment: its
    // page says it is drawn only now.
    older.destroyed = false;
    older.heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.({}, { height: 186 });
    expect(older.setBounds).not.toHaveBeenCalled();
    expect(older.showInactive).not.toHaveBeenCalled();
    // Control: the open one is.
    newer.heard.get(OUT_OF_SIGHT_CARD_DRAWN_CHANNEL)?.({}, { height: 186 });
    expect(newer.showInactive).toHaveBeenCalledTimes(1);
  });
});
