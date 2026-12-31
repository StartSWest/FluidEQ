/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The Studio's chats are one chat in FluidEQ and FluidWallpapers (Ivan,
// 2026-12-02: "no copy", "both apps work on the same" chats), and the code
// that says where a chat is kept, who may write it and how an old one moves
// in is FluidWallpapers' to write and FluidEQ's to copy, byte for byte. Two
// copies that disagree do not fail loudly: they keep a project's chat in two
// places, or both write it at once. So the copy is held here to the SHA-256
// of FluidWallpapers' file at the commit it was taken from, with no
// FluidWallpapers checkout needed, as desktop sharing's are
// (`desktopShareUpstream.test.ts`). A failure here means FluidEQ's copy was
// edited: put it back. To take a newer FluidWallpapers, copy its file at the
// new commit (`git -C <FluidWallpapers> cat-file blob <commit>:<path>`), port
// its tests (`main/sharedChats.test.ts`), and move the commit and the hash
// below in the same commit.

/**
 * FluidWallpapers' commit the copy was taken from: e9ef883, where a chat, a
 * lock or a mark another program holds is never taken for an empty or a broken
 * one, and a chat's folder is moved to another drive and taken away one thing
 * at a time, a read-only one too (2026-12-26).
 */
const UPSTREAM_COMMIT = 'e9ef883ac1e5b4442e591b60151674b18fa15a2f';

/** Each copy, at the same path in both repos, and its bytes' SHA-256. */
const COPIES: Readonly<Record<string, string>> = {
  'src/main/studioShare/sharedChats.ts':
    '5661d49ee33f8ba4a35cad3d75239acb4f0e549a74925194d0c8fa8d9156033a',
};

const FOLDER = 'src/main/studioShare';

/** The checkout's root, from src/__tests__/unit_tests/common. */
const ROOT = join(__dirname, '..', '..', '..', '..');

const sha256 = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex');

describe("the shared chats' code, as FluidWallpapers wrote it", () => {
  it('names the commit it was taken from', () => {
    expect(UPSTREAM_COMMIT).toMatch(/^[0-9a-f]{40}$/);
  });

  it.each(Object.entries(COPIES))(
    '%s is byte for byte the same',
    (path, hash) => {
      expect(sha256(readFileSync(join(ROOT, path)))).toBe(hash);
    },
  );

  it('holds nothing of its own in the shared folder', () => {
    const files = readdirSync(join(ROOT, FOLDER)).map(
      (name) => `${FOLDER}/${name}`,
    );
    expect(files.sort()).toEqual(Object.keys(COPIES).sort());
  });
});
