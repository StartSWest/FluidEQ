/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookListing } from '../../common/lookStore';
import type { IDefaultLook } from './defaultLook';
import type { IGalleryAuth } from './galleryAccess';
import type { IKeptLooks } from './keptLooks';
import type { ILookFiles } from './lookFiles';
import type { TLookDownload } from './lookPackDownload';

export interface ILookRenewalDeps {
  looks: Pick<IKeptLooks, 'record' | 'keep'>;
  files: Pick<ILookFiles, 'read'>;
  defaultLook?: Pick<IDefaultLook, 'has' | 'keep'>;
  /** Asked for only when a file is to be brought. */
  authFor: (userId: string) => Promise<IGalleryAuth | undefined>;
  download: (auth: IGalleryAuth, packId: string) => Promise<TLookDownload>;
}

/**
 * The files here that are not the version the server lists, one after
 * another, so a look's update reaches a computer that already wears it.
 * Another version, not only a higher one: an administrator is listed a look
 * in review ahead of everybody, and when that review is given up the
 * listing goes back to the version everybody has (premium 0173). A member's
 * listed version never goes down, so for them nothing changes. Stops at the
 * server's pause: the rest keep the copy they have.
 *
 * The default theme is brought though nobody pressed anything, first of
 * all: it is the computer's base (`defaultLook.ts`).
 */
export const renewKeptLooks = async (
  { looks, files, defaultLook, authFor, download }: ILookRenewalDeps,
  userId: string,
  theirs: readonly ILookListing[],
): Promise<void> => {
  const kept = looks.record()?.files ?? {};
  const standing = theirs.find(({ isDefault }) => isDefault);
  const isBaseOld =
    standing !== undefined &&
    defaultLook !== undefined &&
    !(await defaultLook.has(standing.id, standing.version));
  const here = standing && kept[standing.id];
  if (isBaseOld && here?.version === standing.version) {
    const text = await files.read(standing.id, standing.version);
    if (text !== undefined) {
      defaultLook.keep({
        id: standing.id,
        version: standing.version,
        text,
      });
    }
  }
  const stale = [
    ...(isBaseOld && here?.version !== standing.version ? [standing] : []),
    ...theirs.filter(
      (look) =>
        !(isBaseOld && look === standing) &&
        kept[look.id] !== undefined &&
        kept[look.id].version !== look.version,
    ),
  ];
  const auth = stale.length > 0 ? await authFor(userId) : undefined;
  if (!auth) {
    return;
  }
  // One at a time, each after the one before, inside the server's daily
  // fence; its pause stops the rest, which keep the copy they have.
  await stale.reduce<Promise<boolean>>(async (going, look) => {
    if (!(await going)) {
      return false;
    }
    const got = await download(auth, look.id);
    if ('reason' in got) {
      return got.reason !== 'paused';
    }
    return looks.keep(userId, look.id, look.version, got);
  }, Promise.resolve(true));
};
