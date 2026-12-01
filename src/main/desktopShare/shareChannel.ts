/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IShareLogger } from '../../common/desktopShare/protocol';
import type { IShareChannel } from './desktopShare';
import type { IPeerLink } from './peerLink';

/**
 * Desktop sharing's link, there only while FluidWallpapers is installed
 * (FluidWallpapers' one-engine design, §5.2.4). FluidWallpapers is looked
 * for at exactly four moments, each an event FluidEQ already has, never on
 * a clock and never by polling:
 * - **at launch** (`start`): installed, the link starts; not, nothing does;
 * - **before each background FluidEQ places** (`trigger`): one installed
 *   since launch is found here, and a link with no peer listens or connects
 *   again;
 * - **at FluidWallpapers' handshake**: a copy no longer installed (a stale
 *   one) is hung up on, and the link closed;
 * - **when the pipe breaks**: uninstalled meanwhile, the link closes until a
 *   later yes.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

export interface IShareChannelDeps {
  installed(): boolean;
  /** A new link, not started. */
  makeLink(): IPeerLink;
  logger?: IShareLogger;
}

export interface IAppShareChannel extends IShareChannel {
  /** At launch: FluidWallpapers looked for, and the link started if it is here. */
  start(): void;
}

export const createShareChannel = ({
  installed,
  makeLink,
  logger = console,
}: IShareChannelDeps): IAppShareChannel => {
  let current: IPeerLink | undefined;
  let started = false;
  const listeners = new Set<(link: IPeerLink) => void>();

  /** The link closed for good: none until FluidWallpapers is found again. */
  const letGo = (link: IPeerLink) => {
    if (current !== link) {
      return;
    }
    current = undefined;
    logger.info(
      'Desktop sharing: FluidWallpapers is not installed; nothing listens',
    );
    link.close('other');
  };

  const open = () => {
    const link = makeLink();
    current = link;
    // Ours first, so a stale copy is hung up on before anything is said.
    link.onConnected(() => {
      if (!installed()) {
        letGo(link);
      }
    });
    link.onDisconnected(() => {
      if (!installed()) {
        letGo(link);
      }
    });
    listeners.forEach((listener) => listener(link));
    link.start();
  };

  return {
    start: () => {
      if (started) {
        return;
      }
      started = true;
      if (installed()) {
        open();
      }
    },
    link: () => current,
    trigger: () => {
      if (!started) {
        return;
      }
      if (current) {
        if (!current.peer()) {
          current.retry();
        }
        return;
      }
      if (installed()) {
        logger.info(
          'Desktop sharing: FluidWallpapers was installed; listening',
        );
        open();
      }
    },
    onLink: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};
