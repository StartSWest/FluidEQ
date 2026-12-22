/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Songs a root keeps, or hands on, by where they are on the disk. Both run
 * inside the store's own transaction (`libraryStore.ts`), ahead of the delete
 * that would otherwise take them.
 */

import path from 'path';
import type { DatabaseSync } from 'node:sqlite';

/** Whether a path is one of `places`, or anywhere under one. */
const isUnderAny = (
  places: readonly string[],
): ((candidate: string) => boolean) => {
  // Windows names one folder in any case, and a drive's own path ends in the
  // separator the others do not (`D:\`).
  const known = new Set(
    places.map((place) => path.resolve(place).toLowerCase()),
  );
  return (candidate) => {
    let place = path.resolve(candidate).toLowerCase();
    for (;;) {
      if (known.has(place)) {
        return true;
      }
      const parent = path.dirname(place);
      if (parent === place) {
        return false;
      }
      place = parent;
    }
  };
};

const pathsOf = (
  database: DatabaseSync,
  sql: string,
  ...values: (string | number)[]
): { id: string; path: string }[] =>
  database
    .prepare(sql)
    .all(...values)
    .map((row) => ({ id: String(row.id), path: String(row.path) }));

/**
 * Hands the root's songs that another root covers too over to that root.
 *
 * A song belongs to the root that found it first, so "Music" added after
 * "Music\Rock" never took Rock's songs over, and taking the redundant Rock
 * out deleted songs a folder still in the list was showing.
 */
export const passToCoveringRoots = (
  database: DatabaseSync,
  rootId: string,
): void => {
  const others = pathsOf(
    database,
    'SELECT id, path FROM roots WHERE id <> ? ORDER BY position',
    rootId,
  ).map((root) => ({ id: root.id, covers: isUnderAny([root.path]) }));
  if (others.length === 0) {
    return;
  }
  const pass = database.prepare('UPDATE tracks SET root_id = ? WHERE id = ?');
  const heirs = new Set<string>();
  pathsOf(
    database,
    'SELECT id, path FROM tracks WHERE root_id = ?',
    rootId,
  ).forEach((track) => {
    const heir = others.find((other) => other.covers(track.path));
    if (heir) {
      pass.run(heir.id, track.id);
      heirs.add(heir.id);
    }
  });
  const recount = database.prepare(
    `UPDATE roots SET track_count =
       (SELECT COUNT(*) FROM tracks WHERE root_id = ?) WHERE id = ?`,
  );
  heirs.forEach((id) => recount.run(id, id));
};

/** Confirms the root's songs in the places a scan could not read. */
export const confirmUnread = (
  database: DatabaseSync,
  rootId: string,
  scanMark: number,
  unread: readonly string[],
): void => {
  if (unread.length === 0) {
    return;
  }
  const isUnread = isUnderAny(unread);
  const confirm = database.prepare(
    'UPDATE tracks SET scan_mark = ? WHERE id = ?',
  );
  pathsOf(
    database,
    'SELECT id, path FROM tracks WHERE root_id = ? AND scan_mark <> ?',
    rootId,
    scanMark,
  ).forEach((track) => {
    if (isUnread(track.path)) {
      confirm.run(scanMark, track.id);
    }
  });
};
