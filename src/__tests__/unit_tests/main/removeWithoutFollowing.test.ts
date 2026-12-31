/**
 * @jest-environment node
 */

/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import removeWithoutFollowing from '../../../main/removeWithoutFollowing';

// How the Studio's chats take a folder away. The Node inside Electron
// refuses a read-only folder where the one running these tests takes it, so
// a case here plays Electron's: its `rmSync` throws, as it was seen to.

let outer: string;
beforeEach(() => {
  outer = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-remove-'));
});
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(outer, { recursive: true, force: true });
});

const write = (file: string, text = 'x') => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

describe('taking a folder away', () => {
  it('takes a folder with all it holds, and a file by itself', () => {
    const chat = path.join(outer, 'chat');
    write(path.join(chat, 'versions', 'r1', 'pack.json'));
    write(path.join(chat, 'chat.json'));
    write(path.join(outer, 'one.txt'));
    write(path.join(outer, 'stays.txt'));

    removeWithoutFollowing(chat);
    removeWithoutFollowing(path.join(outer, 'one.txt'));

    expect(fs.readdirSync(outer)).toEqual(['stays.txt']);
  });

  it('has nothing to do where there is nothing', () => {
    expect(() =>
      removeWithoutFollowing(path.join(outer, 'never', 'was')),
    ).not.toThrow();
  });

  it('takes a link as a link, inside the folder or the folder itself', () => {
    const outside = path.join(outer, 'outside');
    write(path.join(outside, 'keep.txt'), 'mine');
    const chat = path.join(outer, 'chat');
    fs.mkdirSync(chat);
    fs.symlinkSync(outside, path.join(chat, 'linked'), 'junction');
    fs.symlinkSync(outside, path.join(outer, 'link'), 'junction');

    removeWithoutFollowing(chat);
    removeWithoutFollowing(path.join(outer, 'link'));

    expect(fs.readdirSync(outer)).toEqual(['outside']);
    expect(fs.readFileSync(path.join(outside, 'keep.txt'), 'utf8')).toBe(
      'mine',
    );
  });

  it('takes a read-only folder, where the recursive delete of Electron refuses it', () => {
    const chat = path.join(outer, 'chat');
    write(path.join(chat, 'versions', 'pack.json'));
    if (process.platform === 'win32') {
      // Elsewhere the mark means nothing may be taken out of the folder.
      fs.chmodSync(path.join(chat, 'versions'), 0o444);
      fs.chmodSync(chat, 0o444);
    }
    const refused = jest.spyOn(fs, 'rmSync').mockImplementation(() => {
      throw Object.assign(new Error('EPERM, Permission denied'), {
        code: 'EPERM',
      });
    });
    // The control: the call it stands in for does fail here.
    expect(() => fs.rmSync(chat, { recursive: true, force: true })).toThrow(
      'EPERM',
    );
    expect(refused).toHaveBeenCalledTimes(1);

    removeWithoutFollowing(chat);

    expect(fs.existsSync(chat)).toBe(false);
    expect(refused).toHaveBeenCalledTimes(1);
  });
});
