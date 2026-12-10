/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type {
  ISoundDraftCard,
  ISoundMeasureCard,
} from '../../common/soundChat/soundChat';
import type { ISmartRetouch } from '../../common/smartPreset/smartPreset';
import type {
  ISmartProgress,
  TSmartFailure,
  TSmartMeasured,
  TSmartReference,
} from '../../common/smartPreset/smartRun';

/**
 * What the window knows of Smart EQ making a preset: which record it is
 * for, how far it has got, and the cards of what it measured and made.
 * The draft itself is the sound chat's draft (`soundChatStore.ts`), so
 * Before / Draft, Keep and Bring back are the very same ones.
 *
 * One run at a time, kept here and not in the pane: the pane goes when the
 * member leaves the DSP page, and a measurement under way goes on.
 */

/** The record a preset is made for, as the member reads it. */
export interface ISmartSubject {
  reference: TSmartReference;
  /** "Title — Artist", as a pin of Tune with AI names it. */
  name: string;
}

/** Where the style a preset starts from came from. */
export type TSmartStyleFrom = 'tags' | 'member' | 'none';

export type TSmartPhase =
  'measuring' | 'building' | 'checking' | 'done' | 'failed';

export interface ISmartRun {
  subject: ISmartSubject;
  phase: TSmartPhase;
  progress?: ISmartProgress;
  /** What was measured, kept so a retouch measures nothing again. */
  measured?: Extract<TSmartMeasured, { ok: true }>;
  /** The genre preset it starts from, by its chain's id; '' for none. */
  style?: string;
  styleFrom?: TSmartStyleFrom;
  retouch: ISmartRetouch;
  measureCard?: ISoundMeasureCard;
  draftCard?: ISoundDraftCard;
  /** Nothing of the record's tone differed from the style's own preset. */
  asItIs?: boolean;
  /** Too little was heard to judge the tone. */
  unjudged?: boolean;
  /** An album whose songs are this far apart: one preset is a compromise. */
  compromiseDb?: number;
  failure?: TSmartFailure;
  /**
   * Asked for from the graph's page with the graph out: the pane is not
   * opened over the measuring, which is watched on the graph, but once the
   * draft plays (`SmartEqRunner.tsx`).
   */
  land?: boolean;
}

interface ISmartEqState {
  /** Which of the pane's two the member is on. */
  mode: 'smart' | 'ai';
  run?: ISmartRun;
  /** Counted up for each run asked for: the runner starts on a new number. */
  asked: number;
  /** What the newest ask is: a new record, or the same one made again. */
  ask?:
    | { what: 'new'; subject: ISmartSubject; land?: boolean }
    | { what: 'again'; style?: string; retouch?: ISmartRetouch };
}

let state: ISmartEqState = { mode: 'ai', asked: 0 };
const listeners = new Set<() => void>();

const set = (patch: Partial<ISmartEqState>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

export const readSmartEq = (): ISmartEqState => state;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSmartEq = (): ISmartEqState =>
  useSyncExternalStore(subscribe, readSmartEq, readSmartEq);

export const setSmartMode = (mode: 'smart' | 'ai') => set({ mode });

/** A preset asked for a record: measured from the start. */
export const askSmartEqFor = (subject: ISmartSubject, land = false) =>
  set({
    mode: 'smart',
    asked: state.asked + 1,
    ask: { what: 'new', subject, ...(land ? { land } : {}) },
  });

/** The same record made again, with another style or another retouch. */
export const askSmartEqAgain = (change: {
  style?: string;
  retouch?: ISmartRetouch;
}) => {
  if (state.run?.measured) {
    set({ asked: state.asked + 1, ask: { what: 'again', ...change } });
  }
};

/** The run as the runner leaves it at each step. */
export const setSmartRun = (run: ISmartRun | undefined) => {
  const { run: _was, ...rest } = state;
  state = run ? { ...rest, run } : rest;
  listeners.forEach((listener) => listener());
};

export const patchSmartRun = (patch: Partial<ISmartRun>) => {
  if (state.run) {
    setSmartRun({ ...state.run, ...patch });
  }
};

const bridge = () => window.electron?.ipcRenderer;

export const cancelSmartPreset = () =>
  bridge()?.smartEqCancel?.() ?? Promise.resolve();
