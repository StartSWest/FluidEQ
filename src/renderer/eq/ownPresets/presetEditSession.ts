/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IVoicingSettings } from '../../../common/constants';
import type { IDspSettings, IEqSettings } from '../../../common/dsp/chain';
import {
  draftBandsOf,
  draftCurveOf,
  newDraftBandId,
  type IDraftBand,
} from './presetEditBands';

/**
 * A preset of the listener's own, open for editing (Ivan, 2026-11-20, own
 * presets, Direction A): its curve and its rack, both on the DSP page — the
 * curve as its Curve filter, in violet (2026-12-02, "One Curve filter"; it
 * was shaped on the EQ page's graph and band rail until then). Nothing is
 * kept until Save; Discard puts back what played before.
 *
 * The draft plays as it is shaped: as the Preset layer, through the same
 * `dsp:<id>` voicing a preset's pick sends (`PresetEditLive`), and as the
 * rack, which is the DSP page's own while the session lasts.
 *
 * One session at a time, held here rather than in a component: the DSP
 * page, the shell and the layer names all read it, from several subtrees.
 *
 * The same session edits a Gaming profile in the Gaming Lab (frame 5 of the
 * approved "One Curve filter" mockup, 2026-12-02): the same violet bar and
 * Curve card over the game whose copy is playing, saving a profile instead of
 * a preset (`gaming`, `useGamingProfileEdit`). One piece of screen, used
 * both ways, and never two sessions open at once.
 */

/** A Gaming profile open in the Lab, on the game whose copy plays it. */
export interface IGamingProfileEdit {
  gameId: string;
  gameName: string;
  /** One of the listener's own, which Save writes; absent for a new one. */
  yoursId?: string;
}

export interface IPresetEditSession {
  /** The id the preset is kept under: its own, or the one it will get. */
  presetId: string;
  name: string;
  /** Not in the list yet: Discard leaves nothing behind. */
  isNew: boolean;
  /** Every setting of the curve but its bands, as it started. */
  base: IEqSettings;
  bands: readonly IDraftBand[];
  /** Something changed since the session began. */
  isDirty: boolean;
  /** Set when the session is a Gaming profile's, edited in the Lab. */
  gaming?: IGamingProfileEdit;
  /**
   * Kept, not playing: another preset was picked while the copy was open
   * (Ivan, 2026-12-15: "we need something there to keep the draft but be
   * able to navigate"). What plays is the pick; the draft waits, with the
   * rack it was edited with, for Back to it, Save or Discard.
   */
  parked?: { rack: IDspSettings };
  /**
   * With DSP off, the editor put aside on the Preset tab to browse the
   * presets; the draft still plays until another one is picked.
   */
  isAside?: boolean;
  /**
   * Edit was pressed on another preset over this draft, changed: its bar
   * says to keep or drop it first, rather than losing it unasked.
   */
  isAskedFirst?: boolean;
}

/** What played before the session, put back by Discard. */
export interface IPresetEditRestore {
  dsp: IDspSettings;
  voicing: IVoicingSettings | undefined;
}

type TListener = () => void;
const listeners = new Set<TListener>();
let session: IPresetEditSession | undefined;
let restore: IPresetEditRestore | undefined;

