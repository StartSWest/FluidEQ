/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' microphone: the one apps are handed and the one call apps are
 * handed (Windows keeps the two apart). The Mic tab's microphone IS Windows'
 * microphone, as the output picker's output is Windows' output.
 *
 * Why (Ivan, 2026-12-15, "the mic fx are not getting recorded in whatsapp"):
 * the tab showed the laptop's mic with a reverb, and the preview played it;
 * Windows' Voice Recorder recorded the Kraken USB, whose own rack is nearly
 * flat, and WhatsApp the calls mic, "2- Kraken V4 Pro - Chat", which had no
 * engine at all. The header said "Live in every app" over all of it. Picking
 * a mic now makes it Windows' mic for every role, the tab follows Windows
 * when it changes there, and the line under the name says which apps hear it.
 */

export interface IWindowsMic {
  /** The endpoint apps are given (console role), as an upper-case {guid}. */
  apps?: string;
  /** The endpoint call apps are given (communications role). */
  calls?: string;
}

const GUID = /^\{[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\}$/i;

const guidOf = (value: unknown): string | undefined =>
  typeof value === 'string' && GUID.test(value)
    ? value.toUpperCase()
    : undefined;

/** The script's answer, or anything sent over the bridge, made safe. */
export const clampWindowsMic = (value: unknown): IWindowsMic => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  const record = value as Record<string, unknown>;
  return { apps: guidOf(record.apps), calls: guidOf(record.calls) };
};

/**
 * Where the mic on the tab stands in Windows. `unknown` while Windows has not
 * answered, or has no microphone in that place: nothing is claimed then.
 */
export type TWindowsMicPlace = 'both' | 'apps' | 'calls' | 'none' | 'unknown';

export const windowsMicPlace = (
  guid: string | undefined,
  windows: IWindowsMic | null | undefined,
): TWindowsMicPlace => {
  if (!guid || !windows || (!windows.apps && !windows.calls)) {
    return 'unknown';
  }
  const id = guid.toUpperCase();
  const forApps = windows.apps === id;
  const forCalls = windows.calls === id;
  if (forApps && forCalls) {
    return 'both';
  }
  if (forApps) {
    return 'apps';
  }
  return forCalls ? 'calls' : 'none';
};

/**
 * The mic the tab moves to when Windows' answer comes in, or undefined to
 * stay. Only when Windows' apps mic CHANGED since the last answer (the first
 * answer counts as a change): a pick Windows refused leaves the tab on the
 * pick, saying so, instead of springing back to a mic nobody chose. Only to
 * a mic the helper lists, so the tab never names one it cannot shape.
 */
export const windowsMicToFollow = (
  before: IWindowsMic | null | undefined,
  now: IWindowsMic | null | undefined,
  shown: string | undefined,
  listed: readonly string[],
): string | undefined => {
  const next = now?.apps;
  if (!next || next === before?.apps) {
    return undefined;
  }
  if (shown?.toUpperCase() === next) {
    return undefined;
  }
  return listed.some((guid) => guid.toUpperCase() === next) ? next : undefined;
};
