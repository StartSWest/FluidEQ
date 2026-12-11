/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IDspSettings, IEqSettings } from '../../common/dsp/chain';
import {
  portableDspChainSettings,
  portableDspCurve,
} from '../../common/dsp/dspChainPresetFile';
import {
  rackStages,
  readRecordPresetList,
  recordPresetId,
  type IRecordOf,
  type IRecordPreset,
} from '../../common/recordPresets';
import { cleanUserPresetName } from '../../common/userPresetsFile';

/**
 * The window's copy of the records' own presets (`common/recordPresets.ts`):
 * read from main once, found by id wherever a preset is found by id
 * (`findUserDspPreset` asks here after the member's own list), and never in
 * a list of presets to pick from, except a record's own list, which shows
 * that record's first (`LibrarySoundMenu`).
 */

const kept = new Map<string, IRecordPreset>();
const listeners = new Set<() => void>();
let version = 0;
let loading: Promise<void> | undefined;

const told = () => {
  version += 1;
  listeners.forEach((listener) => listener());
};

const bridge = () => window.electron?.ipcRenderer;

export const ensureRecordPresetsLoaded = (): Promise<void> => {
  loading =
    loading ??
    (bridge()?.loadRecordPresets?.() ?? Promise.resolve([]))
      .then((list) => {
        const read = readRecordPresetList(list);
        read.forEach((preset) => kept.set(preset.id, preset));
        // Only when there is news: an empty store told nobody anything.
        if (read.length > 0) {
          told();
        }
        return undefined;
      })
      .catch(() => {
        // Asked again by the next thing that needs them.
        loading = undefined;
      });
  return loading;
};

export const findRecordPreset = (id: string): IRecordPreset | undefined =>
  kept.get(id);

/** The record's own preset, if it has one. */
export const recordPresetOf = (
  kind: IRecordOf['kind'],
  key: string,
): IRecordPreset | undefined => kept.get(recordPresetId(kind, key));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  ensureRecordPresetsLoaded().catch(() => undefined);
  return () => {
    listeners.delete(listener);
  };
};

/** Changes whenever a record's preset is kept, replaced or forgotten. */
export const useRecordPresetsVersion = (): number =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );

/**
 * A rack and its curve kept as `record`'s own, in place of the one it had.
 * `beside` says whether the copy beside the music was written too.
 */
export const putRecordPreset = async (
  record: IRecordOf,
  settings: IDspSettings,
  curve: IEqSettings | undefined,
): Promise<{ preset: IRecordPreset; beside: boolean }> => {
  const tone = portableDspCurve(curve);
  const portable = portableDspChainSettings(settings);
  const preset: IRecordPreset = {
    id: recordPresetId(record.kind, record.key),
    name: cleanUserPresetName(record.name),
    settings: portable,
    ...(tone ? { curve: tone } : {}),
    record,
    stages: rackStages(portable),
  };
  const put = await bridge()?.putRecordPreset?.(preset);
  if (!put) {
    throw new Error("The record's preset could not be kept");
  }
  kept.set(put.preset.id, put.preset);
  told();
  return put;
};

/**
 * The presets that came with a song's files and are new to this FluidEQ,
 * now among the records' own (`main/recordPresets.ts`): a Library song's,
 * by its track id, or a Karaoke song's, by its key.
 */
export const takeRecordPresetsBeside = async (
  song: string | { karaoke: string },
): Promise<IRecordPreset[]> => {
  const taken = readRecordPresetList(
    (await bridge()?.takeRecordPresetsBeside?.(song)) ?? [],
  );
  if (taken.length > 0) {
    taken.forEach((preset) => kept.set(preset.id, preset));
    told();
  }
  return taken;
};

export const removeRecordPreset = async (id: string): Promise<void> => {
  await bridge()?.removeRecordPreset?.(id);
  if (kept.delete(id)) {
    told();
  }
};

/** For tests: nothing kept, nothing loaded. */
export const resetRecordPresets = (): void => {
  kept.clear();
  loading = undefined;
  told();
};
