/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Studio project picker's window, sized with the look picker's grips
 * (Ivan, 2026-11-29: "allow resize that projects menu too on the corner
 * right to bottom", "use same nice resize corners as the scenes browser"):
 * never smaller than it always opened, never past the app window, as tall
 * as its list up to the height it was given, and opened that size again.
 */

import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import ResizableMenu from 'renderer/widgets/ResizableMenu';
import {
  PROJECT_PICKER_SIZING,
  WINDOW_KEY,
} from 'renderer/studio/projectPickerSize';

/** As in `lookPickerWindowResize.test.tsx`: a pointer jsdom lacks. */
class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 0;
  }
}

/** The picker's button, near the top of a 1400 by 900 app window. */
const trigger = { top: 80, bottom: 110, left: 380, right: 715 };

const rectAt = (x: number, y: number, width: number, height: number) =>
  ({
    x,
    y,
    width,
    height,
    left: x,
    top: y,
    right: x + width,
    bottom: y + height,
    toJSON: () => ({}),
  }) as DOMRect;

const menu = () => {
  const found = document.querySelector<HTMLElement>('[data-anchored-menu]');
  if (!found) {
    throw new Error('the picker is not open');
  }
  return found;
};

/**
 * Where the window stands, from what it was told. It fits its content, so
 * it is told a cap and no height; the list in these cases is longer than
 * any cap, so the cap is its height.
 */
const placed = () => {
  const { style } = menu();
  const height = Number.parseFloat(style.maxHeight);
  const top = style.top
    ? Number.parseFloat(style.top)
    : window.innerHeight - Number.parseFloat(style.bottom) - height;
  const right = window.innerWidth - Number.parseFloat(style.right);
  const width = Number.parseFloat(style.width);
  return {
    top,
    height,
    left: right - width,
    right,
    width,
    explicit: style.height,
  };
};

const stored = () => {
  const text = window.localStorage.getItem(WINDOW_KEY);
  return text === null ? null : (JSON.parse(text) as Record<string, unknown>);
};

beforeAll(() => {
  Object.defineProperty(window, 'PointerEvent', {
    configurable: true,
    value: TestPointerEvent,
  });
  const captured = new Set<number>();
  HTMLElement.prototype.setPointerCapture = (id: number) => {
    captured.add(id);
  };
  HTMLElement.prototype.hasPointerCapture = (id: number) => captured.has(id);
  HTMLElement.prototype.releasePointerCapture = (id: number) => {
    captured.delete(id);
  };
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function rectOf(this: HTMLElement) {
      if (this.dataset.trigger !== undefined) {
        return rectAt(
          trigger.left,
          trigger.top,
          trigger.right - trigger.left,
          trigger.bottom - trigger.top,
        );
      }
      if (this.dataset.anchoredMenu !== undefined) {
        const right = window.innerWidth - Number.parseFloat(this.style.right);
        const width = Number.parseFloat(this.style.width);
        const height = Number.parseFloat(this.style.maxHeight);
        const top = this.style.top
          ? Number.parseFloat(this.style.top)
          : window.innerHeight - Number.parseFloat(this.style.bottom) - height;
        return rectAt(right - width, top, width, height);
      }
      return rectAt(0, 0, 0, 0);
    });
});

beforeEach(() => {
  window.localStorage.clear();
  Object.assign(trigger, { top: 80, bottom: 110 });
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: 900,
  });
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: 1400,
  });
});

const open = () => {
  const anchor = document.createElement('div');
  anchor.dataset.trigger = '';
  document.body.appendChild(anchor);
  const view = render(
    <ResizableMenu
      anchor={anchor}
      isOpen
      className="rich-pick__menu studio-projects-menu"
      sizing={PROJECT_PICKER_SIZING}
      edgeLabels={{
        top: 'Window top edge',
        bottom: 'Window bottom edge',
        left: 'Window left edge',
        right: 'Window right edge',
      }}
      fitContent
    >
      <div className="rich-pick__list" />
    </ResizableMenu>,
  );
  return () => {
    view.unmount();
    anchor.remove();
  };
};

