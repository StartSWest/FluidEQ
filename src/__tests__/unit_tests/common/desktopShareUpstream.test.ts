/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Desktop sharing's protocol is FluidWallpapers' to write and FluidEQ's to
// copy, byte for byte (FluidWallpapers' one-engine design, §9.3 FEQ-1): two
// copies that disagree do not fail loudly, they decode a field as another and
// still connect. So each copy is held here to the SHA-256 of FluidWallpapers'
// file at the commit it was taken from, with no FluidWallpapers checkout
// needed. A failure here means FluidEQ's copy was edited: put it back. To
// take a newer FluidWallpapers, copy its files at the new commit
// (`git -C <FluidWallpapers> cat-file blob <commit>:<path>`), port its tests,
// and move the commit and every hash below in the same commit.

/**
 * FluidWallpapers' commit the copies were taken from: aa1b63b, engine
 * priority (2026-11-30): the `send` feature and its set / placed / want /
 * pack / unwanted messages, `startPackAssembly`, each screen's
 * `play.frameRate`, `play.quality` and `play.tuning` with `stateThatFits`,
 * and `carryOnDesk`'s `holdsLocal`. `protocol.ts` and `vectors.json` moved
 * with it; the rest are as at its FW-3 merge.
 */
const UPSTREAM_COMMIT = 'aa1b63bbf762a63cb90b09b1504ea2414df01046';

/** Each copy, at the same path in both repos, and its bytes' SHA-256. */
const COPIES: Readonly<Record<string, string>> = {
  'src/common/desktopShare/protocol.ts':
    '5e3a0c8d57de6b2830ee4136c4610021a9913841328b0b59ac77e4b464ef0581',
  'src/common/desktopShare/vectors.json':
    'df1d2d94b64abbf03cb34ff18214594a0359924850a5c1f027dad1be6f9b9b8a',
  'src/main/desktopShare/peerCrypto.ts':
    '6c0c99ac51ecc5df3124c65e36279043f8b1625937135f12caad3b6e7efdbb41',
  'src/main/desktopShare/peerKey.ts':
    '20247e741a7fda9a1259821cc96dd692efc980b0892fb7f3dd2ad880efcdd7db',
  'src/main/desktopShare/pipeName.ts':
    '5dfcdb09821e80c5d7313ad08bfd8825cb81fbe563f244708782f249cdf73d4b',
  'src/main/desktopShare/peerLink.ts':
    '52f6dc62dd1d0c5f77e6239970eba3d52996c6a4d4175aa53ff45c950ffd1c52',
  // Not one of FluidWallpapers' shared files, but Node and koffi only, and
  // its spec offers it to FluidEQ as it is: one account check in both apps.
  'src/main/desktopShare/listenerAccount.ts':
    '75e8a2e12780f6a4ab378976b5845a941bc37dd85ec2b7229f3ae9fe0aa63f27',
};

/** FluidEQ's own files in the same folders, which no pin covers. */
const OWN = [
  'src/main/desktopShare/windowsSession.ts',
  // FEQ-2: FluidEQ's side of the protocol, on FluidEQ's own manager.
  'src/main/desktopShare/appDesktopShare.ts',
  'src/main/desktopShare/desktopShare.ts',
  'src/main/desktopShare/fluidWallpapersInstalled.ts',
  'src/main/desktopShare/helperRunning.ts',
  'src/main/desktopShare/ourDesk.ts',
  'src/main/desktopShare/shareChannel.ts',
  // FEQ-3: the share half.
  'src/main/desktopShare/deskPlan.ts',
  'src/main/desktopShare/shareView.ts',
  'src/main/desktopShare/takes.ts',
  // Engine priority: FluidEQ's sending half.
  'src/main/desktopShare/launchGate.ts',
  'src/main/desktopShare/sends.ts',
  'src/main/desktopShare/shareDeps.ts',
];

const FOLDERS = ['src/common/desktopShare', 'src/main/desktopShare'];

/** The checkout's root, from src/__tests__/unit_tests/common. */
const ROOT = join(__dirname, '..', '..', '..', '..');

const sha256 = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex');

const bytesOf = (path: string): Buffer => readFileSync(join(ROOT, path));

/** The overrides of FluidEQ's lint config, as ESLint reads them. */
interface ILintOverride {
  files: string | string[];
  rules?: Record<string, unknown>;
}

describe("desktop sharing's copies of FluidWallpapers' files", () => {
  it('names a full commit to take them from', () => {
    expect(UPSTREAM_COMMIT).toMatch(/^[0-9a-f]{40}$/);
  });

  it.each(Object.entries(COPIES))(
    '%s is byte for byte the file FluidWallpapers wrote',
    (path, hash) => {
      expect(sha256(bytesOf(path))).toBe(hash);
    },
  );

  it('notices one byte changed (positive control)', () => {
    const path = 'src/common/desktopShare/protocol.ts';
    const bytes = Buffer.from(bytesOf(path));
    // A space becomes a tab: a change no reviewer sees.
    const at = bytes.indexOf(0x20);
    expect(at).toBeGreaterThanOrEqual(0);
    bytes[at] = 0x09;
    expect(sha256(bytes)).not.toBe(COPIES[path]);
  });

  it('keeps nothing in the shared folders that is neither a copy nor declared our own', () => {
    const found = FOLDERS.flatMap((folder) =>
      readdirSync(join(ROOT, folder)).map((name) => `${folder}/${name}`),
    ).sort();
    expect(found).toEqual([...Object.keys(COPIES), ...OWN].sort());
  });

  it("exempts exactly the copied sources from FluidEQ's style rules", () => {
    // Loaded as ESLint loads it: the config is plain CommonJS.
    // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
    const config = require('../../../../.eslintrc.js') as {
      overrides: ILintOverride[];
    };
    const exempt = config.overrides.filter(
      (override) => override.rules?.['prettier/prettier'] === 'off',
    );
    expect(exempt).toHaveLength(1);
    const sources = Object.keys(COPIES).filter((path) => path.endsWith('.ts'));
    expect([exempt[0]?.files].flat().sort()).toEqual(sources.sort());
  });
});
