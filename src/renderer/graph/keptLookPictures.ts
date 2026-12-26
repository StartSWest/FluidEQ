/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PRODUCT_VERSION } from '../../common/branding';

/**
 * The pictures FluidEQ draws of looks itself, kept between sessions (Ivan,
 * 2026-12-25, over the sixty illustrated styles of the picker coming in one by
 * one: "all things there need to be cached and load faster"). Each was drawn
 * again by the scene engine in every session, a program to compile and a run
 * to play for each.
 *
 * One for each look, small, by the version it was drawn of and the FluidEQ
 * that drew it: a new version of either is drawn once more, in its place.
 * In the window's own database, whose pictures stay on the disk and not in
 * memory until they are shown.
 */

const DATABASE = 'look-pictures';
const SHELF = 'drawn';

interface IKeptPicture {
  key: string;
  app: string;
  picture: Blob;
}

const isKept = (value: unknown): value is IKeptPicture => {
  const kept = value as Partial<IKeptPicture> | null | undefined;
  return (
    typeof kept?.key === 'string' &&
    typeof kept.app === 'string' &&
    kept.picture instanceof Blob
  );
};

const answerOf = <TAnswer>(request: IDBRequest<TAnswer>): Promise<TAnswer> =>
  new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result));
    request.addEventListener('error', () => reject(request.error));
  });

let opened: Promise<IDBDatabase> | undefined;

const open = (): Promise<IDBDatabase> => {
  if (!opened) {
    const request = indexedDB.open(DATABASE, 1);
    request.addEventListener('upgradeneeded', () =>
      request.result.createObjectStore(SHELF),
    );
    opened = answerOf(request);
  }
  return opened;
};

const hasDatabase = () => typeof indexedDB !== 'undefined';

/** All of this FluidEQ's, by what each is a picture of. */
export const readKeptPictures = async (): Promise<Map<string, Blob>> => {
  if (!hasDatabase()) {
    return new Map();
  }
  const shelf = (await open()).transaction(SHELF).objectStore(SHELF);
  const all: unknown[] = await answerOf(shelf.getAll());
  return new Map(
    all
      .filter(isKept)
      .filter(({ app }) => app === PRODUCT_VERSION)
      .map(({ key, picture }) => [key, picture]),
  );
};

/** Keeps a look's picture, in the place of the one it had. */
export const keepPicture = async (
  lookId: string,
  key: string,
  picture: Blob,
): Promise<void> => {
  if (!hasDatabase()) {
    return;
  }
  const shelf = (await open())
    .transaction(SHELF, 'readwrite')
    .objectStore(SHELF);
  const kept: IKeptPicture = { key, app: PRODUCT_VERSION, picture };
  await answerOf(shelf.put(kept, lookId));
};
