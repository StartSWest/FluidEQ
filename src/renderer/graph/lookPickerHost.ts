/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import type { IMenuPlaced } from '../widgets/menuFrame';

/**
 * THE GRAPH'S BAR OPENS INTO THE LOOK PICKER (Ivan, 2026-12-11: "make this
 * menu to actually animate, expand and show things below it centered"). The
 * picker hung from the credit's right end, a window beside the bar it came
 * from; now the bar widens to the picker's width and the picker unrolls out
 * of it, centred, the two one panel.
 *
 * The picker says where it was drawn (`AnchoredMenu`'s `onPlace`) and the
 * bar follows it: how wide, and above or below. The picker in turn unrolls
 * from the width the bar had shut, so the sides of both travel together.
 */

/** What a control joined to its picker gives it (`LookPicker`). */
export interface ILookPickerHost {
  /** The bar the picker hangs from, centred, in place of its trigger. */
  anchor: HTMLElement | null;
  onPlace: (placed: IMenuPlaced | undefined) => void;
  /** The picker's own classes and custom properties while joined. */
  className: string;
  style: CSSProperties;
}

interface IJoined {
  side: IMenuPlaced['side'];
  width: number;
  /** As wide as the bar can be, so their sides are one line. */
  isFlush: boolean;
  /** The bar's width before it opened, in pixels. */
  shut: number;
}

const isSame = (one: IJoined | undefined, other: IJoined) =>
  one !== undefined &&
  one.side === other.side &&
  one.width === other.width &&
  one.isFlush === other.isFlush &&
  one.shut === other.shut;

export const useLookPickerHost = () => {
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [joined, setJoined] = useState<IJoined | undefined>(undefined);
  // The bar's width on its last opening, kept while it shuts: the picker
  // rolls back up to it.
  const [shut, setShut] = useState(0);
  // Once it has grown, it follows the picker's grips at once: a bar still
  // easing to each new width would trail the hand.
  const [isSettled, setSettled] = useState(false);

  const onPlace = useCallback(
    (placed: IMenuPlaced | undefined) => {
      if (!placed || !bar) {
        setJoined(undefined);
        setSettled(false);
        return;
      }
      const rect = bar.getBoundingClientRect();
      const room = bar.parentElement?.clientWidth ?? 0;
      const isFlush =
        placed.width <= room &&
        Math.abs(
          placed.left + placed.width / 2 - (rect.left + rect.width / 2),
        ) < 1;
      setJoined((current) => {
        const next = {
          side: placed.side,
          width: placed.width,
          isFlush,
          shut: current?.shut ?? rect.width,
        };
        return isSame(current, next) ? current : next;
      });
    },
    [bar],
  );

  if (joined && joined.shut !== shut) {
    setShut(joined.shut);
  }

  const host = useMemo<ILookPickerHost>(
    () => ({
      anchor: bar,
      onPlace,
      className: `look-picker__menu--joined${
        joined?.isFlush ? ' look-picker__menu--flush' : ''
      }`,
      style: { '--look-bar-shut': `${shut}px` } as CSSProperties,
    }),
    [bar, onPlace, joined?.isFlush, shut],
  );

  const barClass = joined
    ? ` is-open is-open--${joined.side}${isSettled ? ' is-settled' : ''}`
    : '';
  const barStyle = joined
    ? ({ '--look-picker-width': `${joined.width}px` } as CSSProperties)
    : undefined;
  const isOpen = joined !== undefined;

  return { setBar, host, barClass, barStyle, isOpen, setSettled };
};
