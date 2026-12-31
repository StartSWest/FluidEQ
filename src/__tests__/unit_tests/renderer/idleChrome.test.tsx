/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import type { ReactNode } from 'react';
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import {
  BOTTOM_WAKE_EDGE_PX,
  CHROME_IDLE_MS,
  PANE_IDLE_MS,
  SIDE_WAKE_EDGE_PX,
  revealChromeNow,
  toggleChromeNow,
  useIsChromeIdle,
  useIsPointerNearSideChrome,
  watchChromeIdle,
} from '../../../renderer/utils/idleChrome';

const movePointer = (target: EventTarget, clientY: number): void => {
  act(() => {
    target.dispatchEvent(
      new MouseEvent('pointermove', { bubbles: true, clientY }),
    );
  });
};

// The side tabs are the one piece of chrome that reads the horizontal
// position, so these moves have to state both.
const movePointerAt = (
  target: EventTarget,
  clientX: number,
  clientY: number,
): void => {
  act(() => {
    target.dispatchEvent(
      new MouseEvent('pointermove', { bubbles: true, clientX, clientY }),
    );
  });
};

const pressKey = (key: string): void => {
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key }));
  });
};

/** What the browser says is under the pointer's place; jsdom has no layout. */
const pointerIsOver = (element: Element | null): void => {
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value: () => element,
  });
};

/** The window's workspace as full screen marks it, for the store to find. */
const FullScreen = ({ children }: { children?: ReactNode }) => (
  <div className="app-workspace is-app-full">{children}</div>
);

const idleFrames = new Map<number, FrameRequestCallback>();
let idleFrameId = 0;
const advanceIdleTime = (milliseconds: number) => {
  jest.advanceTimersByTime(milliseconds);
  const callbacks = [...idleFrames.values()];
  idleFrames.clear();
  callbacks.forEach((callback) => callback(performance.now()));
};

