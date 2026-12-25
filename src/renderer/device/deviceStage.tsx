/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  IDeviceControl,
  IDeviceDesk,
  IDeviceDrag,
  TDeviceReader,
} from './deviceDesk';
import type { TranslationKey } from '../../common/i18n/en';
import type { IDevicePlace, IDevicePlan } from './devicePiece';
import type { TTrackRun } from '../widgets/dialGesture';
import type { IDialSweep } from '../widgets/dialSweep';
import KnobRing from './KnobRing';
import { evenSweep, sweepOver } from './deviceSweep';

/**
 * How a page's own controls stand on a theme's device: each says its name
 * (`mode.target`, `stage.on`), its value and its words, and is laid, unseen,
 * where the device drew it. On a page with no device all of this is nothing:
 * a control renders where it always did.
 */

const DeskContext = createContext<IDeviceDesk | undefined>(undefined);

export const DeviceDeskProvider = DeskContext.Provider;

/** The device this page wears, or none. */
export const useDeviceDesk = (): IDeviceDesk | undefined =>
  useContext(DeskContext);

/** Whether the page is a theme's device: its own pictures are then not drawn. */
export const useIsDevice = (): boolean => useContext(DeskContext) !== undefined;

const nothing = () => () => {};
const zero = () => 0;

/** Renders again when the device's places change, and says what they are now. */
const usePlaces = (desk: IDeviceDesk | undefined) =>
  useSyncExternalStore(desk?.subscribe ?? nothing, desk?.version ?? zero);

/** Where a device's page writes what it has to say. */
export const useDeviceNotices = () => {
  const desk = useDeviceDesk();
  usePlaces(desk);
  return { isDevice: desk !== undefined, place: desk?.notices };
};

/** Where the device drew one of its controls, if it has it. */
export const useDevicePlace = (id: string): IDevicePlace | undefined => {
  const desk = useDeviceDesk();
  usePlaces(desk);
  return desk?.placeOf(id);
};

/** What the device says of itself at the size it is drawn to. */
export const useDevicePlan = (): IDevicePlan | undefined => {
  const desk = useDeviceDesk();
  usePlaces(desk);
  return desk?.plan;
};

/** Tells the device a control's value and words, for as long as it is there. */
export const useDeviceControl = (
  id: string | undefined,
  control: IDeviceControl | undefined,
) => {
  const desk = useDeviceDesk();
  // On every render, as the value it was rendered with: the desk drops what
  // it has already been told.
  useLayoutEffect(() => {
    if (desk && id !== undefined && control) {
      desk.write(id, control);
    }
  });
  useLayoutEffect(
    () =>
      desk && id !== undefined
        ? () => {
            desk.erase(id);
          }
        : undefined,
    [desk, id],
  );
};

/**
 * Has the device write another of the app's sentences where it would write one
 * of these, while there is another. `keys` is one list for good.
 */
export const useDeviceSentence = (
  keys: readonly TranslationKey[],
  instead: TranslationKey | undefined,
) => {
  const desk = useDeviceDesk();
  useLayoutEffect(() => {
    keys.forEach((key) => desk?.say(key, instead));
    return () => keys.forEach((key) => desk?.say(key, undefined));
  }, [desk, keys, instead]);
};

/** Gives the device the page's readings, while the page is a device. */
export const useDeviceReader = (start: () => TDeviceReader) => {
  const desk = useDeviceDesk();
  useEffect(() => {
    if (!desk) {
      return undefined;
    }
    desk.setReader(start());
    return () => desk.setReader(undefined);
    // A reader keeps its own histories, so it is begun once for each device.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- begun once
  }, [desk]);
};

/** What a drag on a picture worked by hand changes, while it is a device. */
export const useDeviceDrag = (id: string, drag: IDeviceDrag) => {
  const desk = useDeviceDesk();
  useLayoutEffect(() => {
    desk?.drags.set(id, drag);
  });
  useLayoutEffect(
    () => () => {
      desk?.drags.delete(id);
    },
    [desk, id],
  );
};

/**
 * What is turned is the app's own knob up to this wide, in the drawing's
 * units. Wider, it is the device's own body, a platter, a wheel, the disc a
 * poster is made of: a knob that big over it hid what is written on it.
 */
