/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { shownText, type ICodeHistory } from './codeHistory';

/**
 * What is typed in a Code tab file and not saved, with its Undo, held apart
 * from the tab: the tab goes with every change to Tune or Pictures and with
 * every project opened after it, and what was typed went with it, unasked.
 * Kept until it is saved or discarded, for as long as FluidEQ is open.
 */
export interface IUnsavedCode {
  history: ICodeHistory;
  /** The file's text the typing started from. */
  base: string;
}

const held = new Map<string, IUnsavedCode>();

const keyOf = (projectId: string, file: string) =>
  JSON.stringify([projectId, file]);

export const unsavedCodeOf = (projectId: string, file: string) =>
  held.get(keyOf(projectId, file));

/** Holds a file's typing, or lets go of it once nothing in it is unsaved. */
export const holdCode = (
  projectId: string,
  file: string,
  code: IUnsavedCode,
) => {
  if (shownText(code.history) === code.base) {
    held.delete(keyOf(projectId, file));
  } else {
    held.set(keyOf(projectId, file), code);
  }
};

/** For tests, by `resetStudioStore`: nothing held, as on a first launch. */
export const forgetUnsavedCode = () => held.clear();
