import { constants, setPriority } from 'os';
import log from 'electron-log';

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
 * the below-normal wallpapers. Windows only: raising a process elsewhere
 * needs privileges a user's app does not have.
 */
export interface IHostPriorityDeps {
  platform: NodeJS.Platform;
  setPriority(pid: number, priority: number): void;
}

const systemDeps: IHostPriorityDeps = {
  platform: process.platform,
  setPriority,
};

/** Raises the host `pid` to above normal; says so once if Windows refuses. */
export const raiseDspHostPriority = (
  pid: number | undefined,
  deps: IHostPriorityDeps = systemDeps,
): void => {
  if (deps.platform !== 'win32' || pid === undefined || pid <= 0) {
    return;
  }
  try {
    deps.setPriority(pid, constants.priority.PRIORITY_ABOVE_NORMAL);
  } catch (error: unknown) {
    log.warn(
      `The DSP host (pid ${pid}) stays at normal priority: ${String(error)}`,
    );
  }
};
