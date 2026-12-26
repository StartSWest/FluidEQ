import raiseAboveNormal, { type IPriorityDeps } from '../processPriority';

/**
 * The DSP host plays the Library, so it runs above normal priority: every
 * thread in it is on the way to the speakers — the decoder that keeps the
 * device's ring filled, the voice cleaner's worker, the telemetry the meters
 * read — and none of them may wait behind a desktop wallpaper's frame
 * (Ivan, 2026-12-01: "we need to ensure fluid sound engine have better cpu
 * priority than the wallpapers").
 *
 * The device thread itself is already in MMCSS's Pro Audio task
 * (`wasapi_backend.cpp`), measured at priority 24; the process class lifts
 * the rest of the host from 8 to 10, over the normal-priority renderers and
 * the below-normal wallpapers.
 */
export const raiseDspHostPriority = (
  pid: number | undefined,
  deps?: IPriorityDeps,
): void => raiseAboveNormal(pid, 'The DSP host', deps);
