/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';

/**
 * What the window's launch script may not bring with it.
 *
 * Help and What's New draw the app's own parts - the rack, the Studio,
 * Karaoke, the Library - so one ordinary import of either, from anything the
 * window loads at launch, brings all of those back: they were 819 of the
 * 3,321 files every launch read and kept. Nothing fails when it happens; the
 * window is only slower to open and heavier for good. So the files allowed
 * to import them are named here, and the notices that must not bring a page's
 * whole engine with them.
 */
const RENDERER = path.resolve(__dirname, '../../../renderer');

const filesUnder = (folder: string): string[] =>
  fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      return filesUnder(file);
    }
    return /\.tsx?$/.test(entry.name) ? [file] : [];
  });

const relative = (file: string) =>
  path.relative(RENDERER, file).replace(/\\/g, '/');

/** Every file that imports `target` for its value, never for its types. */
const importersOf = (target: string): string[] =>
  filesUnder(RENDERER)
    .filter((file) => {
      const source = fs.readFileSync(file, 'utf8');
      const imports = source.matchAll(
        /^import (?!type\b)[^;]*?from '([^']+)';|^export [^;]*?from '([^']+)';/gms,
      );
      return [...imports].some(([, imported, exported]) => {
        const named = imported ?? exported;
        const from = named.startsWith('.')
          ? path.resolve(path.dirname(file), named)
          : path.resolve(RENDERER, '..', named);
        return relative(from) === target;
      });
    })
    .map(relative)
    .sort();

describe("the window's launch script", () => {
  it('leaves the guide in a file of its own', () => {
    expect(importersOf('help/HelpGuide')).toEqual([]);
  });

  it("leaves What's New and its drawings in a file of their own", () => {
    expect(importersOf('components/featureTour/FeatureTour')).toEqual([]);
    expect(importersOf('components/featureTour/slideBodies')).toEqual([
      'components/featureTour/FeatureTour.tsx',
    ]);
  });

  it("takes the speech model's session without the Maker's detector", () => {
    // Its index brings all of it; only Karaoke's own files, a page of their
    // own, go through that.
    const outside = importersOf('karaoke/makerAi').filter(
      (file) => !file.startsWith('karaoke/'),
    );
    expect(outside).toEqual([]);
    expect(importersOf('karaoke/makerAi/whisperSession')).toContain(
      'components/SpeechMemoryNotice.tsx',
    );
  });

  it('is told of an ordinary import when there is one', () => {
    // The control: the slides' list, which the shell does import.
    expect(importersOf('components/featureTour/slides')).toEqual(
      expect.arrayContaining([
        'components/featureTour/FeatureTour.tsx',
        'shell/ShellDialogs.tsx',
      ]),
    );
  });
});
