/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Writes the headers the C++ scenes are held to: the hops
 * `src/common/soundHops.ts` reads (`native/scene-core/tests`; the music heard
 * in them, and the lamps' frames made of it, are kept as written on
 * 2026-11-02 until the C++ follows the page's new hearing), and the flash limiter's programs
 * as `sceneFlashGuardGpu.ts` links them (`native/scene-host/src`), and the
 * lamps' atmosphere, time of day and swatch (`lampFixture.ts`), and the
 * lamp host's messages (`lampWireFixture.ts`), and Share Audio's wire
 * (`shareWireFixture.ts`), and the passes that finish the desktop scenes
 * (`sceneFinishHeader.ts`). Run it after changing any of
 * those; `soundHopsFixture.test.ts`,
 * `flashGuardHeader.test.ts`, `lampFixture.test.ts`, `sceneHostWire.test.ts`
 * and `shareWireFixture.test.ts` fail until the headers on disk are what
 * this writes.
 */
import { renameSync, writeFileSync } from 'fs';
import path from 'path';
import { soundHopsFixture } from '../../src/common/soundHopsFixture';
import { flashGuardHeader } from '../../src/renderer/graph/flashGuardHeader';
import { lampWireFixture } from '../../src/main/lighting/lampWireFixture';
import { shareWireFixture } from '../../src/main/shareAudio/shareWireFixture';
import { lampFixture } from '../../src/renderer/lighting/lampFixture';
import { sceneFinishHeader } from '../../src/renderer/graph/sceneFinishHeader';
import { songProgrammeFixture } from '../../src/main/songProgrammeFixture';
import { songTellerFixture } from '../../src/main/songTellerFixture';

const write = (where: string, text: string) => {
  const out = path.resolve(process.cwd(), where);
  // Beside the header and renamed over it, so a build that starts meanwhile
  // never reads half a table.
  const partial = `${out}.partial`;
  writeFileSync(partial, text);
  renameSync(partial, out);
};

write('native/scene-core/tests/sound_hops_fixture.h', soundHopsFixture());
write('native/scene-host/src/flash_guard_sources.h', flashGuardHeader());
write('native/scene-core/tests/lamp_fixture.h', lampFixture());
write('native/scene-host/tests/lamp_wire_fixture.h', lampWireFixture());
write('native/scene-host/src/scene_finish_sources.h', sceneFinishHeader());
write('native/tray-host/tests/song_programme_fixture.h', songProgrammeFixture());
// Played through main's own song telling, which writes through promises.
songTellerFixture()
  .then((header) => write('native/tray-host/tests/song_teller_fixture.h', header))
  .catch((error: unknown) => {
    console.error('The song teller fixture could not be written:', error);
    process.exitCode = 1;
  });
// Squeezing the audio is asynchronous in Node, so this one is awaited.
shareWireFixture()
  .then((header) => write('native/share-core/tests/share_wire_fixture.h', header))
  .catch((error: unknown) => {
    console.error('The Share Audio wire fixture could not be written:', error);
    process.exitCode = 1;
  });
