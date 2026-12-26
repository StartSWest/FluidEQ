/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import path from 'path';

/**
 * Where the stand-in for main is built and the throwaway profiles live.
 *
 * `WINDOW_COST_DIR` moves it, for a worktree that uses the main checkout's
 * packages: a `node_modules` of its own there, with nothing but this in it,
 * is taken for an install by whatever looks for one.
 */
const BUILT = path.resolve(
  process.env.WINDOW_COST_DIR ??
    path.join(__dirname, '../../node_modules/.cache/fluideq-window-cost'),
);

export default BUILT;
