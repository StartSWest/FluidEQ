/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHAT THE STORE COUNTS, AND WHERE A SALE STARTED (premium 0194; Ivan,
 * 2026-12-21).
 *
 * Two different things, kept apart:
 * - **Steps**: a look's or a scene's page opened, a scene's clip seen, Buy
 *   pressed, Get Plus pressed. Anonymous daily totals, held on this computer
 *   and sent together (`main/plus/storeStepCount.ts`).
 * - **Where a sale started** (`ISaleFrom`): the place in the app, and the
 *   look or scene, that somebody went on to pay or started the free week
 *   from. The account's own, like the purchase it may become.
 *
 * Never here: what is played, what is searched, or time in the app (Ivan,
 * 2026-10-24).
 */

/** The terms revision that says both are sent. */
export const STORE_COUNT_TERMS = 20;

/** The one-way channel a step reaches main on. */
export const STORE_STEP_CHANNEL = 'store-step';

export const STORE_STEPS = ['opened', 'tried', 'buy', 'plus'] as const;
export type TStoreStep = (typeof STORE_STEPS)[number];

/**
 * A look or a scene as both name it: `look:<id>`, `scene:<id>` for one of
 * FluidEQ's own scenes, `scene:<author>:<id>` for a member's.
 */
export type TStoreItem = `look:${string}` | `scene:${string}`;

export interface IStoreStep {
  item: TStoreItem;
  step: TStoreStep;
}

/**
 * The ways into a purchase, in the words the server keeps. They are read by
 * name, so one already sent is never given another meaning.
 */
export const SALE_PLACES = [
  /** A look's page, and its card on a shelf. */
  'look-page',
  'look-card',
  /** The Store's front page band, and the band at the head of a shelf. */
  'store-front',
  'store-shelf',
  /** A scene's page, and its card in the gallery. */
  'scene-page',
  'scene-card',
  /** The Plus offer at the head of Scenes. */
  'scenes-front',
  /** Keep Plus, while the free week runs. */
  'trial-running',
  /** The free week ended: the card in Scenes, and the notice on opening. */
  'trial-ended',
  'trial-ended-notice',
  /** "Dress your FluidEQ": its shelf, and the week's last days in it. */
  'dress',
  'dress-ending',
  /** Plus ended: the card with the scenes that stopped. */
  'plus-ended',
  'whats-new',
  'account',
] as const;
export type TSalePlace = (typeof SALE_PLACES)[number];

export interface ISaleFrom {
  place: TSalePlace;
  item?: TStoreItem;
}

/** The server's own rule for an item, with its kind before it. */
const STORE_ITEM =
  /^(?:look:|scene:(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}:)?)[a-z][a-z0-9-]{1,47}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isStoreItem = (value: unknown): value is TStoreItem =>
  typeof value === 'string' && STORE_ITEM.test(value);

const isStoreStep = (value: unknown): value is TStoreStep =>
  (STORE_STEPS as readonly unknown[]).includes(value);

const isSalePlace = (value: unknown): value is TSalePlace =>
  (SALE_PLACES as readonly unknown[]).includes(value);

export const lookItem = (id: string): TStoreItem => `look:${id}`;

export const sceneItem = (scene: {
  official?: boolean;
  authorId: string;
  sceneId: string;
}): TStoreItem =>
  scene.official
    ? `scene:${scene.sceneId}`
    : `scene:${scene.authorId}:${scene.sceneId}`;

/** A step as the window sent it, or undefined when it does not read. */
export const readStoreStep = (value: unknown): IStoreStep | undefined =>
  isRecord(value) && isStoreItem(value.item) && isStoreStep(value.step)
    ? { item: value.item, step: value.step }
    : undefined;

/**
 * Where a sale started, as the window sent it. Undefined when the place does
 * not read, and without its item when that does not: it says something about
 * a sale and must never be a reason to refuse one.
 */
export const readSaleFrom = (value: unknown): ISaleFrom | undefined => {
  if (!isRecord(value) || !isSalePlace(value.place)) {
    return undefined;
  }
  return {
    place: value.place,
    ...(isStoreItem(value.item) ? { item: value.item } : {}),
  };
};
