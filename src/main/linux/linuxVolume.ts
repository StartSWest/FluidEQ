/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which drive a file is on, on Linux, and whether that drive is connected.
 *
 * On Windows a path begins with its drive, and a drive that is not connected
 * does not answer. On Linux every path begins with `/`, which always answers:
 * asked the Windows way, a song on a USB stick that is not plugged in read as
 * a song deleted, and Karaoke took it off its list for good.
 *
 * A drive here is the folder it is mounted on. The desktop mounts a stick or
 * a share under one of a few folders and removes the folder when it goes;
 * one mounted by hand under `/mnt` leaves its empty folder behind.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

/** The whole file system: what a path is on when it is on no drive of its own. */
const ROOT = '/';

/** How many folders under each of these name one drive. */
const mountedUnder = (user: string, uid: number): [string, number][] => [
  // udisks, for the person signed in: Ubuntu and Debian, then Fedora and Arch.
  [`/media/${user}`, 1],
  [`/run/media/${user}`, 1],
  // Network shares opened from the file manager.
  [`/run/user/${uid}/gvfs`, 1],
  // Mounted by hand or by fstab.
  ['/media', 1],
  ['/mnt', 1],
];

/**
 * The folder the drive of `localPath` is mounted on, or `/` for a file on no
 * drive of its own. The file itself has to lie inside that folder: `/mnt/a`
 * is a file in `/mnt`, not a drive.
 */
export const linuxVolumeOf = (
  localPath: string,
  user: string = os.userInfo().username,
  uid: number = os.userInfo().uid,
): string => {
  const whole = path.posix.normalize(localPath);
  const under = mountedUnder(user, uid).find(([folder]) =>
    whole.startsWith(`${folder}/`),
  );
  if (!under) {
    return ROOT;
  }
  const [folder, depth] = under;
  const inside = whole.slice(folder.length + 1).split('/');
  return inside.length > depth && inside[depth] !== ''
    ? `${folder}/${inside.slice(0, depth).join('/')}`
    : ROOT;
};

/**
 * Resolves while the drive mounted on `volume` is connected, and rejects
 * while it is not: its folder is gone, or is still there with nothing
 * mounted on it, which is a folder on its parent's own file system with
 * nothing in it. A folder of songs somebody keeps under `/mnt` is on its
 * parent's file system too, and is not empty.
 */
export const linuxVolumeAnswers = async (volume: string): Promise<void> => {
  if (volume === ROOT) {
    return;
  }
  const [here, above] = await Promise.all([
    fs.promises.stat(volume),
    fs.promises.stat(path.posix.dirname(volume)),
  ]);
  if (here.dev !== above.dev) {
    return;
  }
  const first = await fs.promises.opendir(volume);
  const entry = await first.read();
  await first.close();
  if (entry === null) {
    throw Object.assign(new Error(`Nothing is mounted on ${volume}`), {
      code: 'ENOENT',
    });
  }
};
