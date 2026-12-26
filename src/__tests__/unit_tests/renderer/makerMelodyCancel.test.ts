/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { analyzeKaraokeWithSwiftF0 } from 'renderer/karaoke/makerAi/swiftF0Notes';

jest.mock('renderer/karaoke/makerAi/audio', () => ({
  decodeMono: () => Promise.resolve(new Float32Array(1_600)),
}));

const original = window.electron;
afterEach(() => {
  window.electron = original;
});

/**
 * Cancelling the melody. Main was never told, and its next report brought the
 * bar back in a run nothing would end: the Maker could not be closed.
 */
it('stops main, and passes on nothing it still had to say', async () => {
  let report: (progress: object) => void = () => undefined;
  let fail: (error: Error) => void = () => undefined;
  const cancelKaraokePitch = jest.fn(() =>
    // What main sends while the chunk on the GPU comes back, then its end.
    Promise.resolve().then(() => {
      report({ stage: 'detect', fraction: 0.5 });
      fail(new Error('Error invoking remote method: AbortError'));
      return undefined;
    }),
  );
  let asked: () => void = () => undefined;
  const isAsked = new Promise<void>((resolve) => {
    asked = resolve;
  });
  window.electron = {
    ipcRenderer: {
      cancelKaraokePitch,
      onKaraokePitchProgress: (listener: typeof report) => {
        report = listener;
        return () => undefined;
      },
      detectKaraokePitch: () => {
        asked();
        return new Promise((_resolve, reject) => {
          fail = reject;
        });
      },
    },
  } as unknown as typeof window.electron;
  const onProgress = jest.fn();
  const controller = new AbortController();
  const run = analyzeKaraokeWithSwiftF0(
    new File([new Uint8Array(4)], 'song.mp3'),
    onProgress,
    controller.signal,
  );
  await isAsked;
  report({ stage: 'detect', fraction: 0.1 });
  const said = onProgress.mock.calls.length;
  expect(said).toBeGreaterThan(2);

  controller.abort();

  await expect(run).rejects.toMatchObject({ name: 'AbortError' });
  expect(cancelKaraokePitch).toHaveBeenCalledTimes(1);
  expect(onProgress).toHaveBeenCalledTimes(said);
});
