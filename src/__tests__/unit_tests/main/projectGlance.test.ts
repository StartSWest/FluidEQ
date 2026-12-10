/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * When a Studio project was last worked on (`projectGlance.ts`), which is
 * what the project list leads with: a file of the scene's being written, and
 * never FluidEQ drawing its picture because somebody opened it.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { readProjectGlance } from '../../../main/memberScenes/projectGlance';

let folder: string;

beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-glance-'));
});

afterEach(() => {
  fs.rmSync(folder, { recursive: true, force: true });
});

const put = (name: string, seconds: number) => {
  const file = path.join(folder, name);
  fs.writeFileSync(file, name);
  fs.utimesSync(file, seconds, seconds);
};

it('is when the newest of the scene’s files was written', async () => {
  put('pack.json', 1000);
  put('scene.frag', 3000);
  expect(await readProjectGlance(folder)).toEqual({ workedAt: 3_000_000 });
});

it('keeps the picture apart: opening a project is not working on it', async () => {
  put('scene.frag', 3000);
  put('preview.png', 9000);
  put('.preview.png-half.tmp', 9500);
  expect(await readProjectGlance(folder)).toEqual({
    workedAt: 3_000_000,
    pictureAt: 9_000_000,
  });
});

it('knows nothing of a folder that is gone', async () => {
  expect(await readProjectGlance(path.join(folder, 'gone'))).toEqual({});
});