const WIDEST_KNOB = 160;

/**
 * A hand's box. A slide's is its throw with half a grip more at each end, so
 * that a grip standing at an end is taken hold of anywhere on it; the throw
 * itself is what the hand is measured along (`DeviceBoard.scss`).
 */
const styleOf = ({ kind, axis, x, y, w, h, pad = 0, over }: IDevicePlace) => {
  const [across, down] =
    kind === 'slide' && axis === 'x'
      ? [pad, 0]
      : [0, kind === 'slide' ? pad : 0];
  return {
    '--hand-x': x - across,
    '--hand-y': y - down,
    '--hand-w': w + across * 2,
    '--hand-h': h + down * 2,
    '--hand-pad-x': across,
    '--hand-pad-y': down,
    ...(over ? { zIndex: over } : {}),
  } as CSSProperties;
};

/** A control only a device has: FluidEQ's own page does the same another way. */
export const DeviceOnly = ({ children }: { children: ReactNode }) =>
  useIsDevice() ? children : undefined;

interface IDeviceHandProps {
  /** The device's name for it; one of several is `<control>=<option>`. */
  id: string | undefined;
  /** What the device is told of it, where nothing else says it. */
  control?: IDeviceControl;
  children: ReactNode;
}

/**
 * A control of the page, laid where the device drew it: the control is the
 * page's own, with its gestures, its keys and its name for a screen reader.
 * One the device has no place for stays with the rest of the page's parts,
 * which a device does not show.
 */
export const DeviceHand = ({ id, control, children }: IDeviceHandProps) => {
  const desk = useDeviceDesk();
  usePlaces(desk);
  useDeviceControl(id, control);
  const place = id === undefined ? undefined : desk?.placeOf(id);
  if (!desk || id === undefined || !place || !desk.layer) {
    return children;
  }
  const name = id.split('=')[0];
  const isKnob = place.kind === 'turn' && place.w <= WIDEST_KNOB;
  return createPortal(
    // Not a control itself: the box its control fills, where the hand is
    // noticed for the drawing.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="device-hand"
      data-hand={id}
      data-kind={place.kind}
      data-knob={isKnob ? '' : undefined}
      style={styleOf(place)}
      onPointerEnter={() => desk.near(id)}
      onPointerLeave={() => desk.near(undefined)}
      onFocus={() => desk.near(id)}
      onBlur={() => desk.near(undefined)}
      onPointerDown={() => desk.hold(name)}
      onPointerUp={() => desk.hold(undefined)}
      onPointerCancel={() => desk.hold(undefined)}
    >
      {isKnob && place.ring !== undefined && (
        <KnobRing desk={desk} asked={place.ring} />
      )}
      {children}
    </div>,
    desk.layer,
    id,
  );
};

/** How the dial laid over a hand is worked: along a slot, on which scale. */
export interface IDeviceTrack {
  run?: TTrackRun;
  sweep?: IDialSweep;
  /**
   * Every slide of a device, long or short: a press never throws the value to
   * where it fell, which was heard as a jump of the sound (Ivan, 2026-12-23:
   * "this can never happen, in no filter").
   */
  isRolled?: boolean;
}

const NO_TRACK: IDeviceTrack = {};

/** The way a slide of the device runs, for the dial laid over it. */
export const useDeviceTrack = (
  id: string | undefined,
  min: number,
  max: number,
): IDeviceTrack => {
  const desk = useDeviceDesk();
  usePlaces(desk);
  const place = id === undefined ? undefined : desk?.placeOf(id);
  return useMemo(() => {
    if (!place) {
      return NO_TRACK;
    }
    let sweep: IDialSweep | undefined;
    if (place.scale) {
      sweep = sweepOver(place.scale);
    } else if (place.isEven) {
      sweep = evenSweep(min, max);
    }
    if (place.kind !== 'slide') {
      return sweep ? { sweep } : NO_TRACK;
    }
    const isAcross = place.axis === 'x';
    const [forth, back]: [TTrackRun, TTrackRun] = isAcross
      ? ['right', 'left']
      : ['up', 'down'];
    return {
      run: place.isFlipped ? back : forth,
      sweep,
      isRolled: true,
    };
  }, [max, min, place]);
};
