/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve's graph draws the sound as it is heard, from the window's own
 * capture, because the curve plays after the rack and with the rack off
 * (Ivan, 2026-12-14: "why it doesn't show the waveform when No preset is set
 * even if I start from something"). The tap holds the capture while it is on
 * screen, reads through an analyser of its own, and leaves nothing connected
 * behind.
 */

import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import type { MutableRefObject } from 'react';
import {
  useAnalysisTap,
  useLiveAudioControl,
} from '../../../renderer/audio/LiveAudioContext';
import HeardSpectrum, {
  type ISpectrumTap,
} from '../../../renderer/dsp/HeardSpectrum';

jest.mock('../../../renderer/audio/LiveAudioContext', () => ({
  useAnalysisTap: jest.fn(),
  useLiveAudioControl: jest.fn(),
}));

const makeTap = (sampleRate: number) => {
  const analyser = { fftSize: 0, minDecibels: 0, maxDecibels: 0 };
  const source = { connect: jest.fn(), disconnect: jest.fn() };
  const context = { sampleRate, createAnalyser: jest.fn(() => analyser) };
  return { analyser, source, context };
};

const holder = (): MutableRefObject<ISpectrumTap | undefined> => ({
  current: undefined,
});

describe('the sound as heard, for the Curve’s graph', () => {
  const release = jest.fn();
  const claim = jest.fn(() => release);

  beforeEach(() => {
    release.mockClear();
    claim.mockClear();
    jest.mocked(useLiveAudioControl).mockReturnValue({
      claim,
    } as unknown as ReturnType<typeof useLiveAudioControl>);
  });

  it('holds the capture while it is on screen, and lets it go after', () => {
    jest.mocked(useAnalysisTap).mockReturnValue(undefined);
    const { unmount } = render(
      <HeardSpectrum into={holder()} onArrive={() => undefined} />,
    );
    expect(claim).toHaveBeenCalledWith('display');
    expect(release).not.toHaveBeenCalled();
    unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('answers nothing until there is a capture to tap', () => {
    jest.mocked(useAnalysisTap).mockReturnValue(undefined);
    const into = holder();
    const onArrive = jest.fn();
    render(<HeardSpectrum into={into} onArrive={onArrive} />);
    expect(into.current).toBeUndefined();
    expect(onArrive).not.toHaveBeenCalled();
  });

  it('reads the capture through an analyser of its own, at the capture’s rate', () => {
    const tap = makeTap(44_100);
    jest
      .mocked(useAnalysisTap)
      .mockReturnValue(tap as unknown as ReturnType<typeof useAnalysisTap>);
    const into = holder();
    const onArrive = jest.fn();
    const { unmount } = render(
      <HeardSpectrum into={into} onArrive={onArrive} />,
    );
    expect(tap.context.createAnalyser).toHaveBeenCalledTimes(1);
    expect(tap.source.connect).toHaveBeenCalledWith(tap.analyser);
    expect(into.current).toEqual({
      analyser: tap.analyser,
      sampleRate: 44_100,
    });
    // The graph's loop is re-armed by a render: the arrival asks for one.
    expect(onArrive).toHaveBeenCalledTimes(1);

    unmount();
    expect(tap.source.disconnect).toHaveBeenCalledWith(tap.analyser);
    expect(into.current).toBeUndefined();
  });

  it('moves to a new capture and leaves the old one unconnected', () => {
    const first = makeTap(48_000);
    const second = makeTap(96_000);
    const tapped = jest.mocked(useAnalysisTap);
    tapped.mockReturnValue(
      first as unknown as ReturnType<typeof useAnalysisTap>,
    );
    const into = holder();
    const onArrive = jest.fn();
    const { rerender } = render(
      <HeardSpectrum into={into} onArrive={onArrive} />,
    );
    tapped.mockReturnValue(
      second as unknown as ReturnType<typeof useAnalysisTap>,
    );
    rerender(<HeardSpectrum into={into} onArrive={onArrive} />);
    expect(first.source.disconnect).toHaveBeenCalledWith(first.analyser);
    expect(into.current).toEqual({
      analyser: second.analyser,
      sampleRate: 96_000,
    });
    expect(onArrive).toHaveBeenCalledTimes(2);
  });

  it('closes quietly over a capture that stopped first, and still throws what is not that', () => {
    // Ivan's window, 2026-12-16 16:22: the DSP page closing after the capture
    // had stopped threw InvalidAccessError from this unmount, three times,
    // and the window's recovery gave up.
    const stopped = makeTap(48_000);
    stopped.source.disconnect.mockImplementation(() => {
      throw new DOMException(
        'the given destination is not connected',
        'InvalidAccessError',
      );
    });
    jest
      .mocked(useAnalysisTap)
      .mockReturnValue(stopped as unknown as ReturnType<typeof useAnalysisTap>);
    const into = holder();
    const first = render(
      <HeardSpectrum into={into} onArrive={() => undefined} />,
    );
    expect(() => first.unmount()).not.toThrow();
    expect(into.current).toBeUndefined();

    // The control: any other failure is still a failure.
    const broken = makeTap(48_000);
    broken.source.disconnect.mockImplementation(() => {
      throw new DOMException('something else', 'InvalidStateError');
    });
    jest
      .mocked(useAnalysisTap)
      .mockReturnValue(broken as unknown as ReturnType<typeof useAnalysisTap>);
    const second = render(
      <HeardSpectrum into={holder()} onArrive={() => undefined} />,
    );
    expect(() => second.unmount()).toThrow('something else');
  });
});
