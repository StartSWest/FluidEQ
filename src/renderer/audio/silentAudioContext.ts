/**
 * An `AudioContext` that renders to no output device: for a context that
 * only listens (a capture's analysers, a decode, a clock) and never plays.
 *
 * A context made with the default sink opens a real playback stream on the
 * PC's output the moment it runs, even with nothing connected to its
 * destination: a new session appears on the output for it, and Windows
 * mixes it with everything else for as long as it runs. A context that only
 * listens has no business there. It was suspected in the crackles of
 * 2026-12-01 and is NOT their measured cause: one extra silent stream, fed
 * zeros as Chromium feeds it, cost audiodg nothing measurable against the
 * minute-to-minute spread on Ivan's Razer headset (THX Spatial Audio on).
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
