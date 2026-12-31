/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Setup waits on its last page until somebody closes it, and opens the app
 * then if the box is ticked. It says so when the app's files did not all
 * arrive, which the template never looks at. A silent install and an update
 * have nobody to press Close: one that waited would never end, and the app
 * would not come back after an update.
 */

import fs from 'fs';
import path from 'path';

const code = fs
  .readFileSync(
    path.join(__dirname, '../../../../assets/nsis/installer.nsh'),
    'utf8',
  )
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line !== '' && !line.startsWith(';'));

/** The lines between an opening line and the first closing one after it. */
const body = (open: string, close: string): string[] => {
  const start = code.indexOf(open);
  expect(start).toBeGreaterThan(-1);
  return code.slice(start + 1, code.indexOf(close, start));
};
/** An NSIS define reference, spelled without a template string. */
const define = (name: string) => ['$', '{', name, '}'].join('');

describe("setup's last page", () => {
  it('is where a visible install goes, whatever engine was chosen', () => {
    // Last of all: a line after it would never run on a visible install.
    expect(body('!macro customInstall', '!macroend').slice(-1)).toEqual([
      '!insertmacro WaitToBeClosed',
    ]);
  });

  it('is left out of a silent install and of an update', () => {
    const wait = body('!macro WaitToBeClosed', '!macroend');
    expect(wait.slice(0, 2)).toEqual([
      `${define('IfNot')} ${define('Silent')}`,
      `${define('AndIfNot')} ${define('isUpdated')}`,
    ]);
    // Nothing outside that condition, and `Return` inside it is what keeps
    // the template from opening the app and quitting.
    expect(wait.slice(-2)).toEqual(['Return', define('EndIf')]);
    expect(wait).toContain('SetAutoClose true');
  });

  it('comes before the engine when the files did not all arrive', () => {
    const install = body('!macro customInstall', '!macroend');
    const stop = install.indexOf('!insertmacro StopIfIncomplete');
    expect(stop).toBeGreaterThan(-1);
    expect(stop).toBeLessThan(
      install.findIndex((line) => line.includes('$EngineChoice ==')),
    );
    expect(body('!macro StopIfIncomplete', '!macroend')).toContain(
      '!insertmacro WaitToBeClosed',
    );
  });

  it("does without Equalizer APO's installer, by its real size", () => {
    const script = fs.readFileSync(
      path.join(__dirname, '../../../../.erb/scripts/fetch-equalizer-apo.ts'),
      'utf8',
    );
    const bytes = Number(/APO_INSTALLER_BYTES = (\d+);/.exec(script)?.[1]);
    expect(code).toContain(`!define APO_SETUP_KB ${Math.ceil(bytes / 1024)}`);
  });

  it('asks for room before anything is touched, with a window or without', () => {
    expect(code).toContain('!define MUI_CUSTOMFUNCTION_GUIINIT CheckRoom');
    expect(body('!macro customInit', '!macroend').join(' ')).toContain(
      `${define('If')} ${define('Silent')} Call CheckRoom ${define('EndIf')}`,
    );
    const check = body('Function CheckRoom', 'FunctionEnd');
    const update = check.indexOf(`${define('If')} ${define('isForceRun')}`);
    // An update nobody watches has no Retry to press: it gives up, and the
    // app that asked for it comes back.
    expect(check.join(' ')).toContain('/SD IDCANCEL IDRETRY again');
    expect(update).toBeGreaterThan(-1);
    expect(update).toBeLessThan(check.indexOf('Quit'));
  });

  it('opens the app on Close, with the box ticked to begin with', () => {
    expect(code).toContain('Page custom ClosePageCreate ClosePageLeave');
    expect(body('Function ClosePageCreate', 'FunctionEnd')).toContain(
      `${define('NSD_Check')} $ClosePageOpen`,
    );
    expect(body('Function ClosePageLeave', 'FunctionEnd')).toEqual([
      `${define('NSD_GetState')} $ClosePageOpen $0`,
      `${define('If')} $0 == ${define('BST_CHECKED')}`,
      'HideWindow',
      'Call OpenFluidEq',
      define('EndIf'),
    ]);
  });
});
