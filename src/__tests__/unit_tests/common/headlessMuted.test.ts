/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every headless browser a project script starts is muted. Headless Chrome
 * still plays out of the speakers, so a page with sound would be heard over
 * whatever is playing on the computer that runs the script. The app itself
 * never starts one.
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const FOLDERS = ['scripts', path.join('.erb', 'scripts')];
const CODE = /\.[cm]?[jt]s$/;
// A launch argument, written as a string of its own in an argument list.
const HEADLESS = /['"`]--headless(=[a-z]+)?['"`]/;
const MUTED = /['"`]--mute-audio['"`]/;

const codeFiles = (folder: string): string[] =>
  fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isSymbolicLink() || entry.name === 'node_modules') {
      return [];
    }
    if (entry.isDirectory()) {
      return codeFiles(full);
    }
    return CODE.test(entry.name) ? [full] : [];
  });

const isUnmuted = (text: string) => HEADLESS.test(text) && !MUTED.test(text);

describe('the headless browsers of the project scripts', () => {
  it('tells a muted launch from an unmuted one', () => {
    expect(isUnmuted("spawn(c, ['--headless=new', 'x'])")).toBe(true);
    expect(isUnmuted("spawn(c, ['--headless=new', '--mute-audio'])")).toBe(
      false,
    );
    // Prose naming the flag is not a launch.
    expect(isUnmuted('// start Chrome --headless and look')).toBe(false);
  });

  it('are all muted', () => {
    const launchers = FOLDERS.flatMap((folder) =>
      codeFiles(path.join(ROOT, folder)),
    )
      .map((file) => ({
        name: path.relative(ROOT, file).replace(/\\/g, '/'),
        text: fs.readFileSync(file, 'utf8'),
      }))
      .filter(({ text }) => HEADLESS.test(text));

    // The control: the walk reached the scripts at all.
    expect(launchers.map(({ name }) => name)).toContain(
      '.erb/scripts/headlessChrome.ts',
    );
    expect(
      launchers.filter(({ text }) => isUnmuted(text)).map(({ name }) => name),
    ).toEqual([]);
  });
});
