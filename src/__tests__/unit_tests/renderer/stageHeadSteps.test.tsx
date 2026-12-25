/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A stage's head gives way one thing at a time, and its name last.
 *
 * In the Gaming Lab at a 1280px window ten of the twelve languages had names
 * cut, "Pega…" for "Pegada de graves", beside a switch that said "Activado"
 * and was lit. The actions' words go first, then what the row says twice, and
 * only then the end of the name (Ivan, 2026-12-23: "maybe an ellipsis on the
 * title, to make a bit of room for the toggles"). A row that breaks even with
 * the name cut stands in two lines with the whole name.
 *
 * jsdom lays nothing out: the switches are said to stand on a second line
 * wherever the head needs more than the room it is given.
 */

import { render } from '@testing-library/react';
import { ProcessorCard } from 'renderer/dsp/DspControls';

/** What the first line needs at each step, the widest first. */
const NEEDS: readonly [worn: string, width: number][] = [
  ['has-words', 700],
  ['is-split', 0],
  ['is-cut', 430],
  ['is-tight', 480],
];
const GLYPHS_NEED = 560;
const ROW = 42;

let room = 0;

const needOf = (head: Element) =>
  NEEDS.find(([worn]) => head.classList.contains(worn))?.[1] ?? GLYPHS_NEED;

beforeEach(() => {
  jest
    .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockImplementation(() => room);
  jest
    .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
    .mockImplementation(() => ROW);
  jest
    .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
    .mockImplementation(function placed(this: HTMLElement) {
      const head = this.closest('.dsp-card-header');
      const breaks = head !== null && needOf(head) > room;
      return breaks && this.matches('.dsp-card-power') ? ROW : 0;
    });
});
afterEach(() => jest.restoreAllMocks());

const headAt = (width: number) => {
  room = width;
  const { container } = render(
    <ProcessorCard
      id="dsp-bass-punch"
      titleKey="dsp.bassPunch.title"
      isEnabled
      onToggle={() => undefined}
      toolbar={<div className="dsp-eq-bar" />}
    >
      {null}
    </ProcessorCard>,
  );
  const head = container.querySelector('.dsp-card-header');
  const steps = ['has-words', 'is-tight', 'is-cut', 'is-split'].filter((worn) =>
    head?.classList.contains(worn),
  );
  return {
    steps: steps.join(' '),
    tooltip: head?.querySelector('h3')?.getAttribute('title') ?? undefined,
  };
};

describe('a stage’s head', () => {
  it.each([
    [900, 'has-words'],
    [600, ''],
    [500, 'is-tight'],
    [440, 'is-tight is-cut'],
    [400, 'is-split'],
  ])('at %ipx gives up no more than it must', (width, worn) => {
    expect(headAt(width).steps).toBe(worn);
  });

  it('says the whole name on hover only where its end is cut', () => {
    expect(headAt(440).tooltip).toBeTruthy();
    expect(headAt(500).tooltip).toBeUndefined();
    expect(headAt(400).tooltip).toBeUndefined();
  });
});
