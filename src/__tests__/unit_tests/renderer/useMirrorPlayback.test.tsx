import { act, renderHook } from '@testing-library/react';
import type { ICaptureGraph } from '../../../renderer/graph/useLiveOutputSpectrum';
import {
  useMirrorPlayback,
  IDesiredMirror,
} from '../../../renderer/audio/useMirrorPlayback';
import {
  startOutputMirror,
  IOutputMirror,
} from '../../../renderer/audio/outputMirror';

jest.mock('../../../renderer/audio/outputMirror', () => ({
  startOutputMirror: jest.fn(),
  MAX_MIRROR_VOLUME: 1,
}));
const start = jest.mocked(startOutputMirror);
const wanted: IDesiredMirror = { guid: 'B', sinkId: 'B' };
const output = (): IOutputMirror => ({
  sinkId: 'B',
  stop: jest.fn(),
  setVolume: jest.fn(),
});
/** The capture every mirror of the page is fanned out from. */
const capture = {} as ICaptureGraph;
beforeEach(() => {
  start.mockReset();
});

it('stops a late Web Audio start from the old main without disconnecting the new mirror', async () => {
  let finish: (mirror: IOutputMirror) => void = () => undefined;
  start.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const onError = jest.fn();
  const { result, rerender, unmount } = renderHook(
    ({ source }) => useMirrorPlayback([wanted], {}, capture, source, onError),
    { initialProps: { source: 'A' } },
  );
  const current = output();
  start.mockResolvedValueOnce(current);
  await act(async () => {
    rerender({ source: 'C' });
  });
  expect(result.current.runningGuids).toEqual(['B']);
  const stale = output();
  await act(async () => {
    finish(stale);
  });
  expect(stale.stop).toHaveBeenCalledTimes(1);
  expect(current.stop).not.toHaveBeenCalled();
  expect(onError).not.toHaveBeenCalled();
  unmount();
  expect(current.stop).toHaveBeenCalledTimes(1);
});

it('plays nothing without a capture to fan out, and starts once there is one', async () => {
  start.mockResolvedValue(output());
  const { result, rerender } = renderHook(
    ({ heard }: { heard: ICaptureGraph | undefined }) =>
      useMirrorPlayback([wanted], {}, heard, 'A', jest.fn()),
    { initialProps: { heard: undefined as ICaptureGraph | undefined } },
  );
  await act(async () => undefined);
  expect(start).not.toHaveBeenCalled();
  await act(async () => rerender({ heard: capture }));
  expect(start).toHaveBeenCalledTimes(1);
  expect(start.mock.calls[0][0].capture).toBe(capture);
  expect(result.current.runningGuids).toEqual(['B']);
});

it('does not adopt a cancelled start when the same device is quickly enabled again', async () => {
  let finish: (mirror: IOutputMirror) => void = () => undefined;
  start.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const current = output();
  start.mockResolvedValue(current);
  const { result, rerender, unmount } = renderHook(
    ({ desired }) => useMirrorPlayback(desired, {}, capture, 'A', jest.fn()),
    { initialProps: { desired: [wanted] } },
  );
  rerender({ desired: [] });
  rerender({ desired: [wanted] });
  const stale = output();
  await act(async () => {
    finish(stale);
  });
  expect(stale.stop).toHaveBeenCalledTimes(1);
  expect(start).toHaveBeenCalledTimes(2);
  expect(result.current.runningGuids).toEqual(['B']);
  unmount();
  expect(current.stop).toHaveBeenCalledTimes(1);
});

it('reports a failed start once instead of retrying forever until the user toggles it', async () => {
  start.mockRejectedValue(new Error('unavailable'));
  const onError = jest.fn();
  const { rerender, unmount } = renderHook(
    ({ desired }) => useMirrorPlayback(desired, {}, capture, 'A', onError),
    { initialProps: { desired: [wanted] } },
  );
  await act(async () => undefined);
  rerender({ desired: [{ ...wanted }] });
  expect(start).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledTimes(1);
  rerender({ desired: [] });
  await act(async () => {
    rerender({ desired: [wanted] });
  });
  expect(start).toHaveBeenCalledTimes(2);
  unmount();
});

it('keeps each running output’s delay as an average, and forgets it when it stops', async () => {
  const running = output();
  start.mockResolvedValueOnce(running);
  const { result, rerender } = renderHook(
    ({ desired }) => useMirrorPlayback(desired, {}, capture, 'A', jest.fn()),
    { initialProps: { desired: [wanted] } },
  );
  await act(async () => undefined);
  const { onDelay } = start.mock.calls[0][0];
  expect(onDelay).toBeDefined();
  act(() => onDelay?.(41.6));
  expect(result.current.delays).toEqual({ B: 42 });
  // A reading that does not move the average by a step worth reading is
  // not a redraw (`steadyReadout.ts`).
  act(() => onDelay?.(43));
  expect(result.current.delays).toEqual({ B: 42 });
  await act(async () => {
    rerender({ desired: [] });
  });
  expect(result.current.delays).toEqual({});
  expect(running.stop).toHaveBeenCalledTimes(1);
});
