/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readColourValue } from 'common/sceneColourControl';
import {
  readPaletteValue,
  samePalette,
  type IScenePaletteValue,
} from 'common/scenePalette';
import { readStored, removeStored, writeStored } from './graphStorage';

/**
 * The colours the listener drew a scene in: its palettes and its single
 * colours (contract 9), each by its id, over the ones its author gave it.
 *
 * Ivan, 2026-12-10: "we need to be able to configure the colours of the wave
 * from this menu and from the view menu, because currently the only way is on
 * Studio". The same strip the Studio has, for whoever is watching, and kept
 * the way the scene's sliders are (`sceneParamStore.ts`): on this computer,
 * by look id, and only what was moved, so a new version of a scene brings its
 * author's colours with it.
 */
export interface ISceneColourChoice {
  readonly palettes?: Readonly<Record<string, IScenePaletteValue>>;
  readonly colours?: Readonly<Record<string, string>>;
}

const STORAGE_KEY = 'fluideq.sceneColours';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasKeys = (value: object | undefined) =>
  value !== undefined && Object.keys(value).length > 0;

/** The two groups as one entry, or undefined where both are empty. */
const entryOf = (
  palettes: Readonly<Record<string, IScenePaletteValue>> | undefined,
  colours: Readonly<Record<string, string>> | undefined,
): ISceneColourChoice | undefined =>
  hasKeys(palettes) || hasKeys(colours)
    ? {
        ...(hasKeys(palettes) ? { palettes } : {}),
        ...(hasKeys(colours) ? { colours } : {}),
      }
    : undefined;

/** A stored entry, or undefined when nothing of it is usable. */
const readEntry = (raw: unknown): ISceneColourChoice | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const palettes: Record<string, IScenePaletteValue> = {};
  if (isRecord(raw.palettes)) {
    Object.entries(raw.palettes).forEach(([id, value]) => {
      const palette = isRecord(value)
        ? readPaletteValue(value.stops, value.positions)
        : null;
      if (palette) {
        palettes[id] = palette;
      }
    });
  }
  const colours: Record<string, string> = {};
  if (isRecord(raw.colours)) {
    Object.entries(raw.colours).forEach(([id, value]) => {
      const colour = readColourValue(value);
      if (colour) {
        colours[id] = colour;
      }
    });
  }
  return entryOf(palettes, colours);
};

const readChoices = (): Map<string, ISceneColourChoice> => {
  const choices = new Map<string, ISceneColourChoice>();
  const stored = readStored(STORAGE_KEY);
  if (stored === null) {
    return choices;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    // A damaged entry draws every scene in its own colours, which is what it
    // would be drawn in anyway.
    return choices;
  }
  if (isRecord(parsed)) {
    Object.entries(parsed).forEach(([lookId, raw]) => {
      const entry = readEntry(raw);
      if (entry) {
        choices.set(lookId, entry);
      }
    });
  }
  return choices;
};

let choices: Map<string, ISceneColourChoice> | undefined;
const listeners = new Set<() => void>();

const allChoices = () => {
  choices ??= readChoices();
  return choices;
};

const save = (lookId: string, entry: ISceneColourChoice | undefined) => {
  const all = allChoices();
  if (entry) {
    all.set(lookId, entry);
  } else {
    all.delete(lookId);
  }
  if (all.size === 0) {
    removeStored(STORAGE_KEY);
  } else {
    writeStored(STORAGE_KEY, JSON.stringify(Object.fromEntries(all)));
  }
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The colours the listener gave `lookId`, one stable object per change. */
export const useSceneColourChoice = (lookId: string) =>
  useSyncExternalStore(
    subscribe,
    () => allChoices().get(lookId),
    () => undefined,
  );

const without = <T>(
  group: Readonly<Record<string, T>> | undefined,
  id: string,
): Record<string, T> => {
  const next = { ...group };
  delete next[id];
  return next;
};

/**
 * Gives `lookId`'s palette `id` these colours. The scene's own are passed, so
 * one brought back to them forgets the choice instead of keeping a copy of
 * today's.
 */
export const setScenePalette = (
  lookId: string,
  id: string,
  value: IScenePaletteValue,
  own: IScenePaletteValue,
) => {
  const before = allChoices().get(lookId);
  const isOwn = samePalette(value, own);
  const held = before?.palettes?.[id];
  if (isOwn ? held === undefined : held && samePalette(held, value)) {
    return;
  }
  const rest = without(before?.palettes, id);
  save(
    lookId,
    entryOf(isOwn ? rest : { ...rest, [id]: value }, before?.colours),
  );
};

/** `setScenePalette` for a single colour. */
export const setSceneColour = (
  lookId: string,
  id: string,
  value: string,
  own: string,
) => {
  const before = allChoices().get(lookId);
  const next = value === own ? undefined : value;
  if (before?.colours?.[id] === next) {
    return;
  }
  const rest = without(before?.colours, id);
  save(
    lookId,
    entryOf(
      before?.palettes,
      next === undefined ? rest : { ...rest, [id]: next },
    ),
  );
};
