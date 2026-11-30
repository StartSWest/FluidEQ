/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'node:crypto';
import {
  MAX_PACK_BYTES,
  PACK_PIECE_CHARS,
  type IPackMessage,
  type IPlacedMessage,
  type ISetMessage,
  type IDeskMonitor,
  type IShareLogger,
  type IWantMessage,
} from '../../common/desktopShare/protocol';
import type { IDeskControl, IWallpaperSend } from '../wallpaper/sharing';
import { ourNewerChoices } from './deskPlan';
import { playOf, rectOf, type IOurDeskInput } from './ourDesk';
import type { IPeerLink } from './peerLink';

/**
 * FluidEQ's half of engine priority (FluidWallpapers' engine-priority spec,
 * §5 and §8): while a FluidWallpapers that declared `send` runs, its engine
 * is the only one on the desktop, and FluidEQ hands it every scene the
 * person sets — a published one by its look id, one of the member's own as
 * the pack itself, in checked pieces, because only FluidEQ can open its own
 * encrypted copy.
 *
 * - **A set out** (`set`): answered by `placed`, or by the pipe breaking.
 *   No deadline: FluidWallpapers answers every `set`, and a peer that goes
 *   answers them all as gone.
 * - **A want in** (`want`): one of the member's own scenes, named by our
 *   desk or by a set still out, goes as `pack` pieces, the first carrying
 *   the whole pack's length and SHA-256; anything else is `unwanted`. One
 *   pack goes out at a time, as many pieces as the pipe takes, and the rest
 *   when it drains: never a clock.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

/** How a set was answered. */
export type TSendOutcome =
  /** FluidWallpapers plays it there now. */
  | 'placed'
  /** Its library or its check would not play this scene. */
  | 'not-playable'
  /** Refused for anything else, or it could not be said at all. */
  | 'failed'
  /** The pipe broke before the answer: FluidEQ plays the desk again. */
  | 'gone';

export interface ISendsDeps {
  link(): IPeerLink | undefined;
  /** The peer declared `send` (and `show`, `share`). */
  sendPeer(): boolean;
  /** A set's or a want's id (`newTakeId`). */
  newId(): string;
  /** The manager's side, once attached. */
  desk(): IDeskControl | undefined;
  /** Our desk as the plans read it (the coordinator's `inputOf`). */
  input(current: IDeskControl): IOurDeskInput;
  /**
   * The member's own scene as the pack FluidEQ plays (`storedScenePack`, as
   * UTF-8 JSON), or none: not one of the member's own, or it does not load.
   */
  ownPack(lookId: string): string | undefined;
  logger: IShareLogger;
}

interface ISetOut {
  lookId: string;
  settle(outcome: TSendOutcome): void;
}

interface IPackOut {
  pieces: IPackMessage[];
  next: number;
}

/**
 * A pack's pieces (`IPackMessage`), or none when it is empty or past
 * `MAX_PACK_BYTES`: base64url without padding, `PACK_PIECE_CHARS` at most
 * each (a multiple of 4, so every piece but the last is whole quads), the
 * first with the pack's byte length and SHA-256.
 */
export const packPieces = (
  wantId: string,
  text: string,
): IPackMessage[] | undefined => {
  const bytes = Buffer.from(text, 'utf8');
  if (bytes.length === 0 || bytes.length > MAX_PACK_BYTES) {
    return undefined;
  }
  const data = bytes.toString('base64url');
  const count = Math.ceil(data.length / PACK_PIECE_CHARS);
  const sha256 = createHash('sha256').update(bytes).digest('base64url');
  return Array.from({ length: count }, (_unused, index): IPackMessage => {
    const piece = data.slice(
      index * PACK_PIECE_CHARS,
      (index + 1) * PACK_PIECE_CHARS,
    );
    return index === 0
      ? {
          type: 'pack',
          wantId,
          index,
          count,
          bytes: bytes.length,
          sha256,
          data: piece,
        }
      : { type: 'pack', wantId, index, count, data: piece };
  });
};

