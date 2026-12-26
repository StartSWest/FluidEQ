/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';

const MARK = 'is-it-watched-yet';

/**
 * Resolves once the system reports what changes in `folder`, for a test that
 * has just had it watched and is about to write in it.
 *
 * On a Mac `fs.watch` returns before there is a watch: Node hands it to another
 * thread, which has the system report from that moment on (libuv's
 * `fsevents.c`). A file written in between is never reported, and the test
 * that waits for it waits for ever (GitHub's Mac, 2026-12-26).
 *
 * So a file is written, and again each time it is on the disk, until a watch
 * of the test's own hears of it. That watch is the later one, and a Mac's
 * process has one for all its folders, begun anew with each: once this one
 * hears, so does the one under test.
 *
 * Resolves with what closes it, for the end of the test: closing begins the
 * others anew too.
 */
const folderIsWatched = (folder: string): Promise<() => void> =>
  new Promise((resolve, reject) => {
    let isHeard = false;
    const own = fs.watch(folder, { persistent: false }, (_type, name) => {
      if (name === MARK) {
        isHeard = true;
      }
    });
    const mark = () =>
      fs.writeFile(path.join(folder, MARK), '', (error) => {
        if (error) {
          own.close();
          reject(error);
        } else if (isHeard) {
          resolve(() => own.close());
        } else {
          mark();
        }
      });
    mark();
  });

export default folderIsWatched;
