/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useRef } from 'react';
import { startDevice, type IDeviceClient } from './deviceClient';
import type {
  IDeviceNeeds,
  IDevicePiece,
  IDevicePlan,
  IDeviceState,
} from './devicePiece';

/**
 * THE NEXT LOOK'S DRAWING, MADE OUT OF SIGHT WHILE THIS ONE PLAYS (Ivan,
 * 2026-12-25: "when a new theme load it take some time to contnue showing the
 * grahp and sldier i want all to show instant and continuos"). A device is two
 * threads to start, a design to read, its places to ask for and its pictures to
 * open, and all of that began once its theme was on: every drawn part of the
 * window stood empty meanwhile.
 *
 * A drawing on the page knows what its place is told and how large it is. So
 * it is the one that has the next look's piece drawn, on a canvas nobody sees
 * (`beginUnderstudy`), and that takes the canvas as it stands when the piece
 * becomes its own (`useUnderstudy`). Which look is next, and when, is
 * `store/lookRehearsal.ts`'s.
 */

/** A place as a piece not worn yet is told it. */
export interface IUnderstudyPart {
  /** What the place says now, in the words this piece asks for. */
  state: (needs: IDeviceNeeds) => IDeviceState | undefined;
  /** The canvas it is painted on; none while its place has no room. */
  size: (
    plan: IDevicePlan,
    piece: IDevicePiece,
  ) => readonly [width: number, height: number, units: number] | undefined;
  /** Its place has two sheets (`IDeviceClientOptions.over`). */
  isDouble?: boolean;
}

/** How it was drawn: what its place begins with once it is worn. */
export interface IUnderstudyStand {
  needs: IDeviceNeeds;
  plan: IDevicePlan;
  state: IDeviceState;
  size: readonly [width: number, height: number, units: number];
}

export interface IUnderstudy {
  piece: IDevicePiece;
  client: IDeviceClient;
  /** Its last drawing, once it has been painted whole. */
  drawn: () => IUnderstudyStand | undefined;
  /** Painted, or not going to be: nobody waits for it any longer. */
  settled: Promise<void>;
  /** Its place says something else than it did. */
  tell: () => void;
}

/** What a place says of the window's side of Brightness, by the names it has. */
const SIDE_VALUES = ['isLight', 'graph.isLight'];

/**
 * A look may turn the window's side as it goes on. Drawn for the side the
 * window is on now, a light theme was seen in a dark one's ink at first.
 */
const onSideOf = (
  state: IDeviceState,
  isLight: boolean | undefined,
): IDeviceState => {
  const told = SIDE_VALUES.filter((name) => name in state.v);
  return isLight === undefined || told.length === 0
    ? state
    : {
        ...state,
        v: {
          ...state.v,
          ...Object.fromEntries(told.map((name) => [name, isLight])),
        },
      };
};

export const beginUnderstudy = (
  piece: IDevicePiece,
  part: () => IUnderstudyPart,
  /** The side the window is on once the look is, where the look says. */
  isLight?: boolean,
): IUnderstudy => {
  let stand: IUnderstudyStand | undefined;
  let isShown = false;
  let settle: () => void = () => {};
  const settled = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const client = startDevice(document.createElement('div'), piece, {
    ...(part().isDouble ? { over: document.createElement('div') } : {}),
    onShown: () => {
      isShown = true;
      settle();
    },
    onFailed: () => {
      stand = undefined;
      isShown = false;
      settle();
    },
  });
  const tell = async () => {
    const needs = await client.needs;
    const now = part().state(needs);
    if (!now) {
      settle();
      return;
    }
    const state = onSideOf(now, isLight);
    client.state(state);
    const plan = await client.plan(state);
    const size = plan && part().size(plan, piece);
    if (!plan || !size) {
      settle();
      return;
    }
    if (stand?.size.join() !== size.join()) {
      client.size(...size);
    }
    stand = { needs, plan, state, size };
  };
  tell();
  return {
    piece,
    client,
    drawn: () => (isShown ? stand : undefined),
    settled,
    tell,
  };
};

/** A drawing on the page, for whoever has the next look drawn. */
interface IStaged {
  /** Settles once `next` is drawn for this place, or cannot be. */
  rehearse: (next: IDevicePiece, isLight?: boolean) => Promise<void>;
  /** The look is not coming, or has come and this place took nothing of it. */
  dismiss: () => void;
}

const staged = new Map<IStaged, IDevicePiece>();

/**
 * Has every drawing on the page draw what the next look has in its place, as
 * `nextOf` finds it; settles when all of them have.
 */
export const rehearseDrawings = async (
  nextOf: (piece: IDevicePiece) => IDevicePiece | undefined,
  isLight?: boolean,
): Promise<void> => {
  await Promise.all(
    [...staged].map(([drawing, piece]) => {
      const next = nextOf(piece);
      return next && next !== piece
        ? drawing.rehearse(next, isLight)
        : undefined;
    }),
  );
};

export const dismissUnderstudies = () =>
  staged.forEach((_, drawing) => drawing.dismiss());

export interface IUnderstudies {
  /** The drawing made ahead for `piece`, for the frame it is first worn in. */
  standOf: (piece: IDevicePiece) => IUnderstudyStand | undefined;
  /** Hands it over: from here on it is the caller's to let go. */
  take: (piece: IDevicePiece) => IUnderstudy | undefined;
  tell: () => void;
}

/**
 * Lets the place of `piece` be drawn ahead for the next look. `part` is asked
 * each time something is told; none where the place cannot be drawn for.
 */
export const useUnderstudy = (
  piece: IDevicePiece | undefined,
  part: () => IUnderstudyPart | undefined,
): IUnderstudies => {
  const held = useRef<IUnderstudy>(undefined);
  const partNow = useRef(part);
  partNow.current = part;

  useEffect(() => {
    if (!piece) {
      return undefined;
    }
    const dismiss = () => {
      held.current?.client.dispose();
      held.current = undefined;
    };
    const drawing: IStaged = {
      rehearse: (next, isLight) => {
        dismiss();
        const first = partNow.current();
        if (!first) {
          return Promise.resolve();
        }
        held.current = beginUnderstudy(
          next,
          () => partNow.current() ?? first,
          isLight,
        );
        return held.current.settled;
      },
      dismiss,
    };
    staged.set(drawing, piece);
    return () => {
      staged.delete(drawing);
    };
  }, [piece]);
  // With its place, and not with its piece: the piece changing is what it is
  // waiting for.
  useEffect(
    () => () => {
      held.current?.client.dispose();
      held.current = undefined;
    },
    [],
  );

  return useMemo(
    () => ({
      standOf: (next) =>
        held.current?.piece === next ? held.current.drawn() : undefined,
      take: (next) => {
        const ready = held.current;
        if (ready?.piece !== next || !ready.drawn()) {
          return undefined;
        }
        held.current = undefined;
        return ready;
      },
      tell: () => held.current?.tell(),
    }),
    [],
  );
};
