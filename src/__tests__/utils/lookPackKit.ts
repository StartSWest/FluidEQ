/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { readLookPack, type ILookPack } from 'common/lookPack';

/** A picture a pack may carry: a PNG's signature and padding, never drawn. */
export const TILE = `data:image/png;base64,${'iVBORw0KGgo'.padEnd(64, 'A')}`;

/** One side of a rack skin: its colours and a grain picture. */
export const plate = (base: string) => ({
  base,
  panel: '#202020',
  inkMuted: '#d0d0d0',
  inkFaint: '#e0e0e0',
  edge: { mix: '#e0e0e0', share: 0.3, over: 'transparent' },
  skin: [{ picture: 'grain', width: 64, height: 64 }],
});

/** A whole rack skin's file as the server signs it; `change` reshapes it first. */
export const rackFile = (
  change: (file: Record<string, unknown>) => void = () => {},
) => {
  const file: Record<string, unknown> = {
    format: 'fluideq-look-pack',
    schema: 1,
    id: 'test-skin',
    kind: 'rack',
    version: 1,
    names: { en: 'Test skin', es: 'Piel de prueba' },
    pictures: { grain: TILE, screw: TILE },
    rack: {
      dark: plate('#101010'),
      light: plate('#f0f0f0'),
      frame: {
        radius: 6,
        side: 14,
        fittings: [
          {
            picture: 'screw',
            x: 'left',
            dx: 3,
            y: 'top',
            dy: 3,
            width: 8,
            height: 8,
          },
        ],
      },
    },
  };
  change(file);
  return JSON.stringify(file);
};

/** A window theme's file: the kit's rack, and `theme` over a shade of 30. */
export const themeFile = (theme: Record<string, unknown>) =>
  rackFile((file) => {
    file.kind = 'theme';
    file.theme = { shade: 30, ...theme };
  });

/** The pack the app reads from `text`; a refusal fails the test with its reason. */
export const packOf = (text: string): ILookPack => {
  const read = readLookPack(text);
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack;
};
