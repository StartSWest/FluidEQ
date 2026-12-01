/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IShareLogger } from '../../common/desktopShare/protocol';
import type { IShareChannel } from './shareDeps';

/**
 * Whether the launch restore may bring FluidEQ's backgrounds back
 * (FluidWallpapers' one-engine design, §5.5 steps 1 and 4; its
 * engine-priority spec, §8.2): once the channel has settled, and with no
 * peer heard, once the one check for its helper has answered. Never on a
 * clock.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

export interface ILaunchGateDeps {
  channel: IShareChannel;
  helperRunning(): Promise<boolean>;
  /** The peer's `state` has been heard on this connection. */
  heard(): boolean;
  /** The peer's engine plays everything while it runs (`send`). */
  sendPeer(): boolean;
  /** Our desk waits for the other app's helper, which runs. */
  held(): void;
  logger: IShareLogger;
}

export const createLaunchGate = ({
  channel,
  helperRunning,
  heard,
  sendPeer,
  held,
  logger,
}: ILaunchGateDeps) => {
  let warnedCheck = false;

  /** Whether the other app's helper runs here; a check that fails is no. */
  const otherHelperRuns = async (): Promise<boolean> => {
    try {
      return await helperRunning();
    } catch (error) {
      if (!warnedCheck) {
        warnedCheck = true;
        logger.warn(
          `Desktop sharing: FluidWallpapers could not be looked for (${String(error)}); backgrounds come back`,
        );
      }
      return false;
    }
  };

  /** False: FluidWallpapers plays here, or is about to; ours stays off. */
  const answer = (): boolean | undefined => {
    if (sendPeer()) {
      // Engine priority: its engine plays while it runs; nothing of ours
      // comes back (the coordinator sends it what it misses).
      logger.info(
        'Desktop sharing: FluidWallpapers runs; its engine plays, ours stays off',
      );
      return false;
    }
    // Its state is the word once heard.
    return heard() ? true : undefined;
  };

  return async (): Promise<boolean> => {
    const link = channel.link();
    if (!link) {
      // FluidWallpapers is not installed: exactly as before.
      return true;
    }
    await link.settled();
    const settled = answer();
    if (settled !== undefined) {
      return settled;
    }
    const runs = await otherHelperRuns();
    // It may have spoken while its helper was looked for.
    const spoke = answer();
    if (spoke !== undefined) {
      return spoke;
    }
    if (runs) {
      held();
      logger.info(
        "Desktop sharing: FluidWallpapers' desktop runs here; ours waits",
      );
    }
    return !runs;
  };
};
