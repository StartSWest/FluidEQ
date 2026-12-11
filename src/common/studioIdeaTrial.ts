/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  LEGACY_FALLBACK_STYLE,
  SCENE_PACK_SCHEMA,
  type IScenePack,
} from './scenePacks';
import { SCENE_CONTRACT_VERSION } from './sceneUniformContract';

/**
 * An idea's picture tried the way a scene is before the member sees it
 * (`main/studioChat/ideaTools.ts`): built and drawn in the scene engine's
 * still worker, which refuses what does not compile or would hold the GPU
 * too long, then played against the demo song through the flash check the
 * review uses (`renderer/graph/sceneFlashMeasure.ts`). The window does the
 * drawing - only a page has a GPU - and main reads its answer.
 */

/** An idea's picture as the scene it is: nothing but its shader. */
export const ideaPack = (source: string): IScenePack => ({
  schema: SCENE_PACK_SCHEMA,
  id: 'studio-idea',
  version: 1,
  contract: SCENE_CONTRACT_VERSION,
  names: { en: 'Idea' },
  fallbackStyle: LEGACY_FALLBACK_STYLE,
  swatch: ['#000000', '#ffffff'],
  source,
  params: [],
});

export interface IStudioIdeaTrialAsk {
  id: number;
  /** Each idea's picture, in the order they are shown. */
  sources: string[];
}

/** Why an idea's picture cannot be shown. */
export type TIdeaTrialFailure =
  | { ok: false; reason: 'compile'; log: string }
  | {
      ok: false;
      reason:
        'too-heavy' | 'flashes' | 'gpu-reset' | 'context-lost' | 'unavailable';
    };

export type TIdeaTrial =
  | {
      ok: true;
      /** A JPEG of it, as the member sees it at rest. */
      picture: Uint8Array;
      /** How long the GPU took to draw it, at the picture's size and half again. */
      drawMs: number;
    }
  | TIdeaTrialFailure;

export type TStudioIdeaTrialAnswer =
  { ok: true; trials: TIdeaTrial[] } | { ok: false; reason: 'failed' };

/** The longest compile log carried back: the first errors are the ones to fix. */
export const MAX_TRIAL_LOG = 2000;
/** A picture larger than this is no picture of an idea. */
export const MAX_TRIAL_PICTURE_BYTES = 2 * 1024 * 1024;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const FAILURES = new Set([
  'too-heavy',
  'flashes',
  'gpu-reset',
  'context-lost',
  'unavailable',
]);

const readTrial = (raw: unknown): TIdeaTrial | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  if (raw.ok === true) {
    return raw.picture instanceof Uint8Array &&
      raw.picture.byteLength > 0 &&
      raw.picture.byteLength <= MAX_TRIAL_PICTURE_BYTES &&
      typeof raw.drawMs === 'number' &&
      Number.isFinite(raw.drawMs)
      ? { ok: true, picture: raw.picture, drawMs: Math.max(0, raw.drawMs) }
      : undefined;
  }
  if (raw.reason === 'compile') {
    return {
      ok: false,
      reason: 'compile',
      log: typeof raw.log === 'string' ? raw.log.slice(0, MAX_TRIAL_LOG) : '',
    };
  }
  return typeof raw.reason === 'string' && FAILURES.has(raw.reason)
    ? ({ ok: false, reason: raw.reason } as TIdeaTrialFailure)
    : undefined;
};

/**
 * The window's answer, as nothing unless it is one for every picture asked
 * about, each a picture or a reason. Read in main, which trusts no page.
 */
export const readIdeaTrialAnswer = (
  raw: unknown,
  asked: number,
): TStudioIdeaTrialAnswer => {
  const failed = { ok: false, reason: 'failed' } as const;
  if (!isRecord(raw) || raw.ok !== true || !Array.isArray(raw.trials)) {
    return failed;
  }
  const trials = raw.trials.map(readTrial);
  return trials.length === asked &&
    trials.every((trial): trial is TIdeaTrial => trial !== undefined)
    ? { ok: true, trials }
    : failed;
};
