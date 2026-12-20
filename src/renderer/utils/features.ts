/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import {
  FEATURES,
  FEATURES_OFF_KEY,
  isFeature,
  readFeaturesOff,
  sameFeaturesOff,
  type TFeature,
  type TFeaturesOff,
} from 'common/features';
import { reportError } from './logger';
import { runsOnLinux } from './platform';

/**
 * Which parts of FluidEQ are switched off (`common/features.ts`), as the
 * window knows it.
 *
 * Main keeps the choice (`featureSwitches.ts`) because it has to know it
 * before the window exists. The window keeps a copy in its own storage only
 * so the first frame is already right: read from main, a part switched off
 * would draw its tab for a frame and then take it away, moving every tab
 * beside it. Main's answer wins whenever the two differ (after the main
 * menu's reset, which empties this copy and main's file together).
 */

const readCopy = (): TFeaturesOff => {
  try {
    const stored = window.localStorage.getItem(FEATURES_OFF_KEY);
    return stored ? readFeaturesOff(JSON.parse(stored)) : [];
  } catch {
    return [];
  }
};

const writeCopy = (off: TFeaturesOff) => {
  try {
    window.localStorage.setItem(FEATURES_OFF_KEY, JSON.stringify(off));
  } catch {
    // Only the first frame of the next launch reads it, and main's answer
    // puts that frame right straight after.
  }
};

let off: TFeaturesOff = readCopy();
const listeners = new Set<() => void>();

const publish = (next: TFeaturesOff) => {
  if (sameFeaturesOff(next, off)) {
    return;
  }
  off = next;
  writeCopy(next);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const bridge = () => window.electron?.ipcRenderer;

/** What is switched off now, for code that runs outside React. */
export const readFeaturesOffNow = (): TFeaturesOff => off;

export const isFeatureOn = (feature: TFeature): boolean =>
  !off.includes(feature);

/**
 * The parts this computer can run, for every list of their switches. Not Mic
 * on Linux: its voice rack runs inside the Windows engine on the microphone,
 * and the Linux engine processes no microphone, so the tab is not there to
 * switch.
 */
export const shownFeatures = (): readonly TFeature[] =>
  runsOnLinux() ? FEATURES.filter((feature) => feature !== 'mic') : FEATURES;

export const useFeaturesOff = (): TFeaturesOff =>
  useSyncExternalStore(subscribe, readFeaturesOffNow, readFeaturesOffNow);

export const useFeatureOn = (feature: TFeature): boolean =>
  !useFeaturesOff().includes(feature);

/**
 * Whether a title bar place is on: a part that can be switched off, by its
 * switch; any other (the equaliser, the Store) always.
 */
export const usePlaceOn = (place: string): boolean => {
  const off = useFeaturesOff();
  return !isFeature(place) || !off.includes(place);
};

/**
 * Switches parts on or off. The window follows at once; main writes it down
 * and stops or starts what each one runs, and its answer is what stays.
 */
let sent = 0;
export const setFeaturesOff = (next: TFeaturesOff): void => {
  publish(next);
  sent += 1;
  const asked = sent;
  bridge()
    ?.setFeaturesOff?.(next)
    // Only the latest press's answer: two switches flicked in a row would
    // otherwise see the first answer undo the second for a frame.
    .then((kept) =>
      asked === sent ? publish(readFeaturesOff(kept)) : undefined,
    )
    .catch((error: unknown) => {
      // The window shows the switch moved; main, which did not hear it,
      // still runs the part until the next change reaches it.
      reportError('Saving which parts are switched off', error);
    });
};

/** Main's choice, asked once as the window loads. */
const adoptMain = () => {
  bridge()
    ?.featuresOff?.()
    .then((kept) => (sent === 0 ? publish(readFeaturesOff(kept)) : undefined))
    .catch(() => {
      // A main that is restarting answers the next change instead.
    });
};
adoptMain();
