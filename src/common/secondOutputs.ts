/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TOutputDelayKind } from './outputDelay';

/**
 * The listener's second outputs on Windows: which outputs play what the main
 * one plays, and how loud each.
 *
 * Main keeps them (`main/secondOutputKeeper.ts`): the choice in a file of its
 * own, and the outputs playing from the launch, through every change of
 * Windows' outputs, with a window or without one. The window shows what main
 * says and sends what a hand changed. Nothing here but names, shapes and the
 * rules of a choice: the window's bridge carries this file, so it brings in
 * nothing else. It used to be the window's: the choice
 * lived in the page's own storage, the page asked main to start each output,
 * and main closed every one of them the moment that page went, so a second
 * output was only ever as alive as the window.
 */

/** Window → main: what is chosen and what plays, asked for as the card is built. */
export const SECOND_OUTPUTS_GET = 'second-outputs-get';
/** Window → main: an output chosen, or let go. `[guid]`. */
export const SECOND_OUTPUTS_TOGGLE = 'second-outputs-toggle';
/** Window → main: how loud one plays. `[guid, volume]`. */
export const SECOND_OUTPUTS_VOLUME = 'second-outputs-volume';
/**
 * Window → main, once: the choice the page kept in its own storage before
 * main kept it. Taken only by a main that has never had one.
 */
export const SECOND_OUTPUTS_ADOPT = 'second-outputs-adopt';
/** Main → window: the state, whenever it changes. */
export const SECOND_OUTPUTS_STATE = 'second-outputs-state';
/** Main → window: how far behind one plays. `[guid, milliseconds, kind]`. */
export const SECOND_OUTPUTS_DELAY = 'second-outputs-delay';

export interface ISecondOutputChoice {
  /** The endpoints chosen, by the GUID Windows and the engine know each by. */
  guids: string[];
  /** How loud each plays, 0 to 1; full for one that is not here. */
  volumes: Record<string, number>;
}

export interface ISecondOutputDelay {
  milliseconds: number;
  kind: TOutputDelayKind;
}

export interface ISecondOutputsState extends ISecondOutputChoice {
  /**
   * Whether main has ever kept a choice. Until it has, the window hands over
   * the one its own storage holds (`SECOND_OUTPUTS_ADOPT`).
   */
  isKept: boolean;
  /** The outputs sound is genuinely going to right now. */
  running: string[];
  /** Chosen, could have played, and did not: said until the choice moves. */
  failed: string[];
  /** The last delay each running output reported. */
  delays: Record<string, ISecondOutputDelay>;
}

export const NO_SECOND_OUTPUTS: ISecondOutputChoice = {
  guids: [],
  volumes: {},
};

const GUID =
  /^\{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}$/i;

/** An endpoint's GUID as Windows writes one, braces and all. */
export const isEndpointGuid = (value: unknown): value is string =>
  typeof value === 'string' && GUID.test(value);

/** Windows does not promise the case of a GUID's letters. */
export const sameEndpoint = (one: string, other: string): boolean =>
  one.toLowerCase() === other.toLowerCase();

const FULL_VOLUME = 1;

/** A level a second output can play at; full for anything that is no number. */
export const clampSecondOutputVolume = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(FULL_VOLUME, Math.max(0, value))
    : FULL_VOLUME;

/** Each endpoint once, the first spelling of it kept. */
const eachOnce = (guids: string[]): string[] =>
  guids.filter(
    (guid, at) => guids.findIndex((each) => sameEndpoint(each, guid)) === at,
  );

/**
 * A choice as it was written down, by this app or by the page before it;
 * undefined for anything that is not one. What is not an endpoint or not a
 * level is left out and the rest kept: one bad line must not cost somebody
 * every output they had chosen.
 */
export const readSecondOutputChoice = (
  raw: unknown,
): ISecondOutputChoice | undefined => {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return undefined;
  }
  const { guids, volumes } = raw as Record<string, unknown>;
  if (!Array.isArray(guids)) {
    return undefined;
  }
  const kept: Record<string, number> = {};
  if (typeof volumes === 'object' && volumes !== null) {
    Object.entries(volumes as Record<string, unknown>).forEach(
      ([guid, value]) => {
        if (isEndpointGuid(guid) && typeof value === 'number') {
          kept[guid] = clampSecondOutputVolume(value);
        }
      },
    );
  }
  return { guids: eachOnce(guids.filter(isEndpointGuid)), volumes: kept };
};

/** How loud `guid` plays under this choice. */
export const secondOutputVolume = (
  choice: ISecondOutputChoice,
  guid: string,
): number => {
  const found = Object.entries(choice.volumes).find(([each]) =>
    sameEndpoint(each, guid),
  );
  return found ? found[1] : FULL_VOLUME;
};

/** `guid` chosen if it was not, let go if it was. */
export const toggledSecondOutput = (
  choice: ISecondOutputChoice,
  guid: string,
): ISecondOutputChoice => ({
  ...choice,
  guids: choice.guids.some((each) => sameEndpoint(each, guid))
    ? choice.guids.filter((each) => !sameEndpoint(each, guid))
    : [...choice.guids, guid],
});

export const withSecondOutputVolume = (
  choice: ISecondOutputChoice,
  guid: string,
  volume: number,
): ISecondOutputChoice => ({
  ...choice,
  volumes: {
    ...Object.fromEntries(
      Object.entries(choice.volumes).filter(
        ([each]) => !sameEndpoint(each, guid),
      ),
    ),
    [guid]: clampSecondOutputVolume(volume),
  },
});

/**
 * The choice after Windows' main output moved from one known endpoint to
 * another.
 *
 * Picking a chosen second output as the main one trades the two: the output
 * that was main takes its place among the second ones, and every other one
 * stays. A move to an output that was not chosen clears the choice: the
 * routing was made for the main output that has just been left.
 *
 * Only for a genuine move between two known endpoints. The first reading of
 * a launch arrives as nothing and then as an endpoint, which is finding out
 * and not a move: the caller does not ask then, or the choice kept from the
 * last session would be thrown away at every start.
 */
export const afterMainOutputChanged = (
  choice: ISecondOutputChoice,
  previousMain: string,
  nextMain: string,
): ISecondOutputChoice => {
  if (choice.guids.length === 0 || sameEndpoint(previousMain, nextMain)) {
    return choice;
  }
  return {
    ...choice,
    guids: choice.guids.some((guid) => sameEndpoint(guid, nextMain))
      ? eachOnce(
          choice.guids.map((guid) =>
            sameEndpoint(guid, nextMain) ? previousMain : guid,
          ),
        )
      : [],
  };
};
