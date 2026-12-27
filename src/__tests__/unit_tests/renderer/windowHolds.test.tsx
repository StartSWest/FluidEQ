/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The page's holds on its window (`useWindowHold.ts`, `WindowHolds.tsx`):
 * what main is told keeps the page of a window put away, and when. One case
 * for each piece of work that goes on by itself in the window: with it in use
 * the page is held, and the same case shows it let go once it ends.
 */
import { act, render, waitFor } from '@testing-library/react';
import {
  WINDOW_HOLD_ASK_CHANNEL,
  WINDOW_HOLD_CHANNEL,
} from '../../../common/windowHold';
import {
  announceWindowHolds,
  holdWindow,
  resetWindowHolds,
  sayWindowHoldsAgain,
  useWindowHold,
} from '../../../renderer/shell/useWindowHold';
import WindowHolds from '../../../renderer/shell/WindowHolds';
import useMakerJobControls from '../../../renderer/karaoke/useMakerJobControls';

let mockOwner: string | undefined;
let mockSaid: Record<
  string,
  { isPlaying?: boolean; retainWhenHidden?: boolean }
> = {};
let mockSmartEqOn = false;
let mockPlaysAlone = false;
let mockIsTakingOver = false;
let mockChatWork: string | undefined;
let mockSmartPhase: string | undefined;
let mockIsLoading = false;

jest.mock('../../../renderer/audio/playbackOwner', () => ({
  usePlaybackOwner: () => mockOwner,
}));
jest.mock('../../../renderer/audio/transportSource', () => ({
  useTransportIdentitySources: () => mockSaid,
}));
jest.mock('../../../renderer/library/player/useLibraryPlaysOn', () => ({
  useLibraryPlaysAlone: () => mockPlaysAlone,
}));
jest.mock('../../../renderer/dsp/takeOver', () => ({
  useIsTakingOver: () => mockIsTakingOver,
}));
jest.mock('../../../renderer/utils/continuousEq', () => ({
  useContinuousEq: () => mockSmartEqOn,
}));
jest.mock('../../../renderer/studio/chat/studioChatStore', () => ({
  useStudioChatWorkOf: () => mockChatWork,
}));
jest.mock('../../../renderer/soundChat/smartEqStore', () => ({
  useSmartEq: () => ({
    run: mockSmartPhase ? { phase: mockSmartPhase } : undefined,
  }),
}));
jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  useFluidEqShell: () => ({ isLoading: mockIsLoading }),
}));
// Main's word that the window is put away, said by hand.
let mockSayAway: ((isAway: boolean) => void) | undefined;
jest.mock('../../../renderer/shell/windowAway', () => ({
  watchWindowPutAway: (listener: (isAway: boolean) => void) => {
    mockSayAway = listener;
    return () => {
      mockSayAway = undefined;
    };
  },
}));

const originalElectron = window.electron;
let heardFromMain: Record<string, (...args: unknown[]) => void> = {};
const sendMessage = jest.fn();

/** What the page told main, in order: the hold reports only. */
const told = () =>
  sendMessage.mock.calls
    .filter(([channel]) => channel === WINDOW_HOLD_CHANNEL)
    .map(([, [holds]]) => holds as string[]);

/** The microtask the holds are told in. */
const settle = () => act(() => Promise.resolve());

beforeEach(() => {
  resetWindowHolds();
  sendMessage.mockReset();
  mockOwner = undefined;
  mockSaid = {};
  heardFromMain = {};
  mockSmartEqOn = false;
  mockPlaysAlone = false;
  mockIsTakingOver = false;
  mockChatWork = undefined;
  mockSmartPhase = undefined;
  mockIsLoading = false;
  window.electron = {
    ipcRenderer: {
      sendMessage,
      on: (channel: string, listener: (...args: unknown[]) => void) => {
        heardFromMain[channel] = listener;
        return () => undefined;
      },
    },
  } as unknown as typeof window.electron;
});

afterEach(() => {
  window.electron = originalElectron;
});

