/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  beginCrossing,
  endCrossing,
  hearAlone,
  hearWithPage,
  isCrossing,
  openCrossing,
  stagePart,
} from 'renderer/crossing/liveParts';
import { openSoundLine } from 'renderer/graph/listening/soundLine';

/**
 * The parts that go on moving while one theme takes another's place
 * (`crossing/liveParts.ts`): each hears the sound itself, and one whose look
 * leaves stays where it stood until the edge has passed over it.
 */

const joined: MessagePort[] = [];
const left: MessagePort[] = [];
let closeLine: () => void = () => {};
/** Every part made, to leave none of them for the next case. */
let made: (() => void)[] = [];

const box = (element: HTMLElement, rect: number[]) => {
  const [x, y, width, height] = rect;
  jest.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x,
    y,
    left: x,
    top: y,
    width,
    height,
    right: x + width,
    bottom: y + height,
    toJSON: () => undefined,
  });
};
const div = (rect: number[], parent: HTMLElement = document.body) => {
  const element = document.createElement('div');
  box(element, rect);
  parent.append(element);
  return element;
};
/** jsdom keeps no property it has not heard of: what is written, by its style. */
const names = new Map<CSSStyleDeclaration, string>();
const NAME = 'view-transition-name';
const nameOf = (element: HTMLElement) => names.get(element.style) ?? '';

/** A part of the window, with its canvas in its box. */
const part = (rect: number[], parent?: HTMLElement) => {
  const host = div(rect, parent);
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const hears = { hear: jest.fn(), deafen: jest.fn() };
  const staged = stagePart({ host: () => host, ...hears });
  const letGo = jest.fn();
  let isStaged = true;
  const retire = () => {
    if (isStaged) {
      isStaged = false;
      staged.retire((next) => next.append(canvas), letGo);
    }
  };
  made.push(retire);
  return {
    host,
    canvas,
    ...hears,
    letGo,
    retire,
  };
};

let frames: FrameRequestCallback[] = [];
const frame = () => {
  const due = frames;
  frames = [];
  due.forEach((callback) => callback(0));
};

beforeAll(() => {
  // jsdom has none.
  Object.assign(globalThis, {
    MessageChannel: function Channel() {
      return { port1: { side: 1 }, port2: { side: 2 } };
    },
  });
});
beforeEach(() => {
  joined.length = 0;
  left.length = 0;
  frames = [];
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => {
    frames.push(run);
    return frames.length;
  });
  names.clear();
  const { setProperty, removeProperty } = CSSStyleDeclaration.prototype;
  jest
    .spyOn(CSSStyleDeclaration.prototype, 'setProperty')
    .mockImplementation(function write(
      this: CSSStyleDeclaration,
      ...given: Parameters<CSSStyleDeclaration['setProperty']>
    ) {
      if (given[0] === NAME) {
        names.set(this, given[1] ?? '');
      }
      setProperty.apply(this, given);
    });
  jest
    .spyOn(CSSStyleDeclaration.prototype, 'removeProperty')
    .mockImplementation(function clear(this: CSSStyleDeclaration, name) {
      if (name === NAME) {
        names.delete(this);
      }
      return removeProperty.call(this, name);
    });
  closeLine = openSoundLine((port) => {
    joined.push(port);
    return () => left.push(port);
  });
});
afterEach(() => {
  endCrossing();
  frame();
  frame();
  hearWithPage('rehearsal');
  made.forEach((retire) => retire());
  made = [];
  closeLine();
  document.body.replaceChildren();
  jest.restoreAllMocks();
});

it('goes on where it stood while the next window sweeps in, and is let go after', () => {
  const graph = part([100, 50, 400, 200]);
  beginCrossing();
  const name = nameOf(graph.host);
  expect(name).not.toBe('');
  openCrossing();
  // The name is the leaving part's own from here on: two of one name and the
  // browser gives the whole transition up.
  expect(nameOf(graph.host)).toBe('');
  graph.retire();
  const place = graph.canvas.parentElement as HTMLElement;
  expect(place).toHaveClass('leaving-part');
  expect(nameOf(place)).toBe(name);
  expect(place).toHaveStyle({
    left: '100px',
    top: '50px',
    width: '400px',
    height: '200px',
  });
  expect(graph.letGo).not.toHaveBeenCalled();
  endCrossing();
  expect(graph.letGo).toHaveBeenCalledTimes(1);
  expect(document.querySelector('.leaving-parts')).toBeNull();
  expect(isCrossing()).toBe(false);
});

it('is let go at once where nothing crosses', () => {
  const graph = part([0, 0, 10, 10]);
  graph.retire();
  expect(graph.letGo).toHaveBeenCalledTimes(1);
  expect(document.querySelector('.leaving-part')).toBeNull();
});

it('is let go at once where it was not seen', () => {
  const hidden = part([0, 0, 0, 0]);
  beginCrossing();
  openCrossing();
  hidden.retire();
  expect(hidden.letGo).toHaveBeenCalledTimes(1);
});

it('keeps what the window paints over a part over it, and nothing else', () => {
  const card = div([100, 50, 400, 200]);
  const under = div([100, 50, 400, 200], card);
  const graph = part([100, 50, 400, 200], card);
  const nodes = div([100, 50, 400, 200], card);
  const beside = div([600, 50, 100, 200], card);
  const panel = div([300, 100, 200, 300]);
  beginCrossing();
  expect([graph.host, nodes, panel].map(nameOf)).not.toContain('');
  expect(new Set([graph.host, nodes, panel].map(nameOf)).size).toBe(3);
  expect([under, beside, card].map(nameOf)).toEqual(['', '', '']);
  openCrossing();
  expect([nodes, panel].map(nameOf)).toEqual(['', '']);
});

it('hears the sound itself from the rehearsal until the page is back', () => {
  const graph = part([0, 0, 10, 10]);
  expect(graph.hear).not.toHaveBeenCalled();
  hearAlone('rehearsal');
  expect(graph.hear).toHaveBeenCalledTimes(1);
  beginCrossing();
  // The rehearsal is over as the look goes on: the crossing still needs it.
  hearWithPage('rehearsal');
  expect(graph.deafen).not.toHaveBeenCalled();
  openCrossing();
  // One that comes in the middle of it hears at once.
  const next = part([0, 0, 10, 10]);
  expect(next.hear).toHaveBeenCalledTimes(1);
  graph.retire();
  expect(left).toHaveLength(0);
  endCrossing();
  // The one that left has stopped, with its own end of the line.
  expect(left).toHaveLength(1);
  frame();
  expect(next.deafen).not.toHaveBeenCalled();
  frame();
  expect(next.deafen).toHaveBeenCalledTimes(1);
  expect(left).toHaveLength(2);
});
