/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  keeperOf,
  mergeDesk,
  peerReads,
  type ICommandMessage,
  type IShareLogger,
  type IShareScene,
  type IStateMessage,
  type TShareMessage,
} from '../../common/desktopShare/protocol';
import type { IDeskControl, IWallpaperSharing } from '../wallpaper/sharing';
import {
  adoptionPlan,
  planDesk,
  type IPlanInput,
  type TTieKeeps,
} from './deskPlan';
import type { IPeerLink } from './peerLink';
import { ourState, rectOf, screensOf } from './ourDesk';
import { commandOf, heldTargets, peerScreenOn } from './shareView';
import { createTakes } from './takes';

/**
 * FluidEQ's side of desktop sharing with FluidWallpapers (FluidWallpapers'
 * one-engine design, §5; FluidEQ's tasks, §9.3): one app's engine plays every
 * monitor; the other reads, shows the same desk as its own, and takes the
 * whole desktop over when the person sets a scene in it.
 *
 * With every peer that reads `state` (`show`, FEQ-2):
 * - **Our desk, told** at once, then after every change, only when it
 *   changed, the latest once a full pipe drains.
 * - **Its desk, read.** While its engine is on, every monitor it plays is
 *   shown as our own (`shownOn`), and nothing of ours starts (`holds`).
 * - **One engine** (§5.5 step 5): both on, the desk with the newest
 *   `claimedAt` keeps playing (a tie: FluidEQ's). Asked at every state of its
 *   and every change of ours, so it holds whichever came on last.
 * - **Launch** (§5.5 steps 1 and 4): the restore waits for the channel to
 *   settle; with no peer heard, one check for its helper answers.
 *
 * With a peer that also declared `share` (FEQ-3):
 * - **A set while it plays is a take** (§5.4), one at a time; granted, every
 *   monitor plays the desk, its running scenes and the new choice.
 * - **Its take**: a person's is granted once every window of ours is off the
 *   desktop (synchronously) and our engine off is told; an automatic one is
 *   denied while we play. Two at once: the take order decides.
 * - **Commands** (§5.7) both ways: our Pause, Resume and Stop of its
 *   monitors go to it; its commands act on the monitors we play.
 * - **Adoption** (§5.5 step 3): reading, its desk is saved as ours where our
 *   library plays it; playing, its newer saved choices play on their monitors.
 * - **Carry-on** (§5.6, Ivan's decision 2): it going while it played, or its
 *   engine going off with scenes on the desk, makes us play its desk; what we
 *   cannot play gets our own last choice there, or nothing, silently.
 * - **Launch** (§5.5 step 2): both reading with something on the merged
 *   desk, an automatic take, then the merged desk.
 *
 * A `show` peer alone: a set while it plays is kept, and plays when it goes
 * (our desk comes back then); it is sent no take or command.
 *
 * No clock anywhere: every step answers an event of the link's, the
 * manager's, or the person's. FluidEQ's own, not a copied file.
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
  /** A take's id (`peerCrypto.ts`'s `newTakeId`). */
  newTakeId(): string;
  logger?: IShareLogger;
}

