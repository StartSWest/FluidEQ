/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Where the title bar's wave is told to part (`useWavePresetRoom.ts`): about
 * the preset's plate, in the stage's own pixels, and nowhere once it is gone.
 */

import { render } from '@testing-library/react';
import { useRef } from 'react';
import useWavePresetRoom from '../../../renderer/shell/wavePreset/useWavePresetRoom';
import {
  CLEAR_SHARE,
  type IWaveOpening,
} from '../../../renderer/waveformOpening';

const BOXES: Record<string, [number, number, number, number]> = {
  shell: [100, 4, 600, 40],
  'waveform-visualizer__stage': [100, 20, 600, 22],
  'waveform-visualizer__readout': [580, 4, 120, 14],
  'wave-preset__plate': [340, 6, 100, 20],
};

const realObserver = globalThis.ResizeObserver;
let resized: (() => void) | undefined;

beforeEach(() => {
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function box(this: HTMLElement) {
      const [left, top, width, height] = BOXES[this.className] ?? [0, 0, 0, 0];
      return {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
      } as DOMRect;
    });
  globalThis.ResizeObserver = jest.fn((heard: () => void) => {
    resized = heard;
    return {
      observe: () => undefined,
      unobserve: () => undefined,
      disconnect: () => undefined,
    };
  }) as unknown as typeof ResizeObserver;
});

afterEach(() => {
  jest.restoreAllMocks();
  globalThis.ResizeObserver = realObserver;
});

const Overlay = ({
  openFor,
}: {
  openFor: (opening: IWaveOpening | undefined) => void;
}) => {
  const overlay = useRef<HTMLDivElement>(null);
  useWavePresetRoom(overlay, 'music', true, openFor);
  return (
    <div ref={overlay}>
      <div className="wave-preset__plate" />
    </div>
  );
};

const Bar = ({
  openFor,
  hasPlate = true,
}: {
  openFor: (opening: IWaveOpening | undefined) => void;
  hasPlate?: boolean;
}) => (
  <div className="shell">
    <div className="waveform-visualizer__stage" />
    <div className="waveform-visualizer__readout" />
    {hasPlate && <Overlay openFor={openFor} />}
  </div>
);

it('parts about the middle of the plate, clear past its words', () => {
  const openFor = jest.fn();
  render(<Bar openFor={openFor} />);
  expect(openFor).toHaveBeenCalledTimes(1);
  const opening = openFor.mock.calls[0][0] as IWaveOpening;
  // The plate's middle, 390 and 16, from a stage that starts at 100 and 20.
  expect(opening.x).toBe(290);
  expect(opening.y).toBe(-4);
  // Clear to six pixels past its sides, and to the foot of its words.
  expect(opening.radiusX * CLEAR_SHARE).toBeCloseTo(56);
  expect(opening.radiusY * CLEAR_SHARE).toBeCloseTo(8);
});

it('is told again when anything that moves it changes size', () => {
  const openFor = jest.fn();
  render(<Bar openFor={openFor} />);
  BOXES['wave-preset__plate'] = [300, 6, 180, 20];
  resized?.();
  expect(openFor).toHaveBeenCalledTimes(2);
  expect(openFor.mock.calls[1][0].radiusX * CLEAR_SHARE).toBeCloseTo(96);
});

it('closes the opening when the plate goes', () => {
  const openFor = jest.fn();
  const { rerender } = render(<Bar openFor={openFor} />);
  rerender(<Bar openFor={openFor} hasPlate={false} />);
  expect(openFor).toHaveBeenLastCalledWith(undefined);
});
