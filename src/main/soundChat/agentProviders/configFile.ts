/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import writeFileAtomically from '../../atomicWrite';

/**
 * An AI assistant's own settings file, changed by FluidEQ for its server
 * and nothing else: read whole, changed by `edit`, and written back only
 * when the change did something - beside a copy of the file as the member
 * had it before FluidEQ first touched it, and in one rename, so the
 * assistant never reads half a file.
 */

/** The member's file as it was before FluidEQ's first change to it. */
export const BACKUP_SUFFIX = '.fluideq-backup';

/** The file as it was before FluidEQ last updated its own older entry. */
export const UPDATE_BACKUP_SUFFIX = '.fluideq-update-backup';

export type TConfigEdit<TWhy extends string> =
  { ok: true; text: string; changed: boolean } | { ok: false; reason: TWhy };

export type TConfigWritten<TWhy extends string> =
  | { ok: true; changed: boolean }
  | { ok: false; reason: TWhy | 'unreadable' | 'busy' };

const codeOf = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : '';

/** Another program holding the file: worth pressing Retry for. */
const isBusy = (error: unknown) =>
  ['EBUSY', 'EPERM', 'EACCES'].includes(codeOf(error));

export const editConfigFile = <TWhy extends string>(
  file: string,
  edit: (text: string) => TConfigEdit<TWhy>,
  /**
   * The server's name: a file that already holds it is not kept as the
   * member's own, since FluidEQ may have made it - a copy taken then would
   * be FluidEQ's own entry with a key that no longer opens anything.
   */
  name: string,
  /**
   * `whenUpdating`: the edit may find FluidEQ's entry of an older setup and
   * rewrite it; asked once the edit has run, so a copy of the file as it
   * stood goes beside it first (`UPDATE_BACKUP_SUFFIX`).
   */
  whenUpdating: () => boolean = () => false,
): TConfigWritten<TWhy> => {
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (codeOf(error) !== 'ENOENT') {
      return { ok: false, reason: isBusy(error) ? 'busy' : 'unreadable' };
    }
  }
  const edited = edit(text);
  if (!edited.ok) {
    return edited;
  }
  if (!edited.changed) {
    return { ok: true, changed: false };
  }
  try {
    const backup = `${file}${BACKUP_SUFFIX}`;
    if (text.trim() !== '' && !text.includes(name) && !fs.existsSync(backup)) {
      fs.writeFileSync(backup, text, { encoding: 'utf8', flag: 'wx' });
    }
    if (whenUpdating()) {
      writeFileAtomically(`${file}${UPDATE_BACKUP_SUFFIX}`, text);
    }
    writeFileAtomically(file, edited.text);
    return { ok: true, changed: true };
  } catch (error) {
    return { ok: false, reason: isBusy(error) ? 'busy' : 'unreadable' };
  }
};
