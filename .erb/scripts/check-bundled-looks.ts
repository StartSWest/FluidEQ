/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.

Stops a package from being built without the looks FluidEQ comes with.

`assets/looks/` is git-ignored, so a checkout has the default theme only if
somebody put its file there, and only while that file is the version main
pins (`src/main/plus/bundledLooks.ts`). With the file missing or of another
version the app refuses it, opens in the plain look and says nothing, and a
build says nothing either: Linux's 3.0 was packaged that way once, and its
3.1 was about to be, with 3.0's file still in the folder (2026-12-26).

Asked of the app's own reader, so what passes here is what the app will wear.
`docs/rules/build-and-package.md` says where the file comes from.
*/

import path from 'path';
import {
  BUNDLED_LOOKS,
  BUNDLED_LOOKS_FOLDER,
  readBundledLooks,
} from '../../src/main/plus/bundledLooks';

const folder = path.join(__dirname, '..', '..', BUNDLED_LOOKS_FOLDER);

const check = async (): Promise<void> => {
  const refused: string[] = [];
  const packs = await readBundledLooks([folder], {
    warn: (message) => refused.push(message),
  });
  if (packs.length === BUNDLED_LOOKS.length) {
    return;
  }
  const found = new Set(packs.map((pack) => pack.id));
  const absent = BUNDLED_LOOKS.filter((pin) => !found.has(pin.id));
  console.error(
    [
      `bundled looks: ${absent.length} of ${BUNDLED_LOOKS.length} not ready in ${folder}:`,
      ...absent.map((pin) => `  ${pin.file} (SHA-256 ${pin.sha256})`),
      ...refused.map((message) => `  ${message}`),
      'A package built now would open in the plain look. Nothing was built.',
    ].join('\n'),
  );
  process.exitCode = 1;
};

check().catch((error: unknown) => {
  console.error('bundled looks: the check itself failed', error);
  process.exitCode = 1;
});
