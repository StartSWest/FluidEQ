/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import {
  CUSTOM_LOOK_PREFIX,
  createDraftLook,
  isOriginalLook,
  lookToKeep,
  parseCustomLooks,
  recolourDraftLook,
  resolveBuiltInLook,
  resolveCustomLook,
  serializeCustomLooks,
  type ICustomLook,
  type IResolvedLook,
} from 'common/customLooks';
import type { GraphStyle, IGraphLook } from 'common/graphStyles';

/**
 * The styles FluidEQ ships, as the listener has changed them (Ivan,
 * 2026-12-11: "instead of new look let's have edit look and then save will
 * override it instead of creating a copy, but let's have a button to restore
 * it to the very original").
 *
 * One edit to a form, kept as a look of it, and laid over the form wherever
 * it is drawn: on the graph, in the walk and in the picker's pictures. The
 * form itself is untouched, so Restore original only has to forget the edit.
 * The palette is not part of it: each form's own is the graph's toggle's
 * (`graphStyle.ts`), and an edit saved in one palette carries its colours
 * into another as the editor does (`recolourDraftLook`).
 */
export type TStyleEdits = Readonly<Partial<Record<GraphStyle, ICustomLook>>>;

const STORAGE_KEY = 'fluideq-style-edits';

const editId = (style: GraphStyle): string =>
  `${CUSTOM_LOOK_PREFIX}edit-${style}`;

const readEdits = (): TStyleEdits => {
  try {
    return Object.fromEntries(
      parseCustomLooks(window.localStorage.getItem(STORAGE_KEY)).map((look) => [
        look.style,
        look,
      ]),
    );
  } catch {
    // Storage can be unavailable; the styles are then as they ship.
    return {};
  }
};

let edits: TStyleEdits = readEdits();
const listeners = new Set<() => void>();

const publish = (next: TStyleEdits) => {
  edits = next;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      serializeCustomLooks(Object.values(next)),
    );
  } catch {
    // Out of quota or no storage: the change holds for this session.
  }
  listeners.forEach((listener) => listener());
};

export const getStyleEdits = (): TStyleEdits => edits;

/** Back to the form as FluidEQ ships it. */
export const clearStyleEdit = (style: GraphStyle): void => {
  if (edits[style]) {
    const { [style]: _gone, ...rest } = edits;
    publish(rest);
  }
};

/** The form as `look` has it; one no different from the form's own is none. */
export const saveStyleEdit = (look: ICustomLook): void => {
  const { style } = look;
  if (isOriginalLook(look)) {
    clearStyleEdit(style);
    return;
  }
  publish({
    ...edits,
    [style]: lookToKeep({ ...look, id: editId(style), name: '' }),
  });
};

/** A shipped look as the editor opens on it: the listener's, or its own. */
export const standardLookDraft = (look: IGraphLook): ICustomLook => {
  const draft = createDraftLook(look.style, look.palette);
  const edit = edits[look.style];
  return edit
    ? { ...recolourDraftLook(edit, look.palette), id: draft.id, name: '' }
    : draft;
};

/** A shipped look as it is drawn: with the listener's changes, if any. */
export const resolveStandardLook = (
  look: IGraphLook,
  from: TStyleEdits = edits,
): IResolvedLook => {
  const edit = from[look.style];
  return edit
    ? {
        ...resolveCustomLook(recolourDraftLook(edit, look.palette)),
        id: look.id,
        label: look.label,
        isCustom: false,
        isEdited: true,
      }
    : resolveBuiltInLook(look);
};

export const subscribeStyleEdits = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const NONE: TStyleEdits = {};

export const useStyleEdits = (): TStyleEdits =>
  useSyncExternalStore(subscribeStyleEdits, getStyleEdits, () => NONE);