/** The bottom-right corner, pressed, moved by `dx`, `dy`, and let go. */
const dragCorner = (dx: number, dy: number) => {
  const corner = menu().querySelector<HTMLElement>('.menu-grip--bottom-right');
  if (!corner) {
    throw new Error('no corner');
  }
  const at = { clientX: 700, clientY: 600 };
  fireEvent.pointerDown(corner, { button: 0, pointerId: 1, ...at });
  fireEvent.pointerMove(corner, {
    pointerId: 1,
    clientX: at.clientX + dx,
    clientY: at.clientY + dy,
  });
  fireEvent.pointerUp(corner, { pointerId: 1 });
};

describe('the project picker’s window', () => {
  it('opens as it always did, under its button, fitting its list', () => {
    const close = open();
    expect(placed()).toMatchObject({
      top: trigger.bottom + 6,
      height: 520,
      width: 350,
      right: trigger.right,
      // A cap, not a height: a short list keeps the short menu it had.
      explicit: '',
    });
    expect(menu()).toHaveClass('menu-resizable');
    close();
  });

  it('grows from its bottom-right corner, wider and taller, and opens that size again', () => {
    let close = open();
    dragCorner(250, 200);
    expect(placed()).toMatchObject({ width: 600, height: 720 });
    // The edge beside the button stays where it was: it grows away from it.
    expect(placed().left).toBe(trigger.right - 350);
    expect(stored()).toEqual({ width: 600, side: 'down', height: 720 });
    close();
    close = open();
    expect(placed()).toMatchObject({ width: 600, height: 720 });
    close();
  });

  it('never grows past the app window', () => {
    const close = open();
    dragCorner(5000, 5000);
    // 8px kept from the window's right and bottom edges.
    expect(placed().right).toBe(1400 - 8);
    expect(placed().top + placed().height).toBe(900 - 8);
    close();
  });

  it('never shrinks below the size it always opened at', () => {
    const close = open();
    dragCorner(250, 200);
    dragCorner(-5000, -5000);
    expect(placed()).toMatchObject({ width: 350, height: 520 });
    // Nor flips over its button for want of room above it.
    expect(menu().dataset.side).toBe('down');
    close();
  });

  it('goes back to its first size on a double press', () => {
    const close = open();
    dragCorner(250, 200);
    const corner = menu().querySelector<HTMLElement>(
      '.menu-grip--bottom-right',
    );
    if (!corner) {
      throw new Error('no corner');
    }
    fireEvent.doubleClick(corner);
    expect(placed()).toMatchObject({ width: 350, height: 520 });
    expect(stored()).toBeNull();
    close();
  });

  it('names its edges, and moves the bottom one from the keyboard', () => {
    const close = open();
    const bottom = screen.getByRole('separator', {
      name: 'Window bottom edge',
    });
    bottom.focus();
    fireEvent.keyDown(bottom, { key: 'ArrowDown' });
    expect(placed().height).toBe(520 + 24);
    fireEvent.keyDown(bottom, { key: 'ArrowUp' });
    fireEvent.keyDown(bottom, { key: 'ArrowUp' });
    expect(placed().height).toBe(520);
    close();
  });

  it('reads a size it can no longer hold as the nearest it can', () => {
    window.localStorage.setItem(
      WINDOW_KEY,
      JSON.stringify({ width: 100, side: 'down', height: 50 }),
    );
    let close = open();
    expect(placed()).toMatchObject({ width: 350, height: 520 });
    close();
    window.localStorage.setItem(WINDOW_KEY, 'not a size');
    close = open();
    expect(placed()).toMatchObject({ width: 350, height: 520 });
    close();
  });

  it('opens upward, held by its bottom edge, when its button is low in the window', () => {
    Object.assign(trigger, { top: 820, bottom: 850 });
    const close = open();
    expect(menu().dataset.side).toBe('up');
    // Held by the edge that meets the button, so a short list sits on it.
    expect(menu().style.top).toBe('');
    expect(placed().top + placed().height).toBe(trigger.top - 6);
    // Its far edge, now the top, grows it up to the room above and no more.
    const top = menu().querySelector<HTMLElement>('.menu-grip--top-right');
    if (!top) {
      throw new Error('no corner');
    }
    fireEvent.pointerDown(top, {
      button: 0,
      pointerId: 1,
      clientX: 700,
      clientY: 300,
    });
    fireEvent.pointerMove(top, { pointerId: 1, clientX: 700, clientY: -400 });
    fireEvent.pointerUp(top, { pointerId: 1 });
    expect(placed().top).toBe(8);
    expect(placed().top + placed().height).toBe(trigger.top - 6);
    close();
  });
});
