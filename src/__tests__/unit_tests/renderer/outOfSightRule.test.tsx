/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A video or a Karaoke song playing as the window is put away
 * (`shell/OutOfSightRule.tsx`): kept, stopped, or asked about on the desktop,
 * by what its listener chose; and never stopped while nobody has answered.
 */

import { act, render } from '@testing-library/react';
import {
  OUT_OF_SIGHT_ANSWER_CHANNEL,
  OUT_OF_SIGHT_ASK_CHANNEL,
  OUT_OF_SIGHT_CLOSE_CHANNEL,
  type IOutOfSightCard,
} from 'common/outOfSight';
import OutOfSightRule from 'renderer/shell/OutOfSightRule';
import { readOutOfSight, setOutOfSight } from 'renderer/utils/outOfSight';

/** Who is at work, and still is between one song and the next. */
let mockOwner: string | undefined;
let mockIsAway = false;
const mockStop = jest.fn();

jest.mock('renderer/audio/playersAtWork', () => ({
  __esModule: true,
  default: () => ({
    library: mockOwner === 'library',
    karaoke: mockOwner === 'karaoke',
    media: mockOwner === 'media',
  }),
}));
jest.mock('renderer/audio/playbackOwner', () => ({
  stopAllPlayback: () => mockStop(),
}));
jest.mock('renderer/shell/windowAway', () => ({
  useWindowPutAway: () => mockIsAway,
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    // The key and what it was given, so a sentence's own figure shows; and
    // "said" around a key with nothing given, so words put through the
    // translator are told from a key handed on as it is.
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key} ${JSON.stringify(values)}` : `said(${key})`,
  }),
}));

const sent: [channel: string, args: unknown[]][] = [];
let fromMain: ((...args: unknown[]) => void) | undefined;
const stopListening = jest.fn();

const asked = () =>
  sent
    .filter(([channel]) => channel === OUT_OF_SIGHT_ASK_CHANNEL)
    .map(([, [card]]) => card as IOutOfSightCard);
const takenBack = () =>
  sent.filter(([channel]) => channel === OUT_OF_SIGHT_CLOSE_CHANNEL).length;
/** The rule, drawn again after a change to what it reads. */
const rule = () => {
  const { rerender, unmount } = render(<OutOfSightRule />);
  return {
    after: (change: () => void) => {
      act(() => {
        change();
        rerender(<OutOfSightRule />);
      });
    },
    unmount,
  };
};

beforeEach(() => {
  mockOwner = undefined;
  mockIsAway = false;
  mockStop.mockClear();
  sent.length = 0;
  fromMain = undefined;
  stopListening.mockClear();
  act(() => {
    setOutOfSight('video', 'ask');
    setOutOfSight('karaoke', 'ask');
  });
  Object.assign(window, {
    electron: {
      ipcRenderer: {
        sendMessage: (channel: string, args: unknown[]) =>
          sent.push([channel, args]),
        on: (channel: string, listener: (...args: unknown[]) => void) => {
          if (channel === OUT_OF_SIGHT_ANSWER_CHANNEL) {
            fromMain = listener;
          }
          return stopListening;
        },
      },
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(window, 'electron');
});

it('asks on the desktop when the window is put away with a video playing, and stops nothing', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'media';
  });
  // In front of its listener there is nothing to ask.
  expect(asked()).toEqual([]);

  after(() => {
    mockIsAway = true;
  });
  expect(asked()).toHaveLength(1);
  expect(asked()[0].player).toBe('video');
  // Its own tab's name, in the listener's words and not the key of them,
  // and the place main puts the figure in.
  expect(asked()[0].what).toContain('"name":"said(tabs.media)"');
  expect(asked()[0].detail).toContain('outOfSight.card.video.detail');
  expect(asked()[0].free).toContain('"mb":"{mb}"');
  expect(mockStop).not.toHaveBeenCalled();
});

it('asks about a Karaoke song in its own words', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'karaoke';
    mockIsAway = true;
  });
  expect(asked()[0].player).toBe('karaoke');
  expect(asked()[0].title).toBe('said(outOfSight.card.karaoke.title)');
});

it('asks nothing about what is not the window’s own to stop', () => {
  const { after } = rule();
  after(() => {
    mockIsAway = true;
  });
  ['library', 'system', 'remote', undefined].forEach((owner) => {
    after(() => {
      mockOwner = owner;
    });
  });
  expect(asked()).toEqual([]);
  expect(mockStop).not.toHaveBeenCalled();
});

it('takes an answer for this time only, and asks again the next', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'media';
    mockIsAway = true;
  });
  act(() => fromMain?.('video', 'keep', false));
  expect(readOutOfSight().video).toBe('ask');
  expect(mockStop).not.toHaveBeenCalled();
  // Another video in the same time away is the same answer still.
  after(() => {
    mockOwner = undefined;
  });
  after(() => {
    mockOwner = 'media';
  });
  expect(asked()).toHaveLength(1);

  after(() => {
    mockIsAway = false;
  });
  after(() => {
    mockIsAway = true;
  });
  expect(asked()).toHaveLength(2);
  act(() => fromMain?.('video', 'free', false));
  expect(mockStop).toHaveBeenCalledTimes(1);
  expect(readOutOfSight().video).toBe('ask');
});

it('keeps an answer given for good as the choice and stops the song for "free"', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'media';
    mockIsAway = true;
  });
  act(() => fromMain?.('video', 'free', true));
  expect(readOutOfSight().video).toBe('free');
  expect(mockStop).toHaveBeenCalledTimes(1);
  // The other player's choice is its own.
  expect(readOutOfSight().karaoke).toBe('ask');

  // The next time: stopped, and no question.
  after(() => {
    mockIsAway = false;
  });
  after(() => {
    mockIsAway = true;
  });
  expect(asked()).toHaveLength(1);
  expect(mockStop).toHaveBeenCalledTimes(2);
});

it('keeps it playing for "keep" given for good, and never asks again', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'karaoke';
    mockIsAway = true;
  });
  act(() => fromMain?.('karaoke', 'keep', true));
  expect(readOutOfSight().karaoke).toBe('keep');
  after(() => {
    mockIsAway = false;
  });
  after(() => {
    mockIsAway = true;
  });
  expect(asked()).toHaveLength(1);
  expect(mockStop).not.toHaveBeenCalled();
});

it('takes the question back when it stops being one, and asks again the next time', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'media';
    mockIsAway = true;
  });
  expect(takenBack()).toBe(0);
  // Opened again before anybody answered.
  after(() => {
    mockIsAway = false;
  });
  expect(takenBack()).toBe(1);
  expect(readOutOfSight().video).toBe('ask');

  after(() => {
    mockIsAway = true;
  });
  expect(asked()).toHaveLength(2);
  // The song over, with the window still away.
  after(() => {
    mockOwner = undefined;
  });
  expect(takenBack()).toBe(2);
  expect(mockStop).not.toHaveBeenCalled();
});

it('stops listening for the answer when it goes', () => {
  const { unmount } = rule();
  expect(stopListening).not.toHaveBeenCalled();
  unmount();
  expect(stopListening).toHaveBeenCalledTimes(1);
});

it('takes no answer that is not one', () => {
  const { after } = rule();
  after(() => {
    mockOwner = 'media';
    mockIsAway = true;
  });
  act(() => fromMain?.('library', 'free', true));
  act(() => fromMain?.('video', 'ask', true));
  act(() => fromMain?.('video'));
  expect(readOutOfSight()).toEqual({ video: 'ask', karaoke: 'ask' });
  expect(mockStop).not.toHaveBeenCalled();
});
