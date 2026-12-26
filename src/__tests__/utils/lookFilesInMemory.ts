/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILookFiles } from '../../main/plus/lookFiles';

/** The looks' files (`main/plus/lookFiles.ts`) with no disk under them. */
const lookFilesInMemory = (
  kept = new Map<string, { version: number; text: string }>(),
): ILookFiles & { kept: typeof kept } => ({
  kept,
  read: async (id, version) => {
    const file = kept.get(id);
    return file?.version === version ? file.text : undefined;
  },
  write: async (id, version, text) => {
    kept.set(id, { version, text });
    return true;
  },
  keepOnly: async (ids) => {
    [...kept.keys()]
      .filter((id) => !ids.has(id))
      .forEach((id) => kept.delete(id));
  },
});

export default lookFilesInMemory;
