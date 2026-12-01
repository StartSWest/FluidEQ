/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IShareLogger,
  IShareScene,
} from '../../common/desktopShare/protocol';
import type { IPeerLink } from './peerLink';

/**
 * What FluidEQ's desktop-sharing coordinator (`desktopShare.ts`) is made
 * from. FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

/** The channel, as FluidEQ has it now (`shareChannel.ts`). */
export interface IShareChannel {
  /** The link while FluidWallpapers is installed; none otherwise. */
  link(): IPeerLink | undefined;
  /** A trigger (§5.2.4): FluidWallpapers looked for, the link made or retried. */
  trigger(): void;
  /** A link was made: listen to it. Returns how to stop. */
  onLink(listener: (link: IPeerLink) => void): () => void;
}

export interface IDesktopShareDeps {
  channel: IShareChannel;
  /**
   * Today's check (§5.5 step 4), awaited, only while FluidWallpapers is
   * installed and has not been heard: its desktop helper runs here.
   */
  helperRunning(): Promise<boolean>;
  /** Our scene for the peer, or none when it cannot be said. */
  sceneOf(lookId: string): IShareScene | undefined;
  /** The look is one of the member's own scenes (a `local` one). */
  isOwnScene(lookId: string): boolean;
  /**
   * One of the member's own scenes as the pack FluidEQ plays, UTF-8 JSON;
   * none for any other look, or one that does not load (engine priority).
   */
  ownPack(lookId: string): string | undefined;
  /** A take's id (`peerCrypto.ts`'s `newTakeId`); also a set's and a want's. */
  newTakeId(): string;
  logger?: IShareLogger;
}
