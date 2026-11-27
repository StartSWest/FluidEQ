/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A readout rewritten while it is looked at changes the text node it has,
 * never swaps it for another: an insertion anywhere under the window's
 * `:has()` rules restyled ~1,100 elements, and the Studio's cost readings
 * did it nearly every frame. An observer of the document sees an insertion
 * as a `childList` record and a change of data as a `characterData` one.
 */

import writeLiveText, {
  writePacedLiveText,
  LIVE_TEXT_PACE_MS,
  forgetPacedLiveText,
} from '../../../renderer/utils/liveText';

const watch = (target: Node) => {
  const observer = new MutationObserver(() => undefined);
  observer.observe(target, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return () => {
    const records = observer.takeRecords();
    observer.disconnect();
    return records.map((record) => record.type);
  };
};

const readout = (text: string) => {
  const element = document.createElement('span');
  element.textContent = text;
  document.body.appendChild(element);
  return element;
};

// The clock and the frames, in the test's hands: a held text lands on the
// frame after its hold, and neither is waited for here.
let now = 1000;
let frames: FrameRequestCallback[] = [];
const runFrame = () => {
  const due = frames;
  frames = [];
  due.forEach((callback) => callback(now));
};

beforeEach(() => {
  now = 1000;
  frames = [];
  forgetPacedLiveText();
  jest.spyOn(performance, 'now').mockImplementation(() => now);
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => frames.push(callback));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  document.body.replaceChildren();
});

it('changes the data of the text node that is there', () => {
  const element = readout('0.25');
  const node = element.firstChild;
  const records = watch(element);

  writeLiveText(element, '0.50');

  expect(element.textContent).toBe('0.50');
  expect(element.firstChild).toBe(node);
  expect(records()).toEqual(['characterData']);
});

it('is seen by the same observer when the node is swapped, the way it was', () => {
  // The control for the test above: the observer does report an insertion,
  // so its absence there is the helper's doing.
  const element = readout('0.25');
  const records = watch(element);

  element.textContent = '0.50';

  expect(records()).toContain('childList');
});

it('writes nothing when the text is already what it says', () => {
  const element = readout('0.50');
  const records = watch(element);

  writeLiveText(element, '0.50');

  expect(records()).toEqual([]);
});

it('gives an empty readout its text once, and changes it in place after', () => {
  const element = readout('');
  const first = watch(element);

  writeLiveText(element, '9.7 ms');
  expect(first()).toEqual(['childList']);
  const node = element.firstChild;

  const second = watch(element);
  writeLiveText(element, '8.9 ms');
  expect(second()).toEqual(['characterData']);
  expect(element.firstChild).toBe(node);
});

describe('a figure paced to a readout', () => {
  // New text is new layout, and a frame with layout in it is a whole frame
  // of the page: the titlebar's peak and the side bar's reading were
  // rewritten 35 times a second between them.
  it('shows the first text at once and holds the next until its pace is over', () => {
    const element = readout('-12.0 dB');
    writePacedLiveText(element, '-11.0 dB');
    expect(element.textContent).toBe('-11.0 dB');

    now += LIVE_TEXT_PACE_MS / 2;
    writePacedLiveText(element, '-10.0 dB');
    expect(element.textContent).toBe('-11.0 dB');

    // A frame before the pace is over changes nothing.
    runFrame();
    expect(element.textContent).toBe('-11.0 dB');

    now += LIVE_TEXT_PACE_MS / 2;
    runFrame();
    expect(element.textContent).toBe('-10.0 dB');
  });

  it('lands the newest text, never one it was told on the way', () => {
    const element = readout('1');
    writePacedLiveText(element, '2');
    now += 10;
    writePacedLiveText(element, '3');
    now += 10;
    writePacedLiveText(element, '4');
    now += LIVE_TEXT_PACE_MS;
    runFrame();
    expect(element.textContent).toBe('4');
    // And asks for no more frames once it has.
    expect(frames).toHaveLength(0);
  });

  it('gives up what it was holding when told the text it shows', () => {
    const element = readout('1');
    writePacedLiveText(element, '2');
    now += 10;
    writePacedLiveText(element, '3');
    writePacedLiveText(element, '2');
    now += LIVE_TEXT_PACE_MS;
    runFrame();
    expect(element.textContent).toBe('2');
  });

  it('writes straight through once the pace has gone by', () => {
    // The control: with the pace over, a write is a write.
    const element = readout('1');
    writePacedLiveText(element, '2');
    now += LIVE_TEXT_PACE_MS;
    writePacedLiveText(element, '3');
    expect(element.textContent).toBe('3');
    expect(frames).toHaveLength(0);
  });

  it('is never behind a text written at once on the same figure', () => {
    // The dash a reading rests on is written at once, over a held number.
    const element = readout('1');
    writePacedLiveText(element, '2');
    now += 10;
    writePacedLiveText(element, '3');
    writeLiveText(element, '-');
    expect(element.textContent).toBe('-');
    now += LIVE_TEXT_PACE_MS;
    runFrame();
    expect(element.textContent).toBe('-');
  });

  it('leaves a figure written at once unpaced: every text lands', () => {
    // The control for the pace: the plain writer never holds.
    const element = readout('1');
    writeLiveText(element, '2');
    writeLiveText(element, '3');
    expect(element.textContent).toBe('3');
    expect(frames).toHaveLength(0);
  });

  it('holds each figure on its own', () => {
    const peak = readout('a');
    const level = readout('x');
    writePacedLiveText(peak, 'b');
    now += 10;
    writePacedLiveText(level, 'y');
    expect(level.textContent).toBe('y');
    writePacedLiveText(peak, 'c');
    expect(peak.textContent).toBe('b');
  });
});

it('replaces anything that is not one text node, as textContent did', () => {
  const element = readout('');
  element.append('0.2', document.createElement('b'));

  writeLiveText(element, '0.50');

  expect(element.childNodes).toHaveLength(1);
  expect(element.textContent).toBe('0.50');
});

it('does nothing without an element', () => {
  expect(() => writeLiveText(null, '0.50')).not.toThrow();
});
