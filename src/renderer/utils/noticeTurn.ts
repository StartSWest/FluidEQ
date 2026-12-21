/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect, useReducer, useSyncExternalStore } from 'react';

/**
 * Which notice may be on screen, decided once, in React.
 *
 * The notices used to hide one another from the stylesheets, with rules of
 * the form `body:has(.a) .b { display: none }`. A `:has()` anchored on the
 * body is a question about the whole document, so the browser had to be
 * ready to ask it again after a change anywhere in the window — a row of the
 * Library scrolled in, a readout rewritten — to learn whether some notice had
 * arrived. Each notice now says here whether it wants the screen, and a
 * notice that has to wait renders nothing at all.
 *
 * Wanting the screen is what being in the document used to mean to those
 * rules, so a notice that is itself waiting still holds back the ones below
 * it, exactly as a `display: none` element still matched their `:has()`.
 *
 * The order is the one the stylesheets encoded, unchanged. Every notice is
 * drawn in one stack at the window's bottom right (`NoticeDock`), where two
 * no longer land on top of each other; the order still decides which say
 * something at once, because a pile of cards arriving together reads as a
 * malfunction and a prompt with a deadline comes before news:
 *
 * - **The engine's notices** show one card at a time. The output notice and
 *   the Room's 7.1 offer come first; the engine trouble notice waits for
 *   both; the engine update notice waits for all three. (The output notice
 *   over the Room's offer is the output panel's own decision, made where
 *   both are rendered.)
 * - **The news** shows one card at a time, and gives way to every prompt:
 *   anything modal, any of the engine's cards, the restart and capture
 *   notices, the missing-engine banner, the two song toasts (the Smart EQ
 *   one before the song's own sound, one card at a time), and full screen,
 *   which keeps the picture clear. Then the outputs whose lost profile
 *   the launch replaced, then the Plus terms notice, then news of a scene
 *   reviewed, then the server's word on the account's scenes, then the one
 *   word that desktop backgrounds moved to FluidWallpapers, then the free
 *   week that ended, then the starter credits, then the terms said to an
 *   account that has agreed to none, then new scenes announced.
 *
 * - **Auto EQ's panel**, open, holds every notice back, engine and news:
 *   it opens above its button when the page has no room below, up to the
 *   titlebar, and a card arriving while it is open covered its top — the
 *   song's own notice over its Forget (2026-11-20). A notice waits, never
 *   drops: the song notices carry an Undo or a Don't save the panel does not
 *   offer, and they show, lingering in full, once it closes.
 *
 * Everything not named as waiting for something above never waits.
 */
export type TNoticeClaim =
  /** The output panel's notice: this output is not being processed. */
  | 'output'
  /** The Room's offer to set the output to 7.1 (`RoomOutputNotice`). */
  | 'room'
  | 'engineTrouble'
  | 'engineUpdate'
  /** The shell's restart and live-capture notices. */
  | 'audioRestart'
  /** The missing-engine banner (`PrereqMissingModal`). */
  | 'prereq'
  | 'songEq'
  /** A song's own sound put back on (`SongSoundNotice`). */
  | 'songSound'
  /** Outputs whose lost profile the launch replaced (`ProfileRecoveredNotice`). */
  | 'profiles'
  | 'plusTerms'
  | 'sceneReview'
  /** What the server tells an account about its scenes (`MemberNotice`). */
  | 'memberNotice'
  /** Desktop backgrounds moved to FluidWallpapers, said once (`DesktopMovedNotice`). */
  | 'desktopMoved'
  /** The free week has ended, and what kept them from Plus (`PlusTrialEndedNotice`). */
  | 'trialEnded'
  /** The starter credits offered to a new member (`StarterWelcome`). */
  | 'starterWelcome'
  /** The terms, for an account that has agreed to none (`PlusTermsNotice`). */
  | 'accountTerms'
  /** New scenes announced, big (`SceneAnnouncementDialog`). */
  | 'sceneAnnouncement'
  | 'appNews'
  /** A look new in the Store, said once (`NewLookNotice`). */
  | 'newLook'
  /** The window is full screen: graph or media (`useAppFullMark`). */
  | 'appFull'
  /** Auto EQ's panel is open (`useAutoEqButton`). */
  | 'autoEqPanel'
  /**
   * An `aria-modal="true"` element anywhere in the document. Not claimed by
   * anybody: the dialogs that carry it do not know about notices, so this
   * module looks for them itself, and only while a notice that waits for
   * them wants the screen (see `watchModals`).
   */
  | 'modal';