describe('the register', () => {
  it('says nothing before the page’s first word, then the whole set', async () => {
    holdWindow('maker');
    await settle();
    expect(told()).toEqual([]);

    announceWindowHolds();
    await settle();
    expect(told()).toEqual([['maker']]);
  });

  it('says its holds again when asked, changed or not, and never ahead of its first word', async () => {
    sayWindowHoldsAgain();
    await settle();
    // Its first word, when it comes, is the one main waits for.
    expect(told()).toEqual([]);
    announceWindowHolds();
    await settle();
    sayWindowHoldsAgain();
    await settle();
    expect(told()).toEqual([[], []]);
  });

  it('says them once when a change and the asking come in the same turn', async () => {
    announceWindowHolds();
    await settle();
    holdWindow('library');
    sayWindowHoldsAgain();
    await settle();
    expect(told()).toEqual([[], ['library']]);
  });

  it('owes one word for one asking: what changes nothing afterwards says nothing', async () => {
    announceWindowHolds();
    await settle();
    sayWindowHoldsAgain();
    await settle();
    // Held and let go in one turn: the same holds as were last said.
    holdWindow('maker')();
    await settle();
    expect(told()).toEqual([[], []]);
  });

  it('counts: two of a kind hold until both have ended', async () => {
    announceWindowHolds();
    const split = holdWindow('maker');
    const words = holdWindow('maker');
    await settle();
    split();
    split();
    await settle();
    expect(told()).toEqual([['maker']]);
    words();
    await settle();
    expect(told()).toEqual([['maker'], []]);
  });

  it('tells main after everything else the same turn sent', async () => {
    // A hold ends in a cleanup, before the same commit's new effects send
    // what the ending work leaves behind; told first, main could let the page
    // go with that still unsent.
    announceWindowHolds();
    const release = holdWindow('player');
    await settle();
    sendMessage.mockClear();

    release();
    sendMessage('session-saved', []);
    await settle();
    expect(sendMessage.mock.calls.map(([channel]) => channel)).toEqual([
      'session-saved',
      WINDOW_HOLD_CHANNEL,
    ]);
  });

  it('tells a changed set once, however many changes the turn made', async () => {
    announceWindowHolds();
    await settle();
    const one = holdWindow('player');
    one();
    holdWindow('maker');
    await settle();
    expect(told()).toEqual([[], ['maker']]);
  });
});

describe('put away', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  const shown = async () => {
    const view = render(<WindowHolds />);
    await settle();
    return view;
  };
  const away = async (isAway: boolean) => {
    await act(async () => {
      mockSayAway?.(isAway);
    });
    await settle();
  };

  it('says its holds again, though nothing changed: main waits for that word', async () => {
    await shown();
    await away(true);
    expect(told()).toEqual([[], []]);
    // Back, nothing is asked of it.
    await away(false);
    expect(told()).toEqual([[], []]);
  });

  it('holds the window for a dialog left open, until it is back', async () => {
    await shown();
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);
    await away(true);
    expect(told()).toEqual([[], ['busy']]);
    await away(false);
    expect(told()).toEqual([[], ['busy'], []]);
  });

  it('holds it for a reply half written', async () => {
    await shown();
    const reply = document.createElement('textarea');
    document.body.append(reply);
    reply.value = 'I think the bass is';
    reply.dispatchEvent(new Event('input', { bubbles: true }));
    await away(true);
    expect(told()).toEqual([[], ['busy']]);
  });

  it('lets go of what it held for when the page itself goes', async () => {
    const { unmount } = await shown();
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);
    await away(true);
    unmount();
    await settle();
    expect(told()).toEqual([[], ['busy'], []]);
    expect(mockSayAway).toBeUndefined();
  });
});

