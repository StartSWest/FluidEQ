/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  compareTakes,
  type IAckMessage,
  type IShareLogger,
  type ITakeMessage,
  type TAppId,
  type TTakeKind,
} from '../../common/desktopShare/protocol';
import type { TTieKeeps } from './deskPlan';
import type { IPeerLink } from './peerLink';

/**
 * Takes, both ways (FluidWallpapers' one-engine design, §5.4): ours goes out
 * one at a time and waits for its ack — or the pipe breaking — with no
 * deadline; the peer's is granted once every window of ours is off the
 * desktop, a person's always, an automatic one only while we play nothing.
 * Two at once, the take order decides, the same on both sides.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

export type TTakeOutcome = 'granted' | 'denied' | 'gone';

export interface ITakesDeps {
  link(): IPeerLink | undefined;
  /** The peer takes, commands and carries on (`share`). */
  sharePeer(): boolean;
  /**
   * The peer's engine plays everything while it runs (`send`, engine
   * priority): ours never takes, and its takes are always granted.
   */
  sendPeer(): boolean;
  /** The newest `claimedAt` on the desk we are about to play. */
  ourNewest(): number;
  /** Whether a helper of ours plays a monitor now. */
  weHold(): boolean;
  newTakeId(): string;
  /** Ours was granted: we play the desk now, ties to `tieKeeps`. */
  granted(tieKeeps: TTieKeeps): void;
  /**
   * The peer's was granted: every window of ours off the desktop, at once,
   * and our engine off told. The ack follows.
   */
  lend(): void;
  logger: IShareLogger;
}

interface ITakeOut {
  takeId: string;
  kind: TTakeKind;
  claimedAt: number;
  tieKeeps: TTieKeeps;
  done: Promise<TTakeOutcome>;
  settle(outcome: TTakeOutcome): void;
}

export const createTakes = (deps: ITakesDeps) => {
  let out: ITakeOut | undefined;

  const settle = (outcome: TTakeOutcome) => {
    const current = out;
    out = undefined;
    current?.settle(outcome);
  };

  /** Ours (§5.4): one at a time; a second asks for the first's answer. */
  const take = (
    kind: TTakeKind,
    tieKeeps: TTieKeeps,
  ): Promise<TTakeOutcome> => {
    if (out) {
      return out.done;
    }
    const link = deps.link();
    if (!link || !deps.sharePeer() || deps.sendPeer()) {
      return Promise.resolve('denied');
    }
    let answered: (outcome: TTakeOutcome) => void = () => undefined;
    const done = new Promise<TTakeOutcome>((resolve) => {
      answered = resolve;
    });
    const takeId = deps.newTakeId();
    const claimedAt = deps.ourNewest();
    out = { takeId, kind, claimedAt, tieKeeps, done, settle: answered };
    deps.logger.info(`Desktop sharing: ours takes the desktop (${kind})`);
    const message: ITakeMessage = { type: 'take', takeId, kind, claimedAt };
    if (!link.send(message)) {
      settle('denied');
    }
    return done;
  };

  return {
    take,
    /** A take of ours waits for its answer. */
    pending: () => out !== undefined,
    /** The peer went: a take of ours waiting has its answer. */
    gone: () => settle('gone'),

    onAck: (message: IAckMessage) => {
      if (!out || message.takeId !== out.takeId) {
        return;
      }
      if (message.granted) {
        deps.logger.info('Desktop sharing: ours plays the desktop now');
        deps.granted(out.tieKeeps);
        settle('granted');
      } else {
        deps.logger.info('Desktop sharing: the other app keeps the desktop');
        settle('denied');
      }
    },

    onTake: (message: ITakeMessage, peerApp: TAppId) => {
      const link = deps.link();
      if (!link || !deps.sharePeer()) {
        return;
      }
      const answer = (granted: boolean, reason?: IAckMessage['reason']) =>
        link.send({
          type: 'ack',
          takeId: message.takeId,
          granted,
          ...(reason ? { reason } : {}),
        });
      if (out) {
        const verdict = compareTakes(
          { kind: out.kind, claimedAt: out.claimedAt, app: 'fluideq' },
          { kind: message.kind, claimedAt: message.claimedAt, app: peerApp },
        );
        if (verdict > 0) {
          answer(false, 'contested');
          return;
        }
        settle('denied');
      }
      // A `send` peer's automatic take comes once its engine already plays
      // every monitor we played (its takeover, engine priority §4): granted,
      // so ours lets go with no gap.
      if (message.kind === 'auto' && deps.weHold() && !deps.sendPeer()) {
        answer(false, 'playing');
        return;
      }
      // Granted: FluidEQ's release is synchronous, so every window of ours
      // is off the desktop, and our engine off told, before the ack.
      deps.logger.info(
        'Desktop sharing: the other app takes the desktop; ours stops',
      );
      deps.lend();
      answer(true);
    },
  };
};