export const createDesktopShare = ({
  channel,
  helperRunning,
  sceneOf,
  newTakeId,
  logger = console,
}: IDesktopShareDeps): IWallpaperSharing => {
  let desk: IDeskControl | undefined;
  /** The peer's latest `state`, while it is connected. */
  let theirs: IStateMessage | undefined;
  /** Our last `state` line on this connection: never sent twice. */
  let lastSent: string | undefined;
  /** Which engine keeps the desktop while both are on (§5.5 step 5). */
  let bothOnVerdict: 'ours' | 'theirs' | undefined;
  /** The launch held our desk back for the other app's helper (step 4). */
  let heldAtLaunch = false;
  let warnedCheck = false;
  /** We granted the peer's take: nothing of ours starts until it plays or goes. */
  let lentToPeer = false;
  let restoredDone = false;
  /** The launch's take was decided on this connection (§5.5 step 2). */
  let launchDecided = false;
  /** Connections, counted: an answer to an older one is not sent. */
  let connection = 0;
  /** The peer of this connection declared `share`, kept for when it goes. */
  let peerShared = false;
  /** The peer's choices asked about and not played, never asked again. */
  const tried = new Set<string>();

  const peerPlays = () => theirs !== undefined && theirs.engine !== 'off';
  const holds = () => peerPlays() || lentToPeer;
  /** The peer takes, commands and carries on (§5.10). */
  const sharePeer = () => peerReads(channel.link()?.peer(), 'take');

  const inputOf = (current: IDeskControl): IPlanInput => ({
    displays: current.displays(),
    saved: current.savedScreens(),
    cleared: current.clearedScreens(),
    own: current.ownScreens(),
    sceneOf,
    playable: current.playable,
  });

  /** Our desk to the peer, if it reads it and it changed; latest only. */
  const tell = () => {
    const link = channel.link();
    const peer = link?.peer();
    if (!link || !desk || !peer || !peerReads(peer, 'state')) {
      return;
    }
    if (link.congested()) {
      // `onDrain` sends whatever is latest then.
      return;
    }
    const state = ourState(inputOf(desk));
    const line = JSON.stringify(state);
    if (line !== lastSent && link.send(state)) {
      lastSent = line;
    }
  };

  /** Both engines on: ours stops if the peer's desk is newer. Decided once. */
  const settleEngines = () => {
    const peer = channel.link()?.peer();
    const held = desk?.held() ?? [];
    if (!desk || !peer || !theirs || !peerPlays() || held.length === 0) {
      bothOnVerdict = undefined;
      return;
    }
    if (bothOnVerdict) {
      return;
    }
    const keeper = keeperOf(
      { app: 'fluideq', monitors: ourState(inputOf(desk)).monitors },
      { app: peer.app, monitors: theirs.monitors },
    );
    bothOnVerdict = keeper === peer.app ? 'theirs' : 'ours';
    logger.info(
      bothOnVerdict === 'theirs'
        ? 'Desktop sharing: both apps played; the other keeps the desktop, ours stops'
        : 'Desktop sharing: both apps played; ours keeps the desktop',
    );
    if (bothOnVerdict === 'theirs') {
      // Synchronous: every window of ours is off the desktop when it returns.
      desk.lend();
    }
  };

  /** We play the whole desktop now: every monitor of the planned desk. */
  const playTheDesk = (
    theirDesk: IStateMessage['monitors'],
    tieKeeps: TTieKeeps,
  ) => {
    if (desk) {
      desk.applyDesk(planDesk(inputOf(desk), theirDesk, tieKeeps));
    }
  };

  /** The peer's newer choices, kept as ours, played where we play. */
  const adoptNewer = () => {
    if (!desk || !theirs || !sharePeer()) {
      return;
    }
    const plan = adoptionPlan(inputOf(desk), theirs.monitors, tried);
    if (plan.size > 0) {
      desk.applyDesk(plan);
    }
  };

  /** Our desk alone, every monitor saved, dated. */
  const ourNewest = () =>
    desk
      ? Math.max(
          0,
          ...ourState({ ...inputOf(desk), own: [] }).monitors.map(
            (each) => each.claimedAt,
          ),
        )
      : 0;

  const takes = createTakes({
    link: () => channel.link(),
    sharePeer,
    ourNewest,
    weHold: () => (desk?.held().length ?? 0) > 0,
    newTakeId,
    granted: (tieKeeps) => playTheDesk(theirs?.monitors ?? [], tieKeeps),
    lend: () => {
      lentToPeer = true;
      bothOnVerdict = undefined;
      desk?.lend();
      tell();
    },
    logger,
  });
  const { take } = takes;

  /** §5.5 step 2, once per connection: both read, something to play: take it. */
  const considerLaunch = () => {
    if (!desk || !restoredDone || !theirs || !sharePeer() || launchDecided) {
      return;
    }
    launchDecided = true;
    if (peerPlays() || desk.held().length > 0 || takes.pending()) {
      return;
    }
    const screens = screensOf(desk.displays()).map(rectOf);
    const ours = ourState({ ...inputOf(desk), own: [] }).monitors;
    if (mergeDesk(screens, ours, theirs.monitors).some((each) => each.scene)) {
      take('auto', 'ours').catch(() => undefined);
    }
  };

  const onState = (message: IStateMessage) => {
    const first = theirs === undefined;
    const wasPlaying = peerPlays();
    theirs = message;
    if (peerPlays() !== wasPlaying) {
      logger.info(
        peerPlays()
          ? 'Desktop sharing: the other app plays the desktop; ours reads'
          : 'Desktop sharing: the other app stopped playing',
      );
    }
    if (peerPlays()) {
      // It took the desktop we granted: it plays now.
      lentToPeer = false;
    }
    settleEngines();
    desk?.sharingChanged();
    if (first && heldAtLaunch && !peerPlays()) {
      // The launch held our desk back for a helper it now says it does not
      // run: ours comes back (FW-2 review, M1).
      heldAtLaunch = false;
      desk?.reclaim();
    }
    if (sharePeer() && desk) {
      if (peerPlays() || desk.held().length > 0) {
        adoptNewer();
      } else if (
        wasPlaying &&
        !takes.pending() &&
        message.monitors.some((each) => each.scene !== undefined)
      ) {
        // It can no longer play, and its desk holds scenes (§5.6).
        take('auto', 'desk').catch(() => undefined);
      }
      considerLaunch();
    }
    tell();
  };

  const onCommand = (message: ICommandMessage) => {
    if (!desk || !sharePeer()) {
      return;
    }
    // Only monitors we play (§5.3.1): the others are ignored.
    const target = heldTargets(desk, message.rects);
    if (target === undefined) {
      return;
    }
    logger.info(`Desktop sharing: the other app asks ours to ${message.kind}`);
    if (message.kind === 'stop') {
      desk.stopHeld(target);
    } else {
      desk.pauseHeld(target, message.kind === 'pause');
    }
  };

  const onMessage = (message: TShareMessage) => {
    switch (message.type) {
      case 'state':
        onState(message);
        return;
      case 'take': {
        const peer = channel.link()?.peer();
        if (desk && peer) {
          takes.onTake(message, peer.app);
        }
        return;
      }
      case 'ack':
        takes.onAck(message);
        return;
      case 'command':
        onCommand(message);
        break;
      default:
    }
  };

  const onGone = () => {
    const wasPlaying = peerPlays();
    const lent = lentToPeer;
    const lastDesk = theirs?.monitors ?? [];
    const shared = theirs !== undefined && peerShared;
    theirs = undefined;
    lastSent = undefined;
    bothOnVerdict = undefined;
    lentToPeer = false;
    launchDecided = false;
    tried.clear();
    takes.gone();
    if (!desk) {
      return;
    }
    desk.sharingChanged();
    if (shared && (wasPlaying || lent)) {
      // Carry on (§5.6): every monitor as it was, its desk if it played,
      // ours if it never did.
      logger.info(
        'Desktop sharing: the other app went; ours carries the desk on',
      );
      heldAtLaunch = false;
      playTheDesk(wasPlaying ? lastDesk : [], wasPlaying ? 'desk' : 'ours');
      return;
    }
    if (wasPlaying || heldAtLaunch) {
      // A `show` peer played: our saved desk comes back (§5.5 step 4).
      heldAtLaunch = false;
      logger.info('Desktop sharing: the other app went; our desk comes back');
      desk.reclaim();
    }
  };

  channel.onLink((link) => {
    link.onConnected((peer) => {
      connection += 1;
      lastSent = undefined;
      launchDecided = false;
      tried.clear();
      peerShared = peerReads(peer, 'take');
      tell();
    });
    link.onMessage(onMessage);
    link.onDisconnected(onGone);
    link.onDrain(tell);
  });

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

  return {
    attach: (current) => {
      if (desk) {
        return;
      }
      desk = current;
      current.onChange(() => {
        // Our engine may have come on after the peer's last state.
        settleEngines();
        tell();
      });
    },

    holds,

    shownOn: (display, all) =>
      theirs && peerPlays()
        ? peerScreenOn(theirs, display, all, sharePeer())
        : undefined,

    highestSeen: () =>
      Math.max(0, ...(theirs?.monitors.map((each) => each.claimedAt) ?? [])),

    beforePlace: () => channel.trigger(),

    launch: async () => {
      const link = channel.link();
      if (!link) {
        // FluidWallpapers is not installed: exactly as before.
        return true;
      }
      await link.settled();
      if (theirs) {
        return true;
      }
      const runs = await otherHelperRuns();
      if (theirs) {
        // It spoke while its helper was looked for: its state is the word.
        return true;
      }
      if (runs) {
        heldAtLaunch = true;
        logger.info(
          "Desktop sharing: FluidWallpapers' desktop runs here; ours waits",
        );
      }
      return !runs;
    },

    restored: () => {
      restoredDone = true;
      considerLaunch();
    },

    bye: () => {
      channel.link()?.close('quit');
    },

    mustTake: () => holds() && sharePeer(),

    take: () => {
      const asked = connection;
      return take('person', 'desk').then((outcome) =>
        // A take of an older connection answers nothing now.
        connection === asked ? outcome : 'gone',
      );
    },

    command: (kind, displays) => {
      const link = channel.link();
      if (!link || !desk || !sharePeer() || !peerPlays()) {
        return;
      }
      const message = commandOf(kind, displays);
      if (message) {
        link.send(message);
      }
    },

    libraryChanged: () => {
      // What our library plays may have changed: ask again about what was
      // passed over (FW-3 review, M1).
      tried.clear();
      adoptNewer();
    },
  };
};
