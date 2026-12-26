/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  linuxVolumeAnswers,
  linuxVolumeOf,
} from '../../../main/linux/linuxVolume';

describe('the drive a file is on, on Linux', () => {
  const of = (localPath: string) => linuxVolumeOf(localPath, 'ana', 1000);

  it('is the folder the desktop mounted a stick on', () => {
    expect(of('/media/ana/STICK/Songs/One.mp3')).toBe('/media/ana/STICK');
    expect(of('/run/media/ana/My Disk/One.mp3')).toBe('/run/media/ana/My Disk');
    expect(of('/media/ana/STICK/One.mp3')).toBe('/media/ana/STICK');
  });

  it('is a share opened from the file manager', () => {
    expect(
      of('/run/user/1000/gvfs/smb-share:server=nas,share=music/a.mp3'),
    ).toBe('/run/user/1000/gvfs/smb-share:server=nas,share=music');
  });

  it('is a folder mounted by hand', () => {
    expect(of('/mnt/music/Album/One.mp3')).toBe('/mnt/music');
    expect(of('/media/backup/One.mp3')).toBe('/media/backup');
  });

  it('is the whole file system for everything else', () => {
    expect(of('/home/ana/Music/One.mp3')).toBe('/');
    // A file in the folder drives are mounted under is on no drive.
    expect(of('/mnt/One.mp3')).toBe('/');
    expect(of('/media/ana/One.mp3')).toBe('/');
    // Another person's stick is not under this person's folder.
    expect(of('/run/media/eva/STICK/One.mp3')).toBe('/');
    expect(of('/mnt/music/../../home/ana/One.mp3')).toBe('/');
  });
});

describe('whether that drive is connected', () => {
  let folder = '';

  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-volume-'));
  });

  afterEach(() => {
    fs.rmSync(folder, { recursive: true, force: true });
  });

  it('the whole file system always is', async () => {
    await expect(linuxVolumeAnswers('/')).resolves.toBeUndefined();
  });

  it('a folder that is gone is not', async () => {
    await expect(
      linuxVolumeAnswers(path.join(folder, 'STICK')),
    ).rejects.toThrow();
  });

  it('an empty folder left behind with nothing mounted on it is not', async () => {
    const left = path.join(folder, 'music');
    fs.mkdirSync(left);
    await expect(linuxVolumeAnswers(left)).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });

  it('a folder of songs kept there, on no drive of its own, is', async () => {
    const kept = path.join(folder, 'music');
    fs.mkdirSync(kept);
    fs.writeFileSync(path.join(kept, 'One.mp3'), '');
    await expect(linuxVolumeAnswers(kept)).resolves.toBeUndefined();
  });
});
