/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every program the native build makes and the app starts has a row in the
 * Processes list.
 *
 * The list finds the app's own programs by asking Windows which processes it
 * started, and one it has no role for is left out — its memory missing from
 * the total the list is opened to read. The system volume, game detection and
 * shared-audio playback helpers all shipped that way, so this reads the
 * build's own list of programs rather than trusting somebody to remember.
 */
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import {
  EXECUTABLE_ROLES,
  isAwayCardPage,
  isGameCardPage,
  isTrayMenuPage,
  isOwnTool,
  roleForExecutable,
} from 'main/processRoles';

const NATIVE = join(__dirname, '../../../../native');

/**
 * Built there, never listed: the engine is a DLL that Windows' audio service
 * loads, and the setup helper runs for a moment at a time, which the role
 * table leaves out on purpose.
 */
const NOT_LISTED = new Set(['FluidEQ-Engine', 'FluidEQ-Engine-Setup']);

/** Every CMakeLists.txt of ours, skipping build output and fetched sources. */
const cmakeFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return entry.name.startsWith('.') || entry.name === '_deps'
        ? []
        : cmakeFiles(join(dir, entry.name));
    }
    return entry.name === 'CMakeLists.txt' ? [join(dir, entry.name)] : [];
  });

const builtPrograms = cmakeFiles(NATIVE).flatMap((file) =>
  [
    ...readFileSync(file, 'utf8').matchAll(/OUTPUT_NAME\s+"(FluidEQ-[^"]+)"/g),
  ].map((match) => match[1]),
);

describe('the Processes list and the programs the app ships', () => {
  it('reads the build’s programs', () => {
    // The control: without it an empty scan passes every check below.
    expect(builtPrograms).toEqual(
      expect.arrayContaining(['FluidEQ-DSP', 'FluidEQ-Meter']),
    );
  });

  it('names every program the app starts', () => {
    const unnamed = builtPrograms.filter(
      (name) =>
        !NOT_LISTED.has(name) &&
        roleForExecutable(`${name}.exe`, 'FluidEQ.exe') === undefined,
    );
    expect(unnamed).toEqual([]);
  });

  it('names no program the build no longer makes', () => {
    const built = new Set(
      builtPrograms.map((name) => `${name.toLowerCase()}.exe`),
    );
    // The member's own Claude Code, which a Studio chat runs, is the one
    // program in the table not ours.
    const NOT_OURS = new Set(['claude.exe']);
    const stale = Object.keys(EXECUTABLE_ROLES).filter(
      (executable) => !NOT_OURS.has(executable) && !built.has(executable),
    );
    expect(stale).toEqual([]);
  });

  it('gives the three helpers of this release their own rows', () => {
    expect(roleForExecutable('FluidEQ-Volume.exe', 'FluidEQ.exe')).toBe(
      'volume',
    );
    expect(roleForExecutable('FluidEQ-Games.exe', 'FluidEQ.exe')).toBe('games');
    expect(roleForExecutable('FluidEQ-LAN-Playback.exe', 'FluidEQ.exe')).toBe(
      'sharePlayback',
    );
  });

  it('calls an unlisted copy of the app its crash reporter, and leaves strangers out', () => {
    expect(roleForExecutable('FluidEQ.exe', 'FluidEQ.exe')).toBe(
      'crashReporter',
    );
    expect(roleForExecutable('fluideq.EXE', 'FluidEQ.exe')).toBe(
      'crashReporter',
    );
    // The control: a program of nobody's that the app happens to have
    // started gets no row of its own.
    expect(roleForExecutable('conhost.exe', 'FluidEQ.exe')).toBeUndefined();
    expect(roleForExecutable(undefined, 'FluidEQ.exe')).toBeUndefined();
  });

  it('gives a Studio chat a row by its Claude Code', () => {
    expect(roleForExecutable('claude.exe', 'FluidEQ.exe')).toBe('studioChat');
  });

  it('knows the app’s own tools from a program it only opened', () => {
    expect(isOwnTool('PowerShell.exe')).toBe(true);
    expect(isOwnTool('conhost.exe')).toBe(true);
    expect(isOwnTool('FluidEQ-Engine-Setup.exe')).toBe(true);
    // The control: a browser opened for a link, and nothing at all.
    expect(isOwnTool('chrome.exe')).toBe(false);
    expect(isOwnTool(undefined)).toBe(false);
  });

  it('knows the game card’s page wherever the app is installed', () => {
    expect(
      isGameCardPage('file:///C:/Program%20Files/FluidEQ/game-toast.html'),
    ).toBe(true);
    expect(isGameCardPage('http://localhost:1212/game-toast.html')).toBe(true);
    // The control: the app's own window, a page carrying the name in its
    // query, and an address that does not parse.
    expect(isGameCardPage('http://localhost:1212/index.html')).toBe(false);
    expect(
      isGameCardPage('https://example.com/watch?next=/game-toast.html'),
    ).toBe(false);
    expect(isGameCardPage('not a url')).toBe(false);
  });

  it('knows the out-of-sight question’s page, and only it', () => {
    expect(
      isAwayCardPage(
        'file:///C:/Program%20Files/FluidEQ/resources/assets/away-card.html',
      ),
    ).toBe(true);
    // The control: the game card, a page carrying the name in its query, the
    // app's own window and no address.
    expect(isAwayCardPage('file:///C:/FluidEQ/game-toast.html')).toBe(false);
    expect(
      isAwayCardPage('https://example.com/watch?next=/away-card.html'),
    ).toBe(false);
    expect(isAwayCardPage('http://localhost:1212/index.html')).toBe(false);
    expect(isAwayCardPage('not a url')).toBe(false);
  });

  it('knows the tray menu’s page, and only it', () => {
    expect(
      isTrayMenuPage(
        'file:///C:/Program%20Files/FluidEQ/resources/assets/tray-menu.html',
      ),
    ).toBe(true);
    // The control: the game card, the app's own window and no address.
    expect(isTrayMenuPage('file:///C:/FluidEQ/game-toast.html')).toBe(false);
    expect(isTrayMenuPage('http://localhost:1212/index.html')).toBe(false);
    expect(isTrayMenuPage('not a url')).toBe(false);
  });
});
