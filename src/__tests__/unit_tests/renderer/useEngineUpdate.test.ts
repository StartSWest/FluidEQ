/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * When the window offers the engine update. The status it hangs on is read
 * again after every engine action, so an offer made on every read that said
 * "ready" would bring back a notice somebody had just put off.
 */

import { act, fireEvent, renderHook, waitFor } from '@testing-library/react';
import type { IAudioRestartOutcome } from 'common/audioEngine';
import ChannelEnum from 'common/channels';
import { DSP_OPEN_SECTION_KEY } from 'renderer/dsp/openSection';
import { noteSoundRequest } from 'renderer/utils/soundAction';
import { useEngineUpdate } from 'renderer/utils/useEngineUpdate';

const outcome = (ok: boolean, declined = false): IAudioRestartOutcome => ({
  ok,
  declined,
});

const mount = (
  isReady: boolean,
  perform = jest.fn(async () => outcome(true)),
) =>
  renderHook(({ ready }) => useEngineUpdate(ready, perform), {
    initialProps: { ready: isReady },
  });

describe('useEngineUpdate', () => {
  it('offers nothing while there is nothing to install', () => {
    const { result } = mount(false);
    expect(result.current.isOpen).toBe(false);
  });

  it('offers the update as soon as there is one', () => {
    const { result } = mount(true);
    expect(result.current.isOpen).toBe(true);
    expect(result.current.phase).toBe('ask');
  });

  it('does not bring back an offer that was put off while the answer stays yes', () => {
    const { result, rerender } = mount(true);
    act(() => result.current.close());

    rerender({ ready: true });
    expect(result.current.isOpen).toBe(false);
  });

  it('offers it again when the answer turns to yes again', () => {
    const { result, rerender } = mount(true);
    act(() => result.current.close());

    rerender({ ready: false });
    rerender({ ready: true });
    expect(result.current.isOpen).toBe(true);
  });

  // Switching to Equalizer APO, or the installed engine becoming this app's
  // some other way, left an offer on screen that could only restart audio
  // for nothing.
  it('withdraws an offer nobody answered once there is nothing to install', () => {
    const { result, rerender } = mount(true);
    expect(result.current.isOpen).toBe(true);

    rerender({ ready: false });
    expect(result.current.isOpen).toBe(false);
  });

  it('keeps a finished update on screen when the answer turns to no', async () => {
    const perform = jest.fn(async () => outcome(true));
    const { result, rerender } = mount(true, perform);
    await act(() => result.current.run());

    rerender({ ready: false });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.phase).toBe('done');
  });

  // The update reads the status again before it resolves, so "no" arrives
  // while it is still running; the failure it then reports must stay.
  it('keeps a failure that arrives after the answer turned to no', async () => {
    let finish: (value: IAudioRestartOutcome) => void = () => undefined;
    const perform = jest.fn(
      () =>
        new Promise<IAudioRestartOutcome>((resolve) => {
          finish = resolve;
        }),
    );
    const { result, rerender } = mount(true, perform);
    let running: Promise<void> = Promise.resolve();
    act(() => {
      running = result.current.run();
    });

    rerender({ ready: false });
    expect(result.current.isOpen).toBe(true);
    await act(async () => {
      finish(outcome(false));
      await running;
    });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.phase).toBe('failed');
  });

  it('runs the update and says it is done', async () => {
    const perform = jest.fn(async () => outcome(true));
    const { result } = mount(true, perform);

    await act(() => result.current.run());

    expect(perform).toHaveBeenCalledTimes(1);
    expect(result.current.phase).toBe('done');
  });

  it('brings the notice back by itself when the update fails while put away', async () => {
    const perform = jest.fn(async () => outcome(false, true));
    const { result } = mount(true, perform);
    act(() => result.current.close());

    await act(() => result.current.run());

    await waitFor(() => expect(result.current.isOpen).toBe(true));
    expect(result.current.phase).toBe('failed');
    expect(result.current.outcome).toEqual(outcome(false, true));
  });

  describe('after "Not now"', () => {
    const pressed = (isActive: boolean) =>
      Object.defineProperty(navigator, 'userActivation', {
        configurable: true,
        value: { isActive },
      });
    const change = (channel: ChannelEnum) =>
      act(() => noteSoundRequest(channel));
    const putOff = () => {
      const mounted = mount(true);
      act(() => mounted.result.current.close());
      return mounted;
    };

    beforeEach(() => {
      pressed(true);
      window.localStorage.clear();
    });

    it('comes back when the sound is next changed', () => {
      const { result } = putOff();
      change(ChannelEnum.GET_STATE);
      expect(result.current.isOpen).toBe(false);

      change(ChannelEnum.SET_FILTER_GAIN);
      expect(result.current.isOpen).toBe(true);
    });

    it('comes back once for each part of the sound, and once for each filter', () => {
      const { result } = putOff();
      const isBroughtBackBy = (channel: ChannelEnum) => {
        change(channel);
        const { isOpen } = result.current;
        act(() => result.current.close());
        return isOpen;
      };
      expect(isBroughtBackBy(ChannelEnum.SET_FILTER_GAIN)).toBe(true);
      expect(isBroughtBackBy(ChannelEnum.SET_FILTER_QUALITY)).toBe(false);
      expect(isBroughtBackBy(ChannelEnum.LOAD_PRESET)).toBe(true);

      window.localStorage.setItem(DSP_OPEN_SECTION_KEY, 'room');
      expect(isBroughtBackBy(ChannelEnum.SET_SYSTEM_DSP_CHAIN)).toBe(true);
      expect(isBroughtBackBy(ChannelEnum.SET_SYSTEM_DSP_CHAIN)).toBe(false);
      window.localStorage.setItem(DSP_OPEN_SECTION_KEY, 'dialogue');
      expect(isBroughtBackBy(ChannelEnum.SET_SYSTEM_DSP_CHAIN)).toBe(true);
    });

    it('stays away while the app changes the sound by itself', () => {
      const { result } = putOff();
      pressed(false);
      change(ChannelEnum.SET_SYSTEM_DSP_CHAIN);
      expect(result.current.isOpen).toBe(false);
    });

    it('waits for the slider to be let go', () => {
      const { result } = putOff();
      fireEvent.pointerDown(document.body);
      change(ChannelEnum.SET_FILTER_GAIN);
      expect(result.current.isOpen).toBe(false);

      fireEvent.pointerUp(document.body);
      expect(result.current.isOpen).toBe(true);
    });

    it('says nothing once the engine is this version’s', () => {
      const { result, rerender } = putOff();
      fireEvent.keyDown(document.body, { code: 'ArrowUp' });
      change(ChannelEnum.SET_FILTER_GAIN);
      rerender({ ready: false });
      fireEvent.keyUp(document.body, { code: 'ArrowUp' });
      change(ChannelEnum.LOAD_PRESET);
      expect(result.current.isOpen).toBe(false);
    });
  });
});
