/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import {
  CUSTOM_LOOK_PREFIX,
  lookToKeep,
  parseCustomLooks,
  serializeCustomLooks,
  type ICustomLook,
} from 'common/customLooks';

/**
 * The Store's graph styles as the listener has changed them (Ivan,
 * 2026-12-14: "why I cannot edit graph styles that comes with themes?").
 *
 * One edit per pack, laid over the pack's look wherever it is drawn, as a
 * shipped style's edit is laid over its form (`styleEdits.ts`). The pack
 * itself is untouched, so Restore original only has to forget the edit.
 *
 * Kept on this computer and nowhere else, and never a look of the member's
 * own: those are files they may export and share, and a pack is the
 * Store's. So the editor offers no Save as copy and no Export for one.
 *
 * The pack's own picture is not copied in: a texture the edit did not change
 * is taken from the pack each time it is drawn (`storeGraphLooks.ts`), so a
 * few kilobytes of settings do not carry a megabyte of picture into storage.
 */
type TStoreLookEdits = Readonly<Record<string, ICustomLook>>;

const STORAGE_KEY = 'fluideq.storeLookEdits';

/** Stored under a member-look id, which the reader insists on. */
const STORED_PREFIX = `${CUSTOM_LOOK_PREFIX}store-edit:`;

const readEdits = (): TStoreLookEdits => {
  try {
    return Object.fromEntries(
      parseCustomLooks(window.localStorage.getItem(STORAGE_KEY)).map((look) => [
        look.id.slice(STORED_PREFIX.length),
        look,
      ]),
    );
  } catch {
    // Storage can be unavailable; the packs are then drawn as they came.
    return {};
  }
};

let edits: TStoreLookEdits = readEdits();
const listeners = new Set<() => void>();

const publish = (next: TStoreLookEdits) => {
  edits = next;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      serializeCustomLooks(
        Object.entries(next).map(([id, look]) => ({
          ...look,
          id: `${STORED_PREFIX}${id}`,
        })),
      ),
    );
  } catch {
    // Out of quota or no storage: the change holds for this session.
  }
  listeners.forEach((listener) => listener());
};

/** The settings that make a look what it is, for telling an edit from none. */
const essence = (look: ICustomLook) =>
  JSON.stringify([
    look.style,
    look.palette,
    look.tuning,
    look.colours,
    look.stops ?? null,
  ]);

export const getStoreLookEdits = (): TStoreLookEdits => edits;

/** The pack's look as it came. */
export const clearStoreLookEdit = (lookId: string): void => {
  if (edits[lookId]) {
    const { [lookId]: _gone, ...rest } = edits;
    publish(rest);
  }
};

/**
 * The pack's look as `look` has it, over `original` (the pack's own); one no
 * different from the pack's own is none.
 */
export const saveStoreLookEdit = (
  lookId: string,
  look: ICustomLook,
  original: ICustomLook,
): void => {
  const kept = lookToKeep({ ...look, id: lookId, name: original.name });
  if (essence(kept) === essence(lookToKeep(original))) {
    clearStoreLookEdit(lookId);
    return;
  }
  const { textureImage } = kept.tuning;
  publish({
    ...edits,
    [lookId]: {
      ...kept,
      tuning:
        textureImage !== undefined &&
        textureImage === original.tuning.textureImage
          ? { ...kept.tuning, textureImage: undefined }
          : kept.tuning,
    },
  });
};

/** A pack's look as it is drawn: with the listener's changes, if any. */
export const withStoreLookEdit = (
  look: ICustomLook,
  from: TStoreLookEdits = edits,
): ICustomLook => {
  const edit = from[look.id];
  if (!edit) {
    return look;
  }
  return {
    ...edit,
    id: look.id,
    name: look.name,
    tuning: {
      ...edit.tuning,
      textureImage: edit.tuning.textureImage ?? look.tuning.textureImage,
    },
  };
};

export const subscribeStoreLookEdits = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const NONE: TStoreLookEdits = {};

export const useStoreLookEdits = (): TStoreLookEdits =>
  useSyncExternalStore(subscribeStoreLookEdits, getStoreLookEdits, () => NONE);
