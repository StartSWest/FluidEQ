/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * Whether one player at a time means the whole machine.
 *
 * Inside the app it is not a question: three players sharing one pair of
 * speakers is a fault, and `playbackOwner` has always allowed exactly one.
 * Outside it depends on the setup, which is why this is a switch and not a
 * rule. A single output — the ordinary case — makes a browser tab over a
 * library song two things at once through one curve, and stopping one of them
 * is what anybody would want. Two outputs makes it somebody deliberately
 * playing different things in different rooms, and stopping either is the app
 * breaking a setup it does not understand.
 *
 * IT LIVES WITH THE OUTPUTS, in "Plays in two places", because that is the
 * card where the second output is chosen and therefore the screen where this
 * question arises at all.
 *
 * Windows does publish enough to answer it without asking: `IMMDeviceEnumerator`
 * to `IAudioSessionManager2` gives the sessions on each endpoint and the
 * process behind each one. It is not reachable from here — no WinRT
 * projection, so it is COM interop in C#, and the process it reports still has
 * to be matched to a media session that publishes only an app id. A switch
 * answers the same question exactly, and the day the detection is worth
 * writing, this is where its answer would go.
 *
 * Off until it is switched on (Ivan, 2026-12-24: "make one player at time off
 * by default"): it pauses programs that are not FluidEQ's, and somebody who
 * did not ask for that finds a video stopped and no reason why.
 */

import { useSyncExternalStore } from 'react';
import { SINGLE_PLAYER_CHANNEL } from 'common/singlePlayer';

const STORAGE_KEY = 'fluideq.singlePlayer';

const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const read = (): boolean => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

/**
 * Said to main each time it changes and once as the window loads: the half
 * of the rule between two programs that are both somebody else's is kept
 * there, where it holds while this page is let go
 * (`main/systemMediaRule.ts`).
 */
const tellMain = (isOn: boolean) =>
  window.electron?.ipcRenderer?.sendMessage?.(SINGLE_PLAYER_CHANNEL, [isOn]);

let enabled = read();
tellMain(enabled);

/**
 * Told of every change of the switch, and of the linked computer it came
 * from when it came from one.
 *
 * Share Audio links reach across machines with the rule, so the switch does
 * too: turned off on one linked computer it is off on the other (Ivan,
 * 2026-10-02). What travels is the change, never the state — two computers
 * that disagree when they link would otherwise each set the other's and
 * swap for ever — and a change from a link is passed on to every other link
 * and never back to the one it came from (`useRemoteNowPlayingBroadcast`).
 */
type TSinglePlayerChange = (next: boolean, fromLink?: string) => void;
const changeListeners = new Set<TSinglePlayerChange>();

export const onSinglePlayerChange = (
  listener: TSinglePlayerChange,
): (() => void) => {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
};

/** Whether starting a player should silence whatever else is playing. */
export const isSinglePlayerEnabled = (): boolean => enabled;

const change = (next: boolean, fromLink?: string) => {
  // Unchanged is nothing, and is also what ends a change going round a
  // ring of links.
  if (next === enabled) {
    return;
  }
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? 'true' : 'false');
  } catch {
    // Storage can be unavailable. The setting then lasts as long as the
    // window, which is better than refusing to change it at all.
  }
  tellMain(next);
  emit();
  changeListeners.forEach((listener) => listener(next, fromLink));
};

/** The switch, set here. */
export const setSinglePlayer = (next: boolean): void => change(next);

/** The switch, set on the linked computer `peerId`. */
export const setSinglePlayerFromLink = (next: boolean, peerId: string): void =>
  change(next, peerId);

export const useSinglePlayer = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => enabled,
    () => false,
  );
