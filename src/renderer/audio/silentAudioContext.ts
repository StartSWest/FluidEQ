/**
 * An `AudioContext` that renders to no output device: for a context that
 * only listens (a capture's analysers, a decode, a clock) and never plays.
 *
 * A context made with the default sink opens a real playback stream on the
 * PC's output the moment it runs, even with nothing connected to its
 * destination, and Windows treats it as one more stream to process. On an
 * output whose driver adds a per-stream effect — Razer's THX Spatial Audio
 * on Ivan's headset is one — every such stream is another instance of that
 * effect inside `audiodg.exe`'s single audio pass, beside the FluidEQ
 * Engine. Measured on 2026-12-01: the silent stream FluidWallpapers' music
 * analysis added took audiodg from 21% to 39% of a core, and the crackles
 * came with it; FluidEQ's own live capture added one more.
 *
 * `sinkId: { type: 'none' }` (Chromium 110+) keeps the context's clock,
 * analysers and worklets running in real time — measured 1.501 s of audio
 * clock in 1.500 s — and opens no stream at all.
 */
const createSilentAudioContext = (
  options: AudioContextOptions = {},
): AudioContext => {
  // `sinkId` is in Chromium and the Web Audio spec but not yet in
  // TypeScript's DOM library, so the options are widened here, once.
  const silent: AudioContextOptions & { sinkId: { type: 'none' } } = {
    ...options,
    sinkId: { type: 'none' },
  };
  return new AudioContext(silent);
};

export default createSilentAudioContext;
