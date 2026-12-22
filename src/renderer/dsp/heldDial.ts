/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** A dial of a stage's page, as another control on the page may turn it. */
export interface IHeldDial {
  place: string;
  /** The dial's name, and its group's where the page heads it with one. */
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  isDisabled: boolean;
  onChange: (next: number) => void;
  onCommit?: () => void;
}

/**
 * The dial of a card the hand last touched, for the wheel that turns it
 * finely (`StageWheel.tsx`). One per card, kept outside React's state: every
 * dial reports, and only the wheel draws from it.
 */
export interface IHeldDials {
  get: () => IHeldDial | undefined;
  /** The dial now in hand, or the held one as it stands after a turn. */
  hold: (dial: IHeldDial) => void;
  subscribe: (listener: () => void) => () => void;
}

const isSame = (a: IHeldDial, b: IHeldDial) =>
  a.place === b.place &&
  a.label === b.label &&
  a.value === b.value &&
  a.isDisabled === b.isDisabled;

export const createHeldDials = (): IHeldDials => {
  let held: IHeldDial | undefined;
  const listeners = new Set<() => void>();
  return {
    get: () => held,
    hold: (dial) => {
      const drawnTheSame = held !== undefined && isSame(held, dial);
      if (drawnTheSame && held) {
        // Its handlers are this render's; what the wheel draws has not moved.
        Object.assign(held, dial);
        return;
      }
      held = dial;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
