/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { ILookPack } from '../../common/lookPack';
import { endRehearsal, rehearseLook } from './lookRehearsal';

/**
 * A LOOK GOES ON WHOLE OR NOT YET (Ivan, 2026-12-25: "necesitamos hacer que
 * cargue completo antes de vestirse de una"). A look that draws its pages is
 * its file and up to thirty more, and it was put on with the first of them:
 * the sliders, the left column and the wave stood empty for seconds. Until
 * every one is on this computer the window stays as it is, and the key that
 * was pressed says how much has come (`lookWear.ts`).
 */

/** The look a press is putting on, or could not. One at a time: the last pressed. */
interface IDressing {
  id: string;
  /** From 0 to 1. */
  part: number;
  hasFailed: boolean;
}

/** Looks whose every drawing was seen here, by version. */
const whole = new Set<string>();
/**
 * Looks whose drawings the server keeps back: they go on with FluidEQ's own
 * pages, as before there were drawings. Asked again at the next press, for the
 * server's word can change.
 */
const keptBack = new Set<string>();
const asks = new Map<string, Promise<boolean>>();
let dressing: IDressing | undefined;
const listeners = new Set<() => void>();

const say = (next: IDressing | undefined) => {
  dressing = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const keyOf = ({ id, version }: ILookPack) => `${id}@${version}`;
const bridge = () => window.electron?.ipcRenderer;

/** Nothing of it is still to come: it can go on this moment. */
export const isDrawnWhole = (pack: ILookPack): boolean =>
  pack.devices === undefined ||
  whole.has(keyOf(pack)) ||
  keptBack.has(keyOf(pack)) ||
  // A window still on the bridge from before this, until the app restarts.
  !bridge()?.bringLookDevices;

/** Brings all it draws with; whether the look can go on. Once while on its way. */
export const bringDrawings = (pack: ILookPack): Promise<boolean> => {
  const key = keyOf(pack);
  const known = asks.get(key);
  if (known) {
    return known;
  }
  const asked = (
    bridge()?.bringLookDevices(pack.id) ?? Promise.resolve('none' as const)
  )
    .then((came) => {
      if (came === 'whole') {
        whole.add(key);
      } else if (came === 'none') {
        keptBack.add(key);
      }
      return came !== 'part';
    })
    .catch(() => false)
    .finally(() => {
      asks.delete(key);
    });
  asks.set(key, asked);
  return asked;
};

/** Main says how many of its files are here, from the first look at the disk. */
const heedSteps = () =>
  bridge()?.onLookDevicesStep?.(({ id, done, all }) => {
    if (dressing?.id === id && !dressing.hasFailed && all > 0) {
      say({ ...dressing, part: done / all });
    }
  });
let isHeeding = false;

/**
 * Puts a look on by `putOn` once all of it is here and drawn
 * (`lookRehearsal.ts`). Another look pressed meanwhile takes its place, and
 * this one is not put on.
 */
export const dressWhole = async (
  pack: ILookPack | undefined,
  putOn: () => void,
) => {
  if (pack) {
    keptBack.delete(keyOf(pack));
  }
  if (!pack?.devices) {
    say(undefined);
    putOn();
    return;
  }
  if (!isHeeding) {
    isHeeding = true;
    heedSteps();
  }
  const { id } = pack;
  if (dressing?.id !== id || dressing.hasFailed) {
    say({ id, part: 0, hasFailed: false });
  }
  const isGivenUp = () => dressing?.id !== id || dressing.hasFailed;
  const isHere = isDrawnWhole(pack) || (await bringDrawings(pack));
  if (isGivenUp()) {
    return;
  }
  if (!isHere) {
    say({ id, part: 0, hasFailed: true });
    return;
  }
  say({ id, part: 1, hasFailed: false });
  await rehearseLook(pack);
  if (isGivenUp()) {
    return;
  }
  say(undefined);
  putOn();
  if (!pack.theme) {
    endRehearsal();
  }
};

/** Where the look a press is putting on stands, for the keys that offer it. */
export const useDressing = (id: string): IDressing | undefined =>
  useSyncExternalStore(
    subscribe,
    () => (dressing?.id === id ? dressing : undefined),
    () => undefined,
  );