/** Everything the corner waits for, before the corner's own order. */
const CORNER_WAITS_FOR: readonly TNoticeClaim[] = [
  'modal',
  'autoEqPanel',
  'output',
  'room',
  'engineTrouble',
  'engineUpdate',
  'audioRestart',
  'prereq',
  'songEq',
  'songSound',
  'appFull',
];

/** For each notice, the claims that keep it off the screen. */
export const NOTICE_WAITS_FOR: Readonly<
  Record<TNoticeClaim, readonly TNoticeClaim[]>
> = {
  output: ['autoEqPanel'],
  room: ['autoEqPanel'],
  engineTrouble: ['autoEqPanel', 'output', 'room'],
  engineUpdate: ['autoEqPanel', 'output', 'room', 'engineTrouble'],
  audioRestart: ['autoEqPanel'],
  prereq: ['autoEqPanel'],
  songEq: ['autoEqPanel'],
  songSound: ['autoEqPanel', 'songEq'],
  // About the sound being heard, so before anything else in the corner.
  profiles: CORNER_WAITS_FOR,
  plusTerms: [...CORNER_WAITS_FOR, 'profiles'],
  sceneReview: [...CORNER_WAITS_FOR, 'profiles', 'plusTerms'],
  memberNotice: [...CORNER_WAITS_FOR, 'profiles', 'plusTerms', 'sceneReview'],
  // Something the listener noticed missing from their desktop: after the
  // account's own answers, ahead of every piece of news.
  desktopMoved: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
  ],
  trialEnded: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
    'desktopMoved',
  ],
  // After everything about the account that is owed an answer; ahead of
  // the news, which a new member has no stake in yet.
  starterWelcome: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
    'desktopMoved',
    'trialEnded',
  ],
  // Not `plusTerms`, which tells somebody a text they agreed to has changed:
  // an account just made has its free credits to hear about first.
  accountTerms: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
    'desktopMoved',
    'trialEnded',
    'starterWelcome',
  ],
  // Waits for every notice that carries something to do or to know first:
  // an announcement is news, never urgent.
  sceneAnnouncement: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
    'desktopMoved',
    'trialEnded',
    'starterWelcome',
    'accountTerms',
  ],
  appFull: [],
  autoEqPanel: [],
  appNews: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
    'desktopMoved',
    'trialEnded',
    'starterWelcome',
    'accountTerms',
    'sceneAnnouncement',
  ],
  // The quietest news: a look for sale, after the app's own.
  newLook: [
    ...CORNER_WAITS_FOR,
    'profiles',
    'plusTerms',
    'sceneReview',
    'memberNotice',
    'desktopMoved',
    'trialEnded',
    'starterWelcome',
    'accountTerms',
    'sceneAnnouncement',
    'appNews',
  ],
  modal: [],
};

/** Whether `notice` may be on screen while `claimed` want it. */
export const noticeMayShow = (
  notice: TNoticeClaim,
  claimed: ReadonlySet<TNoticeClaim>,
): boolean => !NOTICE_WAITS_FOR[notice].some((other) => claimed.has(other));

/** Anything a person has to answer before the window is theirs again. */
const MODAL = '[aria-modal="true"]';

/** The notices that wait for a modal; the watch runs only while one wants in. */
const WAITS_FOR_MODAL = (
  Object.keys(NOTICE_WAITS_FOR) as TNoticeClaim[]
).filter((notice) => NOTICE_WAITS_FOR[notice].includes('modal'));

