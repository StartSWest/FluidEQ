/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DIVIDER_STYLES,
  LEGEND_TYPES,
  type IPanelLegend,
  type ISliderPanel,
  type TControlColour,
  type TPanelSide,
  type TSliderPanelSide,
} from './controlsPack';
import {
  isRecord,
  numberIn,
  oneOf,
  parseControlColour,
} from './controlsPackParts';

// The panel a slider pack brings (`ISliderPanel`), read part by part and
// figure by figure as the rest of a pack is: one this app cannot read is
// dropped and the app's own drawn in its place, never the whole panel lost
// for it. Its face is a surface, read with the pack's pictures in
// `lookPack.ts` as the pane is, and so is each side's.

/** A colour the pack gave, or nothing: absent and unreadable are the same here. */
const colourOf = (value: unknown): TControlColour | undefined =>
  value === undefined ? undefined : parseControlColour(value);

/** Only the fields that were read, so a part with none left is dropped. */
const kept = <T extends object>(part: T): T | undefined =>
  Object.values(part).some((value) => value !== undefined)
    ? (Object.fromEntries(
        Object.entries(part).filter(([, value]) => value !== undefined),
      ) as T)
    : undefined;

const parseLegend = (value: Record<string, unknown>): IPanelLegend => ({
  colour: colourOf(value.colour),
  type: oneOf(value.type, LEGEND_TYPES),
  caps: typeof value.caps === 'boolean' ? value.caps : undefined,
});

const parseDividers = (value: unknown): ISliderPanel['dividers'] => {
  if (!isRecord(value)) {
    return undefined;
  }
  const style = oneOf(value.style, DIVIDER_STYLES);
  if (style === undefined) {
    return undefined;
  }
  const rest = kept({
    colour: colourOf(value.colour),
    light: colourOf(value.light),
    width: numberIn(value.width, 0.5, 4),
  });
  return { style, ...rest };
};

/** A side of the panel as read here: its parts but its face. */
type TSideRead = Omit<TSliderPanelSide, 'face'>;

/** The panel as read here: its parts and its sides', but their faces. */
export type TSliderPanelRead = Omit<ISliderPanel, 'face' | 'dark' | 'light'> &
  Partial<Record<TPanelSide, TSideRead>>;

/** One side's parts, or the panel's own; undefined when none could be read. */
const readParts = (value: unknown): TSideRead | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const numbers = isRecord(value.numbers)
    ? kept({
        ...parseLegend(value.numbers),
        zero: colourOf(value.numbers.zero),
      })
    : undefined;
  const labels = isRecord(value.labels)
    ? kept({
        ...parseLegend(value.labels),
        plate: colourOf(value.labels.plate),
      })
    : undefined;
  const readouts = isRecord(value.readouts)
    ? kept({
        ...parseLegend(value.readouts),
        window: colourOf(value.readouts.window),
        edge: colourOf(value.readouts.edge),
      })
    : undefined;
  return kept({
    dividers: parseDividers(value.dividers),
    numbers,
    labels,
    readouts,
  });
};

/**
 * The panel's parts and its sides' other than their faces; undefined when
 * none could be read. A side with nothing readable but its face is read as
 * none here and kept for that face in `lookPack.ts`.
 */
const readSliderPanel = (value: unknown): TSliderPanelRead | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  return kept({
    ...readParts(value),
    dark: readParts(value.dark),
    light: readParts(value.light),
  });
};

export default readSliderPanel;
