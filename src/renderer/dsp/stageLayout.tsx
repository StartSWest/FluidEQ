/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createContext,
  CSSProperties,
  ReactNode,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import {
  layoutOf,
  type ILayoutDials,
  type IStageLayout,
} from '../../common/lookPackLayout';
import {
  isPlacedStage,
  keepsOwnDials,
  stageDialAt,
  stageOrderAt,
  type TPlacedStage,
  type TStagePlace,
} from '../../common/stagePlaces';
import { useWornStageLayout } from '../store/wornStageLayout';
import type { TTrack } from '../widgets/KnobTrack';
import type { IHeldDials } from './heldDial';

/**
 * A stage's card under a DSP skin that brings an arrangement
 * (`lookPackLayout.ts`): what the card says of it to its sheets
 * (`_dspPlan.scss`) and to its dials. With none, or with the listener's own
 * kept, a card carries nothing and is what it always was.
 */

export interface IStageArrangement {
  layout: IStageLayout;
  /** Its frequency dials are needles on the picture (`StageNeedles`). */
  hasNeedles?: boolean;
  /** The dial last touched, for a wheel that turns it (`StageWheel`). */
  held?: IHeldDials;
}

const StageLayoutContext = createContext<IStageArrangement | undefined>(
  undefined,
);

export const StageLayoutProvider = StageLayoutContext.Provider;

const ArrangedStagesContext = createContext(false);

/**
 * A page where stages are edited, as devices: the DSP page, the Gaming tab,
 * the Mic page (`_dspStageScope.scss`). Help and What's New draw the same
 * cards in figures of their own, where a skin's arrangement has no rule to
 * place anything: a card there is FluidEQ's own whatever is worn.
 */
export const ArrangedStages = ({ children }: { children: ReactNode }) => (
  <ArrangedStagesContext.Provider value>
    {children}
  </ArrangedStagesContext.Provider>
);

/** Whether a card is on a page where stages are edited, and not in a figure. */
export const useIsStagePage = (): boolean => useContext(ArrangedStagesContext);

/**
 * `dsp-de-esser` → `deEsser`, `mic-low-cut` → `micLowCut`: a stage's card
 * is named after its stage, one the Gaming tab has of its own after the same
 * stage, and a stage the microphone alone has by its page too.
 */
export const stageOfCard = (id: string): TPlacedStage | undefined => {
  const name = id
    .replace(/^(dsp|gaming)-/, '')
    .replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return isPlacedStage(name) ? name : undefined;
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
  const isArranged = useContext(ArrangedStagesContext);
  const worn = useWornStageLayout();
  return useMemo(() => {
    const stage = stageOfCard(cardId);
    if (!isArranged || !worn || !stage) {
      return undefined;
    }
    const layout = layoutOf(worn, stage);
    return keepsOwnDials(stage) ? withOwnDials(layout) : layout;
  }, [cardId, isArranged, worn]);
};

/** The narrowest card body whose picture a needle can be read on. */
const NEEDLES_FROM = 640;

/**
 * Whether a card's frequency dials are needles: the skin asks for them and
 * the picture has the width. Read before the first paint, so a needle is
 * never first seen as a dial; with none asked for, nothing is measured.
 */
export const useNeedles = (
  element: HTMLElement | null,
  isAsked: boolean,
): boolean => {
  const [isWide, setIsWide] = useState(false);
  useLayoutEffect(() => {
    if (!element || !isAsked) {
      return undefined;
    }
    const look = () => setIsWide(element.offsetWidth >= NEEDLES_FROM);
    look();
    const observer = new ResizeObserver(look);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, isAsked]);
  return isAsked && isWide;
};

interface ICardLayoutProps {
  'data-plan'?: string;
  'data-plan-switches'?: string;
  'data-plan-choices'?: string;
  'data-plan-ears'?: string;
  'data-plan-hand'?: string;
  'data-plan-marks'?: string;
  'data-plan-letters'?: string;
  'data-plan-parts'?: string;
  style?: CSSProperties;
}

/** Whether the card this is on is arranged, for a page that then sets its parts out as groups. */
export const useIsArranged = (): boolean =>
  useContext(StageLayoutContext) !== undefined;

/** What a card says of its arrangement: the names its sheets draw by, and its sizes. */
export const cardLayoutProps = (
  layout: IStageLayout | undefined,
): ICardLayoutProps => {
  if (!layout) {
    return {};
  }
  const { plan, switches, choices, lead, trims, ears, hand, marks } = layout;
  // What the device is made of besides its plate, by name, for the sheet that
  // draws each (`_dspPlanMaterials.scss`).
  const parts = (
    ['glass', 'case', 'rail', 'handles', 'aside', 'window'] as const
  ).filter((name) => layout[name] !== undefined);
  return {
    'data-plan': plan,
    'data-plan-switches': switches === 'theme' ? undefined : switches,
    'data-plan-choices': choices === 'theme' ? undefined : choices,
    'data-plan-ears': ears === undefined ? undefined : '',
    'data-plan-hand': hand,
    'data-plan-marks': marks,
    'data-plan-letters': layout.letters,
    'data-plan-parts': parts.length > 0 ? parts.join(' ') : undefined,
    style: {
      ...(lead?.size === undefined ? {} : { '--plan-lead': lead.size }),
      ...(trims?.size === undefined ? {} : { '--plan-trim': trims.size }),
    } as CSSProperties,
  };
};

const trackOf = (dials: ILayoutDials | undefined): TTrack | undefined =>
  dials?.as === 'fader' || dials?.as === 'rule' ? dials.as : undefined;

/** The groups whose own level the engine reports: a light stands beside no other. */
const LIT = /^exciter\.(low|mid|high|organic)\./;

export interface IPlacedDial {
  /** Whether it is its group's main dial; unsaid for a dial with no place. */
  role?: 'lead' | 'trim';
  /** What draws it, where that is not the knob. */
  track?: TTrack;
  held?: IHeldDials;
  /** Its group's place on the page and its own among the trims, for a skin's colours. */
  order?: { group: number; trim: number };
  /** The level lights beside it: its stage and group. */
  lights?: string;
}

/** How a dial stands in the card it is on: its part in its group, and what draws it. */
export const usePlacedDial = (place: TStagePlace | undefined): IPlacedDial => {
  const arrangement = useContext(StageLayoutContext);
  if (place === undefined) {
    return {};
  }
  const dial = stageDialAt(place);
  const role = dial.lead ? 'lead' : 'trim';
  if (!arrangement) {
    return { role };
  }
  const { layout, hasNeedles, held } = arrangement;
  const track =
    hasNeedles && dial.onScreen
      ? 'needle'
      : trackOf(role === 'lead' ? layout.lead : layout.trims);
  return {
    role,
    track,
    held,
    order: stageOrderAt(place),
    lights:
      layout.lights && track === 'fader' && LIT.test(place)
        ? place.split('.').slice(0, 2).join('.')
        : undefined,
  };
};
