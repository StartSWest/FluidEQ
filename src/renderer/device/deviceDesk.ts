/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from '../../common/i18n/en';
import type {
  IDevicePlace,
  IDevicePlan,
  IDeviceText,
  TDeviceReading,
  TDeviceValue,
} from './devicePiece';

/**
 * What a page's controls say of themselves to the device that draws them, and
 * where the device says each of them stands. One for each device on the page:
 * a control writes its value here as it renders (`useDeviceControl`), and the
 * board (`DeviceBoard.tsx`) tells the workers once, after they have all
 * written.
 */

export interface IDeviceControl {
  value?: TDeviceValue;
  text?: IDeviceText;
}

/** The page's readings, asked for once a frame. */
export type TDeviceReader = (
  now: number,
  isPlaying: boolean,
) => Readonly<Record<string, TDeviceReading>>;

/** A picture worked by hand: what a drag over it changes. */
export interface IDeviceDrag {
  /**
   * What the design's `to` is given of what was taken hold of: its name
   * alone, as `DEVICE.md` has it, or by default all that `at` said of it.
   */
  takes?: 'id';
  /** The hand went down: on a part, or on none of them. */
  onTake?: (part: unknown) => void;
  /** `isAlone` with Shift or Ctrl held: the part without its pair. */
  onDrag: (value: unknown, part: unknown, isAlone: boolean) => void;
  /** The hand let go of the part. */
  onEnd: (part: unknown) => void;
  /** Two presses on a part: back to where it started. */
  onDouble?: (part: unknown) => void;
  /**
   * Ctrl+scroll over a part, by its name: 1 up, -1 down. Whether it was taken;
   * one that was not is an ordinary scroll.
   */
  onNotch?: (name: string | undefined, direction: 1 | -1) => boolean;
}

/** One frame of the page: what its drawing was given, and whether it is on. */
export interface IDeskFrame {
  now: number;
  playing: boolean;
  isOn: boolean;
  r: Readonly<Record<string, TDeviceReading>>;
}

export interface IDeviceDesk {
  /** The box every hand is laid in. */
  layer: HTMLElement | undefined;
  setLayer: (layer: HTMLElement | null) => void;
  /** Where the page's own notices stand: over the drawing's head. */
  notices: HTMLElement | undefined;
  setNotices: (notices: HTMLElement | null) => void;
  plan: IDevicePlan | undefined;
  setPlan: (plan: IDevicePlan) => void;
  placeOf: (id: string) => IDevicePlace | undefined;
  write: (id: string, control: IDeviceControl) => void;
  erase: (id: string) => void;
  controls: ReadonlyMap<string, IDeviceControl>;
  /**
   * A sentence of the app's the device writes, said in other words while
   * something is so: by the key the piece asks for it with.
   */
  say: (key: string, instead: string | undefined) => void;
  instead: ReadonlyMap<string, string>;
  hold: (id: string | undefined) => void;
  near: (id: string | undefined) => void;
  held: { id?: string; was?: TDeviceValue };
  nearest: string | undefined;
  reader: TDeviceReader | undefined;
  setReader: (reader: TDeviceReader | undefined) => void;
  /** The app's own lights over the drawing move with it, on its frames. */
  tellFrame: (frame: IDeskFrame) => void;
  onFrame: (listener: (frame: IDeskFrame) => void) => () => void;
  drags: Map<string, IDeviceDrag>;
  /** The places or the layer changed: whatever is laid by them renders again. */
  subscribe: (listener: () => void) => () => void;
  version: () => number;
  /** A control's word changed: the board has something to tell. */
  onSaid: (listener: () => void) => () => void;
}

/** What a piece asked to be told, in the listener's language. */
export const wordsAsked = (
  asked: Readonly<Record<string, string>>,
  instead: ReadonlyMap<string, string>,
  t: (key: TranslationKey) => string,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(asked).map(([name, own]) => {
      const key = instead.get(own) ?? own;
      // A piece names the app's own words; one that is no key (a unit) is
      // said as it stands.
      return [name, key.includes('.') ? t(key as TranslationKey) : key];
    }),
  );

const same = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);

export const createDeviceDesk = (): IDeviceDesk => {
  const controls = new Map<string, IDeviceControl>();
  const instead = new Map<string, string>();
  const listeners = new Set<() => void>();
  const hearers = new Set<() => void>();
  const watchers = new Set<(frame: IDeskFrame) => void>();
  let version = 0;
  const moved = () => {
    version += 1;
    listeners.forEach((listener) => listener());
  };
  const said = () => hearers.forEach((hearer) => hearer());
  const desk: IDeviceDesk = {
    layer: undefined,
    notices: undefined,
    plan: undefined,
    held: {},
    nearest: undefined,
    reader: undefined,
    controls,
    instead,
    drags: new Map(),
    setLayer: (layer) => {
      desk.layer = layer ?? undefined;
      moved();
    },
    setNotices: (notices) => {
      desk.notices = notices ?? undefined;
      moved();
    },
    setPlan: (plan) => {
      if (!same(plan, desk.plan)) {
        desk.plan = plan;
        moved();
      }
    },
    placeOf: (id) => desk.plan?.places[id],
    write: (id, control) => {
      if (!same(controls.get(id), control)) {
        controls.set(id, control);
        said();
      }
    },
    erase: (id) => {
      if (controls.delete(id)) {
        said();
      }
    },
    say: (key, other) => {
      if (instead.get(key) === other) {
        return;
      }
      if (other === undefined) {
        instead.delete(key);
      } else {
        instead.set(key, other);
      }
      said();
    },
    hold: (id) => {
      if (desk.held.id !== id) {
        desk.held =
          id === undefined ? {} : { id, was: controls.get(id)?.value };
        said();
      }
    },
    near: (id) => {
      if (desk.nearest !== id) {
        desk.nearest = id;
        said();
      }
    },
    setReader: (reader) => {
      desk.reader = reader;
    },
    tellFrame: (frame) => watchers.forEach((watcher) => watcher(frame)),
    onFrame: (listener) => {
      watchers.add(listener);
      return () => {
        watchers.delete(listener);
      };
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    version: () => version,
    onSaid: (listener) => {
      hearers.add(listener);
      return () => {
        hearers.delete(listener);
      };
    },
  };
  return desk;
};