const counts = new Map<TNoticeClaim, number>();
let claimed: ReadonlySet<TNoticeClaim> = new Set();
let isModalUp = false;
let modalWatch: MutationObserver | undefined;
const listeners = new Set<() => void>();

const holdsModal = (node: Node): boolean =>
  node instanceof Element &&
  (node.matches(MODAL) || node.querySelector(MODAL) !== null);

/** A batch of changes that could have brought a dialog or taken one away. */
const touchesModal = (records: MutationRecord[]) =>
  records.some(
    (record) =>
      record.type === 'attributes' ||
      Array.from(record.addedNodes).some(holdsModal) ||
      Array.from(record.removedNodes).some(holdsModal),
  );

const isClaimed = (claim: TNoticeClaim) => (counts.get(claim) ?? 0) > 0;

/**
 * Start or stop looking for dialogs, as the notices that wait for them come
 * and go.
 *
 * Only elements added or taken away, and changes to `aria-modal` itself, are
 * looked at, and only the added or removed subtree is searched; the whole
 * document is asked again only when one of those held a modal. None of it
 * runs while no corner notice has anything to say, which is nearly always.
 */
const watchModals = (onChange: () => void) => {
  const wanted =
    typeof document !== 'undefined' &&
    typeof MutationObserver !== 'undefined' &&
    WAITS_FOR_MODAL.some(isClaimed);
  if (wanted && !modalWatch) {
    modalWatch = new MutationObserver((records) => {
      if (touchesModal(records)) {
        isModalUp = document.querySelector(MODAL) !== null;
        onChange();
      }
    });
    modalWatch.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-modal'],
    });
    isModalUp = document.querySelector(MODAL) !== null;
  } else if (!wanted && modalWatch) {
    modalWatch.disconnect();
    modalWatch = undefined;
    isModalUp = false;
  }
};

const publish = () => {
  watchModals(publish);
  const next = new Set<TNoticeClaim>(
    Array.from(counts.keys()).filter(isClaimed),
  );
  if (isModalUp) {
    next.add('modal');
  }
  const same =
    next.size === claimed.size &&
    Array.from(next).every((claim) => claimed.has(claim));
  if (same) {
    return;
  }
  claimed = next;
  listeners.forEach((listener) => listener());
};

/**
 * Say that `claim` wants the screen until the returned function is called.
 * Counted, so two copies of one notice (the restart and the capture notice
 * are both `audioRestart`) hold it until both are gone.
 */
export const claimNotice = (
  claim: Exclude<TNoticeClaim, 'modal'>,
): (() => void) => {
  counts.set(claim, (counts.get(claim) ?? 0) + 1);
  publish();
  let isHeld = true;
  return () => {
    if (!isHeld) {
      return;
    }
    isHeld = false;
    counts.set(claim, Math.max(0, (counts.get(claim) ?? 0) - 1));
    publish();
  };
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const readClaimed = () => claimed;

/**
 * Claim the screen for as long as `wants` holds, for a notice nothing ever
 * hides. In a layout effect, so a notice arriving and the ones it hides
 * going happen before the frame is painted, as the stylesheet rule did.
 */
export const useNoticeClaim = (
  claim: Exclude<TNoticeClaim, 'modal'>,
  wants: boolean,
) => {
  useLayoutEffect(
    () => (wants ? claimNotice(claim) : undefined),
    [claim, wants],
  );
};

/**
 * Claim the screen for as long as `wants` holds, and answer whether this
 * notice has it now.
 */
export const useNoticeTurn = (
  notice: Exclude<TNoticeClaim, 'modal'>,
  wants: boolean,
): boolean => {
  useNoticeClaim(notice, wants);
  const current = useSyncExternalStore(subscribe, readClaimed, readClaimed);
  // `useSyncExternalStore` subscribes after the frame is painted. A claim
  // made in the commit that mounts this notice lands before then, and would
  // otherwise show both cards for a frame.
  const [, recheck] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    if (readClaimed() !== current) {
      recheck();
    }
  });
  return wants && noticeMayShow(notice, current);
};
