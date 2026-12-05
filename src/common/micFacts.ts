/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What Windows itself does with one microphone, beside the effects registered
 * on it (Ivan, 2026-12-04: "for the mic tab do we have any other standard
 * windows processing or software to be aware of like we did for output?").
 *
 * The own-effects switch covers what a maker registers in Windows' effect
 * lists. These are the things that shape a voice, or decide whether the rack
 * is heard at all, and are in no list: which microphone apps are handed, a
 * Bluetooth headset's call mode, a boost or an automatic gain in the driver,
 * "Listen to this device", an app taking the microphone for itself, the apps
 * recording it now with their own clean-up, and what Windows does to every
 * other sound during a call. `windows-mic-facts.ps1` reads them; none is this
 * app's to switch, so the card says each one and leads to Windows' page.
 *
 * Every field is undefined where Windows would not say: a note is made only
 * from a fact that was read, never from a missing one.
 */

export interface IMicApp {
  /** The app as Windows describes its program, else the program's name. */
  name: string;
}

export interface IMicFacts {
  /** The microphone apps are given when they do not ask for one by name. */
  isDefault?: boolean;
  /** The one call apps are given by default; Windows keeps the two apart. */
  isDefaultForCalls?: boolean;
  /** Which microphone has that place instead, by Windows' name. */
  defaultName?: string;
  defaultForCallsName?: string;
  /** The bus Windows found it on: `USB`, `BTHHFENUM`, a driver's own. */
  enumerator?: string;
  /** "Listen to this device": Windows plays it through an output. */
  listen?: boolean;
  /** An app may take the microphone for itself alone (exclusive mode). */
  exclusiveAllowed?: boolean;
  /** Its recording level in Windows, 0 to 100. */
  level?: number;
  muted?: boolean;
  /** Gain the driver adds ahead of everything, and the most it offers. */
  boostDb?: number;
  boostMostDb?: number;
  /** The driver's own automatic gain. */
  automaticGain?: boolean;
  /** Apps recording it now, this one left out. */
  apps: IMicApp[];
  /**
   * Windows' "when Windows detects communications activity": 0 mutes every
   * other sound, 1 takes 80% off, 2 takes 50% off, 3 leaves them alone.
   */
  callsTurnOthersDown?: number;
}

export const NO_MIC_FACTS: IMicFacts = { apps: [] };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const flag = (value: unknown): boolean | undefined =>
  typeof value === 'boolean' ? value : undefined;

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim().length > 0
    ? value.trim().slice(0, 200)
    : undefined;

const within = (
  value: unknown,
  least: number,
  most: number,
): number | undefined =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(most, Math.max(least, value))
    : undefined;

/** The most apps one row names; a machine recording through more is rare. */
const MOST_APPS = 12;

/** The script's answer, or anything sent over the bridge, made safe to show. */
export const clampMicFacts = (value: unknown): IMicFacts => {
  if (!isRecord(value)) {
    return NO_MIC_FACTS;
  }
  const names = (Array.isArray(value.apps) ? value.apps : [])
    .map((app) => (isRecord(app) ? text(app.name) : undefined))
    .filter((name): name is string => name !== undefined);
  const ducking = within(value.callsTurnOthersDown, 0, 3);
  return {
    isDefault: flag(value.isDefault),
    isDefaultForCalls: flag(value.isDefaultForCalls),
    defaultName: text(value.defaultName),
    defaultForCallsName: text(value.defaultForCallsName),
    enumerator: text(value.enumerator),
    listen: flag(value.listen),
    exclusiveAllowed: flag(value.exclusiveAllowed),
    level: within(value.level, 0, 100),
    muted: flag(value.muted),
    boostDb: within(value.boostDb, 0, 120),
    boostMostDb: within(value.boostMostDb, 0, 120),
    automaticGain: flag(value.automaticGain),
    apps: [...new Set(names)].slice(0, MOST_APPS).map((name) => ({ name })),
    callsTurnOthersDown:
      ducking === undefined ? undefined : Math.round(ducking),
  };
};

/**
 * Windows lists a Bluetooth headset's microphone under its hands-free
 * service. That service is the call mode itself: while anything records the
 * microphone the headset leaves its music mode, and its headphones play at
 * call quality.
 */
const HANDS_FREE = /^BTHHF/i;

export type TMicNoteId =
  | 'muted'
  | 'silent'
  | 'handsFree'
  | 'listen'
  | 'notDefault'
  | 'notDefaultForCalls'
  | 'boost'
  | 'automaticGain'
  | 'apps'
  | 'callsMute'
  | 'callsDown'
  | 'exclusive';

export interface IMicNote {
  id: TMicNoteId;
  /** `warn`: it stops or spoils the voice now. `know`: worth knowing. */
  tone: 'warn' | 'know';
  /** What the sentence names: a microphone, the apps, an amount. */
  values: Record<string, string | number>;
}

/** How much of every other sound Windows takes off during a call, in %. */
const CALL_CUT: Partial<Record<number, number>> = { 1: 80, 2: 50 };

/**
 * The notes one microphone's facts come to, the ones that stop or spoil the
 * voice first. Made from facts that were read: an unknown says nothing.
 */
export const micNotes = (facts: IMicFacts): IMicNote[] => {
  const notes: IMicNote[] = [];
  const add = (
    id: TMicNoteId,
    tone: IMicNote['tone'],
    values: IMicNote['values'] = {},
  ) => notes.push({ id, tone, values });

  if (facts.muted === true) {
    add('muted', 'warn');
  } else if (facts.level === 0) {
    add('silent', 'warn');
  }
  if (facts.enumerator !== undefined && HANDS_FREE.test(facts.enumerator)) {
    add('handsFree', 'warn');
  }
  if (facts.listen === true) {
    add('listen', 'warn');
  }
  if (facts.isDefault === false && facts.defaultName) {
    add('notDefault', 'know', { name: facts.defaultName });
  }
  if (facts.isDefaultForCalls === false && facts.defaultForCallsName) {
    add('notDefaultForCalls', 'know', { name: facts.defaultForCallsName });
  }
  if (facts.boostDb !== undefined && facts.boostDb > 0) {
    add('boost', 'know', { db: facts.boostDb });
  }
  if (facts.automaticGain === true) {
    add('automaticGain', 'know');
  }
  if (facts.apps.length > 0) {
    add('apps', 'know', {
      apps: facts.apps.map((app) => app.name).join(', '),
    });
  }
  if (facts.callsTurnOthersDown === 0) {
    add('callsMute', 'know');
  }
  const cut =
    facts.callsTurnOthersDown === undefined
      ? undefined
      : CALL_CUT[facts.callsTurnOthersDown];
  if (cut !== undefined) {
    add('callsDown', 'know', { percent: cut });
  }
  // Windows' default, never written until somebody unticks it: only an
  // explicit "no" means an app cannot.
  if (facts.exclusiveAllowed !== false) {
    add('exclusive', 'know');
  }
  return [
    ...notes.filter((note) => note.tone === 'warn'),
    ...notes.filter((note) => note.tone === 'know'),
  ];
};
