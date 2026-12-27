/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How far behind each second output plays, as the card shows it: the
 * engine's own figure at once, a copy's buffer as an average, and no figure
 * for an output whose engine reports none.
 */

import { act, renderHook } from '@testing-library/react';
import { useOutputDelays } from '../../../renderer/audio/useOutputDelays';

it('shows the engine’s delay at once, and none when no report is current', () => {
  const { result } = renderHook(() => useOutputDelays());

  act(() => result.current.report('B', 36, 'engine'));
  expect(result.current.delays).toEqual({ B: 36 });
  // A change of effects shows as it is, never averaged with the one before.
  act(() => result.current.report('B', 49, 'engine'));
  expect(result.current.delays).toEqual({ B: 49 });
  expect(result.current.delayKinds).toEqual({ B: 'engine' });

  act(() => result.current.report('B', 0, 'unavailable'));
  expect(result.current.delays).toEqual({});
  expect(result.current.delayKinds).toEqual({ B: 'unavailable' });
});

it('shows a copy’s buffer as an average that moves only when the delay does', () => {
  const { result } = renderHook(() => useOutputDelays());

  act(() => result.current.report('B', 41.6));
  expect(result.current.delays).toEqual({ B: 42 });
  expect(result.current.delayKinds).toEqual({ B: 'buffer' });
  // A reading that does not move the average by a step worth reading is
  // not a redraw (`steadyReadout.ts`).
  const shown = result.current.delays;
  act(() => result.current.report('B', 43));
  expect(result.current.delays).toBe(shown);
});

it('starts the average afresh when an output changes the way it plays', () => {
  const { result } = renderHook(() => useOutputDelays());
  act(() => result.current.report('B', 200));
  act(() => result.current.report('B', 36, 'engine'));

  // Back to a copy: its first reading is shown as it is, not pulled toward
  // the 200 of the copy before.
  act(() => result.current.report('B', 60));

  expect(result.current.delays).toEqual({ B: 60 });
});

it('forgets what stopped, keeps what plays, and starts a stopped one afresh', () => {
  const { result } = renderHook(() => useOutputDelays());
  act(() => {
    result.current.report('B', 200);
    result.current.report('C', 36, 'engine');
  });

  act(() =>
    result.current.keepOnly(
      (guid) => guid === 'C',
      () => false,
    ),
  );

  expect(result.current.delays).toEqual({ C: 36 });
  act(() => result.current.report('B', 60));
  expect(result.current.delays).toEqual({ B: 60, C: 36 });
});

it('keeps the average of an output that is opening again', () => {
  const { result } = renderHook(() => useOutputDelays());
  act(() => result.current.report('B', 200));

  act(() =>
    result.current.keepOnly(
      () => false,
      (guid) => guid === 'B',
    ),
  );

  // Not running, so no figure; opening, so its average is not thrown away:
  // the next reading is weighed against the ones before it. Started
  // afresh, it would be shown as it is, 260.
  expect(result.current.delays).toEqual({});
  act(() => result.current.report('B', 260));
  expect(result.current.delays.B).toBeGreaterThan(200);
  expect(result.current.delays.B).toBeLessThan(260);
});

it('forgets everything at once', () => {
  const { result } = renderHook(() => useOutputDelays());
  act(() => {
    result.current.report('B', 200);
    result.current.report('C', 36, 'engine');
  });

  act(() => result.current.clear());

  expect(result.current.delays).toEqual({});
  expect(result.current.delayKinds).toEqual({});
  act(() => result.current.report('B', 60));
  expect(result.current.delays).toEqual({ B: 60 });
});
