/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** One after another, each once the one before it is done. */
const inTurn = <T>(
  items: readonly T[],
  run: (item: T) => Promise<unknown>,
): Promise<unknown> =>
  items.reduce<Promise<unknown>>(
    (before, item) => before.then(() => run(item)),
    Promise.resolve(),
  );

export default inTurn;
