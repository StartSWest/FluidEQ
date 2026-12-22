/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createContext, CSSProperties, useContext, useMemo } from 'react';
import {
  layoutOf,
  type ILayoutDials,
  type IStageLayout,
} from '../../common/lookPackLayout';
import {
  isPlacedStage,
  keepsOwnDials,
  stageDialAt,
  type TPlacedStage,
  type TStagePlace,
} from '../../common/stagePlaces';
import { useWornStageLayout } from '../store/wornStageLayout';
import type { TTrack } from '../widgets/KnobTrack';

/**
 * A stage's card under a DSP skin that brings an arrangement
 * (`lookPackLayout.ts`): what the card says of it to its sheets
 * (`_dspPlan.scss`) and to its dials. With none, or with the listener's own
 * kept, a card carries nothing and is what it always was.
 */

const StageLayoutContext = createContext<IStageLayout | undefined>(undefined);

export const StageLayoutProvider = StageLayoutContext.Provider;

/** `dsp-de-esser` → `deEsser`: a stage's card is named after its stage. */
export const stageOfCard = (id: string): TPlacedStage | undefined => {
  const name = id
    .replace(/^dsp-/, '')
    .replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return id.startsWith('dsp-') && isPlacedStage(name) ? name : undefined;
};

/** A stage that keeps its own dials takes the rest of the arrangement alone. */
const withOwnDials = (layout: IStageLayout): IStageLayout => ({
  ...layout,
  lead: { size: layout.lead?.size },
  trims: { size: layout.trims?.size },
  frequencies: 'dials',
});

/** The worn arrangement for a card, by its id, or none. */
export const useCardLayout = (cardId: string): IStageLayout | undefined => {
  const worn = useWornStageLayout();
  return useMemo(() => {
    const stage = stageOfCard(cardId);
    if (!worn || !stage) {
      return undefined;
    }
    const layout = layoutOf(worn, stage);
    return keepsOwnDials(stage) ? withOwnDials(layout) : layout;
  }, [cardId, worn]);
};

interface ICardLayoutProps {
  'data-plan'?: string;
  'data-plan-screen'?: string;
  'data-plan-switches'?: string;
  'data-plan-choices'?: string;
  'data-plan-words'?: string;
  'data-plan-lead'?: string;
  'data-plan-trims'?: string;
  'data-plan-ears'?: string;
  style?: CSSProperties;
}

/** What a card says of its arrangement: the names its sheets draw by, and its sizes. */
export const cardLayoutProps = (
  layout: IStageLayout | undefined,
): ICardLayoutProps => {
  if (!layout) {
    return {};
  }
  const { plan, screenAt, switches, choices, words, lead, trims, ears } =
    layout;
  return {
    'data-plan': plan,
    'data-plan-screen': screenAt,
    'data-plan-switches': switches === 'theme' ? undefined : switches,
    'data-plan-choices': choices === 'theme' ? undefined : choices,
    'data-plan-words': words,
    'data-plan-lead': lead?.as ?? 'knob',
    'data-plan-trims': trims?.as ?? 'knob',
    'data-plan-ears': ears === undefined ? undefined : '',
    style: {
      ...(lead?.size === undefined ? {} : { '--plan-lead': lead.size }),
      ...(trims?.size === undefined ? {} : { '--plan-trim': trims.size }),
    } as CSSProperties,
  };
};

const trackOf = (dials: ILayoutDials | undefined): TTrack | undefined =>
  dials?.as === 'fader' || dials?.as === 'rule' ? dials.as : undefined;

export interface IPlacedDial {
  /** Whether it is its group's main dial; unsaid for a dial with no place. */
  role?: 'lead' | 'trim';
  /** What draws it, where that is not the knob. */
  track?: TTrack;
}

/** How a dial stands in the card it is on: its part in its group, and what draws it. */
export const usePlacedDial = (place: TStagePlace | undefined): IPlacedDial => {
  const layout = useContext(StageLayoutContext);
  if (place === undefined) {
    return {};
  }
  const role = stageDialAt(place).lead ? 'lead' : 'trim';
  return {
    role,
    track: layout && trackOf(role === 'lead' ? layout.lead : layout.trims),
  };
};