export const createSends = (deps: ISendsDeps) => {
  const setsOut = new Map<string, ISetOut>();
  const packsOut: IPackOut[] = [];

  /** As many pieces as the pipe takes now; the rest at its next drain. */
  const pump = () => {
    const link = deps.link();
    while (link && packsOut.length > 0 && !link.congested()) {
      const out = packsOut[0];
      const piece = out.pieces[out.next];
      if (!piece || !link.send(piece)) {
        // The peer went, or the line was refused: FluidWallpapers drops a
        // pack that stops short, and the screen keeps what it had.
        packsOut.shift();
      } else {
        out.next += 1;
        if (out.next >= out.pieces.length) {
          packsOut.shift();
        }
      }
    }
  };

  /**
   * Sends a set, and answers once FluidWallpapers has, or the pipe broke.
   * A set that could not be said at all is `failed` at once.
   */
  const set = (
    message: Omit<ISetMessage, 'type' | 'setId'>,
  ): Promise<TSendOutcome> => {
    const link = deps.link();
    if (!link || !deps.sendPeer()) {
      return Promise.resolve('gone');
    }
    const setId = deps.newId();
    let settle: (outcome: TSendOutcome) => void = () => undefined;
    const done = new Promise<TSendOutcome>((resolve) => {
      settle = resolve;
    });
    setsOut.set(setId, { lookId: message.scene.lookId, settle });
    if (!link.send({ type: 'set', setId, ...message })) {
      setsOut.delete(setId);
      settle('failed');
    }
    return done;
  };

  /** One monitor's choice as a set: its scene, dated, as we would play it. */
  const setOf = (
    current: IDeskControl,
    input: IOurDeskInput,
    { display, choice, claimedAt }: IWallpaperSend,
  ): Omit<ISetMessage, 'type' | 'setId'> | undefined => {
    const scene = input.sceneOf(choice.lookId);
    return scene
      ? {
          claimedAt,
          rects: [rectOf(display)],
          scene,
          play: playOf(
            choice,
            current.playSettings(),
            current.tuningOf(choice.lookId),
          ),
        }
      : undefined;
  };

  /** Every look our desk names: what a `want` may be answered for. */
  const onDesk = (current: IDeskControl | undefined): ReadonlySet<string> =>
    new Set([
      ...(current?.savedScreens() ?? []).map((entry) => entry.choice.lookId),
      ...(current?.ownScreens() ?? []).map((screen) => screen.lookId),
    ]);

  return {
    /** A person's set of one monitor, for FluidWallpapers to play. */
    sendOne: (request: IWallpaperSend): Promise<TSendOutcome> => {
      const current = deps.desk();
      const message = current
        ? setOf(current, deps.input(current), request)
        : undefined;
      return message ? set(message) : Promise.resolve('failed');
    },

    /**
     * FluidWallpapers found playing, ours playing nothing (engine priority):
     * our saved choices newer than its own go to it, one set per monitor,
     * each dated as the person chose it. What becomes of each is logged:
     * nobody pressed anything to be told.
     */
    sendNewer: (theirDesk: readonly IDeskMonitor[]) => {
      const current = deps.desk();
      if (!current) {
        return;
      }
      const input = deps.input(current);
      const newer = ourNewerChoices(input, theirDesk);
      if (newer.length > 0) {
        deps.logger.info(
          `Desktop sharing: FluidWallpapers plays; ours sends it ${newer.length} newer choice(s)`,
        );
      }
      newer.forEach(({ display, entry }) => {
        const message = setOf(current, input, {
          display,
          choice: entry.choice,
          claimedAt: entry.claimedAt,
        });
        if (message) {
          set(message).catch(() => undefined);
        }
      });
    },

    onPlaced: (message: IPlacedMessage) => {
      const out = setsOut.get(message.setId);
      if (!out) {
        return;
      }
      setsOut.delete(message.setId);
      if (message.placed) {
        out.settle('placed');
        return;
      }
      deps.logger.info(
        `Desktop sharing: FluidWallpapers did not play ${out.lookId} (${message.reason ?? 'other'})`,
      );
      out.settle(message.reason === 'not-playable' ? 'not-playable' : 'failed');
    },

    /**
     * FluidWallpapers asks for one of the member's own scenes: given only
     * when our desk or a set still out names it, and it is the member's own.
     */
    onWant: (message: IWantMessage) => {
      const link = deps.link();
      if (!link || !deps.sendPeer()) {
        return;
      }
      const named =
        onDesk(deps.desk()).has(message.lookId) ||
        [...setsOut.values()].some((out) => out.lookId === message.lookId);
      const text = named ? deps.ownPack(message.lookId) : undefined;
      const pieces = text ? packPieces(message.wantId, text) : undefined;
      if (!pieces) {
        deps.logger.info(
          `Desktop sharing: FluidWallpapers asked for ${message.lookId}, which is not ours to give`,
        );
        link.send({ type: 'unwanted', wantId: message.wantId });
        return;
      }
      packsOut.push({ pieces, next: 0 });
      pump();
    },

    /** The pipe drained: the pack going out goes on. */
    drained: pump,

    /** The peer went: every set out is answered, every pack dropped. */
    gone: () => {
      packsOut.length = 0;
      const out = [...setsOut.values()];
      setsOut.clear();
      out.forEach((each) => each.settle('gone'));
    },
  };
};