describe('the window’s own holds', () => {
  /**
   * The holds component with its first word said, and a way to say them
   * again after a change to what it reads.
   */
  const page = async () => {
    const { rerender } = render(<WindowHolds />);
    await settle();
    return async (change: () => void) => {
      change();
      rerender(<WindowHolds />);
      await settle();
    };
  };
  /** What main is told from the first word on, with `on` done and then undone. */
  const toldAround = async (on: () => void, off: () => void) => {
    const after = await page();
    await after(on);
    await after(off);
    return told();
  };

  it('says nothing until the window’s state has arrived', async () => {
    mockIsLoading = true;
    mockOwner = 'library';
    const after = await page();
    // Loading holds the page in main: a first word of "nothing" said here
    // would be said of settings that are not here yet.
    expect(told()).toEqual([]);
    await after(() => {
      mockIsLoading = false;
    });
    expect(told()).toEqual([['library']]);
  });

  it('holds while a web player or Karaoke plays, and not once it is paused', async () => {
    expect(
      await toldAround(
        () => {
          mockOwner = 'karaoke';
        },
        () => {
          // Paused, it keeps its own place and is back at it with the page;
          // and the machine's own player plays without this page.
          mockOwner = 'system';
        },
      ),
    ).toEqual([[], ['player'], []]);
  });

  it('holds while the Library plays: this page drives its queue and host', async () => {
    expect(
      await toldAround(
        () => {
          mockOwner = 'library';
        },
        () => {
          // Paused, nothing plays that the page would stop by going.
          mockOwner = undefined;
        },
      ),
    ).toEqual([[], ['library'], []]);
  });

  // Ivan, 2026-12-27: "ahora las canciones no continúan". The sound is
  // nobody's from the end of a song to the start of the next, and the page
  // was let go in that gap.
  it.each(['library', 'karaoke', 'media'])(
    'holds from one item to the next, with the sound nobody’s: %s',
    async (player) => {
      const hold = player === 'library' ? 'library' : 'player';
      const after = await page();
      await after(() => {
        mockOwner = player;
      });
      await after(() => {
        mockOwner = undefined;
        mockSaid = { [player]: { isPlaying: true, retainWhenHidden: true } };
      });
      await after(() => {
        mockOwner = player;
      });
      // Control: over for good, nothing holds it.
      await after(() => {
        mockOwner = undefined;
        mockSaid = { [player]: { isPlaying: false } };
      });
      expect(told()).toEqual([[], [hold], []]);
    },
  );

  it('answers main once what was asked is done, with the number of the asking', async () => {
    await page();
    // Out of React's test mode: there a change is in place at once, and an
    // answer given too soon could not be told from one given in time.
    const mode = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    mode.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      // What was asked, and main's word right behind it.
      mockOwner = 'library';
      heardFromMain[WINDOW_HOLD_ASK_CHANNEL](4);
      await waitFor(() => expect(told().length).toBeGreaterThan(1));
    } finally {
      mode.IS_REACT_ACT_ENVIRONMENT = true;
    }
    expect(
      sendMessage.mock.calls
        .filter(([channel]) => channel === WINDOW_HOLD_CHANNEL)
        .map(([, args]) => args),
    ).toEqual([
      [[], 0],
      [['library'], 4],
    ]);
  });

  it('does not hold for a Library song that goes on alone, until something is left to decide', async () => {
    const after = await page();
    await after(() => {
      mockOwner = 'library';
    });
    await after(() => {
      mockPlaysAlone = true;
    });
    await after(() => {
      mockPlaysAlone = false;
    });
    expect(told()).toEqual([[], ['library'], [], ['library']]);
  });

  it('says nothing until a song left playing for it is its own', async () => {
    mockIsTakingOver = true;
    mockOwner = 'library';
    const after = await page();
    expect(told()).toEqual([]);
    await after(() => {
      mockIsTakingOver = false;
    });
    expect(told()).toEqual([['library']]);
  });

  it('holds while Smart EQ runs, a song at a time', async () => {
    expect(
      await toldAround(
        () => {
          mockSmartEqOn = true;
        },
        () => {
          mockSmartEqOn = false;
        },
      ),
    ).toEqual([[], ['smart-eq'], []]);
  });

  it('holds while sound from another computer is heard here', async () => {
    expect(
      await toldAround(
        () => {
          mockOwner = 'remote';
        },
        () => {
          mockOwner = undefined;
        },
      ),
    ).toEqual([[], ['share-audio'], []]);
  });

  it('holds while a chat answers or waits on its member, not for a reply left to read', async () => {
    const after = await page();
    await after(() => {
      mockChatWork = 'working';
    });
    // Each as it happens: read only at the end, the list is the same with
    // either of the two not holding.
    expect(told()).toEqual([[], ['chat']]);
    await after(() => {
      mockChatWork = 'waiting';
    });
    expect(told()).toEqual([[], ['chat']]);
    await after(() => {
      mockChatWork = 'replied';
    });
    expect(told()).toEqual([[], ['chat'], []]);

    // And a chat that only waits, never having been seen at work here.
    await after(() => {
      mockChatWork = 'waiting';
    });
    expect(told()).toEqual([[], ['chat'], [], ['chat']]);
  });

  it('holds while Smart EQ makes a preset, until it is made or has failed', async () => {
    const after = await page();
    await after(() => {
      mockSmartPhase = 'measuring';
    });
    await after(() => {
      mockSmartPhase = 'checking';
    });
    await after(() => {
      mockSmartPhase = 'done';
    });
    expect(told()).toEqual([[], ['chat'], []]);
  });

  it('holds while the Maker’s models work, which run in this page', async () => {
    const Maker = ({ isSeparating }: { isSeparating: boolean }) => {
      useMakerJobControls({
        cancelSeparation: () => undefined,
        cancelAnalysis: () => undefined,
        setAnalysisError: () => undefined,
        setAnalysisRetry: () => undefined,
        runBasicPitch: () => Promise.resolve(),
        runWhisper: () => Promise.resolve(),
        isSeparating,
        analysisProgress: undefined,
        onModelWorkChange: () => undefined,
      });
      return null;
    };
    announceWindowHolds();
    const { rerender } = render(<Maker isSeparating={false} />);
    await settle();
    rerender(<Maker isSeparating />);
    await settle();
    rerender(<Maker isSeparating={false} />);
    await settle();
    expect(told()).toEqual([[], ['maker'], []]);
  });

  it('lets a hook hold the window for as long as it is active', async () => {
    const Maker = ({ isWorking }: { isWorking: boolean }) => {
      useWindowHold('maker', isWorking);
      return null;
    };
    announceWindowHolds();
    const { rerender, unmount } = render(<Maker isWorking />);
    await settle();
    rerender(<Maker isWorking={false} />);
    await settle();
    rerender(<Maker isWorking />);
    await settle();
    unmount();
    await settle();
    expect(told()).toEqual([['maker'], [], ['maker'], []]);
  });
});