describe('idle chrome', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    idleFrames.clear();
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        idleFrameId += 1;
        idleFrames.set(idleFrameId, callback);
        return idleFrameId;
      });
    jest
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation((id) => idleFrames.delete(id));
    pointerIsOver(null);
    act(() => watchChromeIdle(false));
  });

  afterEach(() => {
    act(() => watchChromeIdle(false));
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it.each(['view-bar', 'graph-look-menu', 'anchored-menu'])(
    'keeps the chrome out while choosing inside %s, a stationary pointer included',
    (place) => {
      const idle = renderHook(() => useIsChromeIdle());
      const panel = render(
        place === 'anchored-menu' ? (
          <div data-anchored-menu="">
            <button type="button">Text size</button>
          </div>
        ) : (
          <div className={place}>
            <button type="button">Next look</button>
          </div>
        ),
      );
      act(() => watchChromeIdle(true));
      movePointer(panel.getByRole('button'), 200);
      act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
      expect(idle.result.current).toBe(false);
      // The control: off the row, the same stillness puts everything away.
      movePointer(window, 300);
      act(() => advanceIdleTime(CHROME_IDLE_MS));
      expect(idle.result.current).toBe(true);
    },
  );

  it('does not hold the chrome for a pointer on what used to be the graph strip', () => {
    // The graph's strip became a page's options row (`.view-bar`); the old
    // class holds nothing now, or a stale selector would keep the frame up.
    const idle = renderHook(() => useIsChromeIdle());
    const panel = render(
      <div className="live-output-controls">
        <button type="button">Look</button>
      </div>,
    );
    act(() => watchChromeIdle(true));
    movePointer(panel.getByRole('button'), 200);
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
  });

  it('reveals the current look while cycling with Space', () => {
    const idle = renderHook(() => useIsChromeIdle());
    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
    act(() =>
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', code: 'Space' }),
      ),
    );
    expect(idle.result.current).toBe(false);
    act(() => advanceIdleTime(CHROME_IDLE_MS - 1));
    expect(idle.result.current).toBe(false);
  });

  it('releases a menu hold when the menu disappears without a pointer move', () => {
    const idle = renderHook(() => useIsChromeIdle());
    const panel = render(
      <div className="graph-look-menu">
        <button type="button">Look</button>
      </div>,
    );
    act(() => watchChromeIdle(true));
    movePointer(panel.getByRole('button'), 200);
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(false);
    panel.unmount();
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
  });

  it('holds the chrome while the keyboard has its focus in the portalled list', () => {
    const idle = renderHook(() => useIsChromeIdle());
    const panel = render(
      <div className="graph-look-menu">
        <button type="button">Look</button>
      </div>,
    );
    act(() => watchChromeIdle(true));
    pressKey('Tab');
    act(() => panel.getByRole('button').focus());
    act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
    expect(idle.result.current).toBe(false);
    act(() => panel.getByRole('button').blur());
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
  });

  it('lets a button that keeps the focus after a click go with the rest', () => {
    // A button keeps the focus after a press; as a hold, that kept the row up
    // until a press somewhere else took the focus away.
    const idle = renderHook(() => useIsChromeIdle());
    const panel = render(
      <div className="view-bar">
        <button type="button">Fit</button>
      </div>,
    );
    act(() => watchChromeIdle(true));
    act(() => panel.getByRole('button').focus());
    // The pointer leaves the row: the focus stays on its button.
    movePointer(window, 300);
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
  });

  it('hides in full screen after three still seconds, begun again by every move', () => {
    const { result } = renderHook(() => useIsChromeIdle());
    render(<FullScreen />);

    act(() => watchChromeIdle(true));
    expect(CHROME_IDLE_MS).toBe(3000);
    act(() => advanceIdleTime(CHROME_IDLE_MS - 1));
    movePointer(window, Math.round(window.innerHeight / 2));
    act(() => advanceIdleTime(CHROME_IDLE_MS - 1));
    expect(result.current).toBe(false);

    act(() => advanceIdleTime(1));
    expect(result.current).toBe(true);
  });

  /** Ivan, 2026-12-26, of the bar at the graph's foot: "this bar needs to hide
   *  faster". Every move over the bands began its three seconds again. And
   *  2026-12-27: "one second after I leave the bar". */
  it('goes in a pane a second after the pointer has left the row, however it moves on', () => {
    const { result } = renderHook(() => useIsChromeIdle());
    const row = render(
      <div className="view-bar">
        <button type="button">Edit look</button>
      </div>,
    );
    const middle = Math.round(window.innerHeight / 2);

    expect(PANE_IDLE_MS).toBe(1000);
    act(() => watchChromeIdle(true));
    movePointer(row.getByRole('button'), middle);
    act(() => advanceIdleTime(PANE_IDLE_MS * 3));
    expect(result.current).toBe(false);

    // Off it, and still at work on the page: no move of that begins it again.
    movePointer(window, middle);
    act(() => advanceIdleTime(PANE_IDLE_MS / 2));
    movePointer(window, middle + 20);
    act(() => advanceIdleTime(PANE_IDLE_MS / 2 - 1));
    movePointer(window, middle - 20);
    expect(result.current).toBe(false);
    act(() => advanceIdleTime(1));
    expect(result.current).toBe(true);
  });

  /** Ivan, 2026-12-27: "make sure it does not hide while I am over it ... even
   *  if I change visualizer". A step replaced the picture under the arrow, and
   *  the store, which remembered the picture, took the pointer for gone. */
  it.each([
    ['in a pane', false, PANE_IDLE_MS],
    ['in full screen', true, CHROME_IDLE_MS],
  ])(
    'stays %s while the pointer rests on the row, whatever replaces what is under it',
    (_where, isFullScreen, goesAfter) => {
      const idle = renderHook(() => useIsChromeIdle());
      const row = (look: string) => {
        const bar = (
          <div className="view-bar">
            <button type="button" aria-label="Next look">
              <span key={look} data-testid="picture" />
            </button>
          </div>
        );
        return isFullScreen ? <FullScreen>{bar}</FullScreen> : bar;
      };
      const middle = Math.round(window.innerHeight / 2);
      const shown = render(row('one'));

      act(() => watchChromeIdle(true));
      const under = shown.getByTestId('picture');
      movePointer(under, middle);
      shown.rerender(row('two'));
      // The control: what the pointer was resting on is gone from the page.
      expect(under.isConnected).toBe(false);
      act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
      expect(idle.result.current).toBe(false);

      // And off the row it goes, no sooner than it should.
      movePointer(window, middle);
      act(() => advanceIdleTime(goesAfter - 1));
      expect(idle.result.current).toBe(false);
      act(() => advanceIdleTime(1));
      expect(idle.result.current).toBe(true);
    },
  );

  /** A faded row takes no presses, so the move onto it is aimed at the plot
   *  behind it, and a key brings it back under a pointer that sends nothing. */
  it.each([
    ['a move onto it while faded', 'move'],
    ['a key that brings it under the pointer', 'key'],
  ])(
    'stays when the row comes under a resting pointer by %s, and goes a second after it leaves',
    (_how, how) => {
      const { result } = renderHook(() => useIsChromeIdle());
      const row = render(
        <div className="view-bar">
          <button type="button">Next look</button>
        </div>,
      );
      const foot = window.innerHeight - 4;
      const middle = Math.round(window.innerHeight / 2);

      act(() => watchChromeIdle(true));
      act(() => advanceIdleTime(PANE_IDLE_MS));
      expect(result.current).toBe(true);
      movePointer(window, how === 'move' ? foot : middle);
      if (how === 'key') {
        pressKey(' ');
      }
      expect(result.current).toBe(false);
      pointerIsOver(row.getByRole('button'));
      act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
      expect(result.current).toBe(false);

      // And once it has left, it goes.
      pointerIsOver(null);
      movePointer(window, middle);
      act(() => advanceIdleTime(PANE_IDLE_MS - 1));
      expect(result.current).toBe(false);
      act(() => advanceIdleTime(1));
      expect(result.current).toBe(true);
    },
  );

  it('goes when a pointer on the row leaves the window, with no move to say so', () => {
    const { result } = renderHook(() => useIsChromeIdle());
    const row = render(
      <div className="view-bar">
        <button type="button">Next look</button>
      </div>,
    );

    act(() => watchChromeIdle(true));
    movePointer(row.getByRole('button'), Math.round(window.innerHeight / 2));
    act(() => advanceIdleTime(PANE_IDLE_MS * 3));
    expect(result.current).toBe(false);

    // A finger lifting is not a pointer gone: the row is kept.
    act(() => {
      document.documentElement.dispatchEvent(
        Object.assign(new Event('pointerleave'), { pointerType: 'touch' }),
      );
    });
    act(() => advanceIdleTime(PANE_IDLE_MS * 3));
    expect(result.current).toBe(false);

    // The page would still find the row at the pointer's last place: it has
    // left the window, so nothing may be asked about that place any more.
    pointerIsOver(row.getByRole('button'));
    fireEvent.pointerLeave(document.documentElement);
    act(() => advanceIdleTime(PANE_IDLE_MS - 1));
    expect(result.current).toBe(false);
    act(() => advanceIdleTime(1));
    expect(result.current).toBe(true);
  });

  it('holds a side tab whose icon is swapped under a resting pointer', () => {
    const nearSide = renderHook(() => useIsPointerNearSideChrome());
    const tab = (open: boolean) => (
      <button type="button" className="side-bar-toggle" aria-label="Sound">
        <span key={String(open)} data-testid="icon" />
      </button>
    );
    const shown = render(tab(false));

    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    movePointerAt(
      shown.getByTestId('icon'),
      Math.round(window.innerWidth / 2),
      Math.round(window.innerHeight / 2),
    );
    expect(nearSide.result.current).toBe(true);
    shown.rerender(tab(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
    expect(nearSide.result.current).toBe(true);
  });

  it('stays three seconds in a pane for a key, which steps through the looks', () => {
    const { result } = renderHook(() => useIsChromeIdle());
    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(PANE_IDLE_MS));
    expect(result.current).toBe(true);

    pressKey(' ');
    act(() => advanceIdleTime(CHROME_IDLE_MS - 1));
    expect(result.current).toBe(false);
    act(() => advanceIdleTime(1));
    expect(result.current).toBe(true);
  });

  it('wakes in a pane only at the top and bottom edges', () => {
    const { result } = renderHook(() => useIsChromeIdle());

    act(() => watchChromeIdle(true));
    expect(result.current).toBe(false);

    act(() => advanceIdleTime(PANE_IDLE_MS - 1));
    expect(result.current).toBe(false);

    act(() => advanceIdleTime(1));
    expect(result.current).toBe(true);

    // The middle of the screen is somebody watching, or a hand resting on a
    // mouse. Waking for that was a bar that never stayed away.
    movePointer(window, Math.round(window.innerHeight / 2));
    expect(result.current).toBe(true);

    // Controls can use the space down to ten pixels above the foot without
    // summoning the transport.
    movePointer(window, window.innerHeight - BOTTOM_WAKE_EDGE_PX - 1);
    expect(result.current).toBe(true);

    // The last ten pixels are the deliberate reveal target.
    movePointer(window, window.innerHeight - 4);
    expect(result.current).toBe(false);

    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(result.current).toBe(true);

    // And the head of the window, in a pane, is a generous band.
    movePointer(window, 100);
    expect(result.current).toBe(false);

    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(result.current).toBe(true);

    act(() => revealChromeNow());
    expect(result.current).toBe(false);
  });

  it('wakes full screen only at the very top, so reaching the row never brings the header', () => {
    const { result } = renderHook(() => useIsChromeIdle());
    render(<FullScreen />);

    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(result.current).toBe(true);

    // The row stands 7-11px under the top: a reach for its buttons is not
    // the edge. The same move in a pane wakes the chrome (above).
    movePointer(window, 10);
    expect(result.current).toBe(true);

    movePointer(window, 3);
    expect(result.current).toBe(false);
  });

  it('puts full screen away on a click on the drawing, and nothing in a pane', () => {
    const { result } = renderHook(() => useIsChromeIdle());
    act(() => watchChromeIdle(true));
    // A click on the plot in a pane is editing a band.
    act(() => toggleChromeNow());
    expect(result.current).toBe(false);

    const frame = render(<FullScreen />);
    act(() => toggleChromeNow());
    expect(result.current).toBe(true);
    // And a second click brings nothing back: the chrome comes from the edges.
    act(() => toggleChromeNow());
    expect(result.current).toBe(true);
    frame.unmount();
  });

  it.each(['now-playing-bar', 'look-designer'])(
    'in full screen keeps the chrome out while the pointer is inside %s, but never summons it from there',
    (className) => {
      const idle = renderHook(() => useIsChromeIdle());
      const panel = render(
        <FullScreen>
          <div className={className}>
            <button type="button">Control</button>
          </div>
        </FullScreen>,
      );
      const middle = Math.round(window.innerHeight / 2);

      act(() => watchChromeIdle(true));
      act(() => advanceIdleTime(CHROME_IDLE_MS));
      expect(idle.result.current).toBe(true);

      // The panel can hold a bar that is out, but cannot bring one from the
      // middle of the screen by itself.
      movePointer(panel.getByRole('button'), middle);
      expect(idle.result.current).toBe(true);

      movePointer(window, window.innerHeight - 4);
      expect(idle.result.current).toBe(false);

      movePointer(panel.getByRole('button'), middle);
      act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
      expect(idle.result.current).toBe(false);

      // Leaving it starts the grace period rather than snapping it shut.
      movePointer(window, middle);
      expect(idle.result.current).toBe(false);
      act(() => advanceIdleTime(CHROME_IDLE_MS - 1));
      expect(idle.result.current).toBe(false);
      act(() => advanceIdleTime(1));
      expect(idle.result.current).toBe(true);
    },
  );

  it('holds nothing from the transport docked under a pane', () => {
    // Docked, the bar pushes nothing; a hand resting on it would otherwise
    // keep the graph's strip up for good.
    const idle = renderHook(() => useIsChromeIdle());
    const panel = render(
      <div className="now-playing-bar">
        <button type="button">Control</button>
      </div>,
    );
    act(() => watchChromeIdle(true));
    movePointer(panel.getByRole('button'), Math.round(window.innerHeight / 2));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
  });

  it.each(['karaoke-playlist', 'karaoke-pitch'])(
    'lets the Karaoke %s go with the rest under a resting pointer',
    (className) => {
      // They fill most of a full-screen stage: a pointer resting on either
      // held the header and the bar up for good (2026-11-16).
      const idle = renderHook(() => useIsChromeIdle());
      const panel = render(
        <FullScreen>
          <div className={className}>
            <button type="button">Line</button>
          </div>
        </FullScreen>,
      );
      act(() => watchChromeIdle(true));
      movePointer(window, window.innerHeight - 4);
      movePointer(
        panel.getByRole('button'),
        Math.round(window.innerHeight / 2),
      );
      act(() => advanceIdleTime(CHROME_IDLE_MS));
      expect(idle.result.current).toBe(true);
    },
  );

  it('summons the drawer tabs from either side edge without waking the bars', () => {
    const idle = renderHook(() => useIsChromeIdle());
    const nearSide = renderHook(() => useIsPointerNearSideChrome());
    const middleY = Math.round(window.innerHeight / 2);
    const middleX = Math.round(window.innerWidth / 2);

    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);
    expect(nearSide.result.current).toBe(false);

    // The middle of the picture is somebody watching it.
    movePointerAt(window, middleX, middleY);
    expect(nearSide.result.current).toBe(false);

    // Reaching an edge shows the handle there — and nothing else. The header
    // and the transport are a separate errand and stay where they were.
    movePointerAt(window, 4, middleY);
    expect(nearSide.result.current).toBe(true);
    expect(idle.result.current).toBe(true);

    movePointerAt(window, middleX, middleY);
    expect(nearSide.result.current).toBe(false);

    movePointerAt(window, window.innerWidth - 4, middleY);
    expect(nearSide.result.current).toBe(true);

    // Just inside the band, and just outside it.
    movePointerAt(window, SIDE_WAKE_EDGE_PX, middleY);
    expect(nearSide.result.current).toBe(true);
    movePointerAt(window, SIDE_WAKE_EDGE_PX + 1, middleY);
    expect(nearSide.result.current).toBe(false);
    expect(idle.result.current).toBe(true);
  });

  it('holds a tab under a resting pointer and drops it three seconds after the pointer leaves the display', () => {
    const nearSide = renderHook(() => useIsPointerNearSideChrome());
    const tab = render(
      <button type="button" className="side-bar-toggle">
        Sound
      </button>,
    );
    const middleY = Math.round(window.innerHeight / 2);
    const middleX = Math.round(window.innerWidth / 2);

    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));

    // An open drawer carries its tab inward, well clear of the band that
    // revealed it, so the tab itself has to count as the edge.
    movePointerAt(tab.getByRole('button'), middleX, middleY);
    expect(nearSide.result.current).toBe(true);

    act(() => advanceIdleTime(CHROME_IDLE_MS * 3));
    expect(nearSide.result.current).toBe(true);

    // Off the tab and away from the edge: gone at once, because the answer to
    // "there is a panel this way" was no.
    movePointerAt(window, middleX, middleY);
    expect(nearSide.result.current).toBe(false);

    // And the case with no further moves to read: a pointer that reached the
    // edge and then left for another display. The still seconds take the
    // handle away, exactly as they take the bars.
    movePointerAt(window, 4, middleY);
    expect(nearSide.result.current).toBe(true);
    act(() => advanceIdleTime(CHROME_IDLE_MS - 1));
    expect(nearSide.result.current).toBe(true);
    act(() => advanceIdleTime(1));
    expect(nearSide.result.current).toBe(false);
  });

  const stripAt = (fullScreen: boolean) => {
    const strip = render(
      fullScreen ? (
        <FullScreen>
          <div className="view-bar">
            <div className="view-bar__group">controls</div>
          </div>
        </FullScreen>
      ) : (
        <div className="view-bar">
          <div className="view-bar__group">controls</div>
        </div>
      ),
    );
    const cluster = strip.container.querySelector('.view-bar__group');
    if (!(cluster instanceof HTMLElement)) {
      throw new Error('the strip has no controls');
    }
    jest.spyOn(cluster, 'getBoundingClientRect').mockReturnValue({
      left: 300,
      right: 800,
      top: 300,
      bottom: 350,
      width: 500,
      height: 50,
      x: 300,
      y: 300,
      toJSON: () => ({}),
    });
  };

  it('brings a page’s options row back for a pointer over its place, wherever the row is', () => {
    const idle = renderHook(() => useIsChromeIdle());
    // The row in a pane, halfway down the window: nowhere near either band.
    stripAt(false);
    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);

    // The control: the plot below the row is somebody watching.
    movePointerAt(window, 500, 500);
    expect(idle.result.current).toBe(true);

    // Just short of the row, within reach of its controls.
    movePointerAt(window, 500, 290);
    expect(idle.result.current).toBe(false);
  });

  it('does not bring the whole frame back in full screen for a pointer over the faded row', () => {
    const idle = renderHook(() => useIsChromeIdle());
    stripAt(true);
    act(() => watchChromeIdle(true));
    act(() => advanceIdleTime(CHROME_IDLE_MS));
    expect(idle.result.current).toBe(true);

    movePointerAt(window, 500, 290);
    expect(idle.result.current).toBe(true);
  });
});
