/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readLookPack, type ILookPack } from '../../common/lookPack';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';

/**
 * THE DEFAULT THEME, KEPT UP TO DATE (Ivan, 2026-12-21: "la idea es que yo
 * pueda actualizar el default desde el admin", "ellos cargan el default pero
 * se actualiza desde la tienda si están conectados", "siempre descarga el
 * default y actualiza su base").
 *
 * FluidEQ opens wearing the theme it was built with (`bundledLooks.ts`).
 * Signed in, it is told which look is the default now and brings its file
 * (`lookStore.ts`); that file becomes this computer's base, in place of the
 * one the app came with, and stays with nobody signed in. An account it never
 * had wears the app's own.
 *
 * Kept encrypted as the account's looks are, and written only from a file
 * whose signature has been checked: a bought look's file copied here would
 * otherwise be everybody's.
 */

export interface IDefaultLookRecord {
  id: string;
  version: number;
  text: string;
}

export const isDefaultLookRecord = (
  value: unknown,
): value is IDefaultLookRecord =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'string' &&
  'version' in value &&
  typeof value.version === 'number' &&
  'text' in value &&
  typeof value.text === 'string';

export interface IDefaultLook {
  /** Whether this computer has that version already, brought or built in. */
  has(id: string, version: number): Promise<boolean>;
  keep(record: IDefaultLookRecord): void;
  /** The default's id, or nothing while it is the one the app came with. */
  id(): string | undefined;
  /** The looks that are everybody's: the base, and the app's own beside it. */
  looks(): Promise<ILookPack[]>;
}

export const createDefaultLook = (
  store: IEncryptedJsonStore<IDefaultLookRecord>,
  bundled: () => Promise<ILookPack[]>,
): IDefaultLook => {
  let record: IDefaultLookRecord | undefined;
  let loaded = false;

  const stored = () => {
    if (!loaded && store.available()) {
      record = store.read();
      loaded = true;
    }
    return record;
  };

  /** The base as this app draws it; one it cannot draw is none. */
  const base = (): ILookPack | undefined => {
    const kept = stored();
    if (!kept) {
      return undefined;
    }
    const read = readLookPack(kept.text);
    return read.ok && read.pack.id === kept.id && read.pack.kind === 'theme'
      ? read.pack
      : undefined;
  };

  return {
    has: async (id, version) => {
      const kept = stored();
      // What was brought last is the base, so another look that the app also
      // came with is not it: going back to that one is kept like any other.
      if (kept) {
        return kept.id === id && kept.version === version;
      }
      return (await bundled()).some(
        (pack) => pack.id === id && pack.version === version,
      );
    },
    keep: (next) => {
      record = next;
      loaded = true;
      if (store.available()) {
        store.write(next);
      }
    },
    id: () => base()?.id,
    looks: async () => {
      const mine = base();
      const own = await bundled();
      // An update of FluidEQ may come with a newer one of the same theme.
      const isOutdone = own.some(
        ({ id, version }) => id === mine?.id && version > mine.version,
      );
      return mine && !isOutdone
        ? [mine, ...own.filter(({ id }) => id !== mine.id)]
        : own;
    },
  };
};