const publish = (next: IPresetEditSession | undefined) => {
  session = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: TListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const readSession = () => session;
const readLiveSession = () => (session?.parked ? undefined : session);

export const usePresetEditSession = (): IPresetEditSession | undefined =>
  useSyncExternalStore(subscribe, readSession, readSession);

/**
 * The session while its draft is what plays: none while it is parked, so
 * the curve drawn, the Curve card and the layer sent are the pick's then.
 */
export const useLivePresetEditSession = (): IPresetEditSession | undefined =>
  useSyncExternalStore(subscribe, readLiveSession, readLiveSession);

export const readPresetEditSession = (): IPresetEditSession | undefined =>
  session;

export const readPresetEditRestore = (): IPresetEditRestore | undefined =>
  restore;

/** The curve the session plays now. */
export const sessionCurve = (one: IPresetEditSession): IEqSettings =>
  draftCurveOf(one.base, one.bands);

/**
 * The name the layer shows while a new preset is being made: it is in no
 * list yet, and "Custom" would be wrong about it.
 */
export const editedPresetName = (presetId: string): string | undefined =>
  session?.presetId === presetId && !session.parked ? session.name : undefined;

export const startPresetEditSession = (
  start: Pick<IPresetEditSession, 'presetId' | 'name' | 'isNew' | 'gaming'> & {
    curve: IEqSettings;
  },
  before: IPresetEditRestore,
) => {
  restore = before;
  publish({
    presetId: start.presetId,
    name: start.name,
    isNew: start.isNew,
    base: start.curve,
    bands: draftBandsOf(start.curve),
    isDirty: start.isNew,
    ...(start.gaming ? { gaming: start.gaming } : {}),
  });
};

/**
 * A draft kept from the last run of the app, opened again as it was
 * (`PresetDraftKeeper`): playing over `before`, or parked with `parked.rack`.
 */
export const reopenPresetEdit = (
  kept: Pick<IPresetEditSession, 'presetId' | 'name' | 'isNew' | 'isDirty'> & {
    base: IEqSettings;
    curve: IEqSettings;
    isAside: boolean;
  },
  returns:
    | { before: IPresetEditRestore | undefined }
    | { parked: { rack: IDspSettings } },
) => {
  const parked = 'parked' in returns ? returns.parked : undefined;
  restore = 'before' in returns ? returns.before : undefined;
  publish({
    presetId: kept.presetId,
    name: kept.name,
    isNew: kept.isNew,
    base: kept.base,
    bands: draftBandsOf(kept.curve),
    isDirty: kept.isDirty,
    // A parked draft waits in its bar, never in an open editor.
    isAside: parked !== undefined || kept.isAside,
    ...(parked ? { parked } : {}),
  });
};

export const endPresetEditSession = () => {
  restore = undefined;
  publish(undefined);
};

const update = (
  make: (one: IPresetEditSession) => Partial<IPresetEditSession> | undefined,
) => {
  if (!session) {
    return;
  }
  const patch = make(session);
  if (patch) {
    publish({ ...session, ...patch });
  }
};

/**
 * The draft's bands made `curve`'s, as the Curve card edits them: whole, by
 * place (Ivan, 2026-12-02, "One Curve filter": a preset's curve is edited in
 * the DSP page's Curve card, no longer on the EQ page's graph and rail). A
 * band keeps the id of the one in its place; the ones past the old count get
 * ids of their own.
 */
export const setDraftCurve = (curve: IEqSettings) =>
  update((one) => ({
    bands: curve.bands.map((band, at) => ({
      id: one.bands[at]?.id ?? newDraftBandId(),
      band,
    })),
    isDirty: true,
  }));

/**
 * Another preset picked over the draft: kept with `rack`, the last it was
 * heard with, and no longer playing. What played before the session is no
 * longer what to put back: the pick is what plays now.
 */
export const parkPresetEdit = (rack: IDspSettings) => {
  restore = undefined;
  update(() => ({ parked: { rack }, isAside: true, isAskedFirst: undefined }));
};

/**
 * Back to the draft: playing again over `before`, which Discard now puts
 * back, and its editor shown.
 */
export const resumePresetEdit = (before: IPresetEditRestore) => {
  restore = before;
  update(() => ({
    parked: undefined,
    isAside: false,
    isAskedFirst: undefined,
  }));
};

/** The editor put aside, or brought back, while the draft plays. */
export const setPresetEditAside = (isAside: boolean) =>
  update((one) =>
    Boolean(one.isAside) === isAside
      ? undefined
      : { isAside, isAskedFirst: undefined },
  );

/** Edit pressed on another preset over this changed draft. */
export const askToFinishDraftFirst = () =>
  update((one) => (one.isAskedFirst ? undefined : { isAskedFirst: true }));

/** The rack moved on the DSP page: the session has something to keep. */
export const markPresetEditDirty = () =>
  update((one) => (one.isDirty ? undefined : { isDirty: true }));
