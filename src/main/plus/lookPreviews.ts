/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookPreviewItem } from '../../common/lookStore';
import type { IDiskCache } from './boundedDiskCache';
import type { IGalleryAuth } from './galleryAccess';
import { keptPictureAddress } from './keptPictures';
import type { TSceneMediaItem, TSceneMediaOutcome } from './sceneMediaApi';

const MAX_PREVIEW_BYTES = 700_000;
/** Pictures no file could be kept for, held in memory, newest last. */
const MAX_PREVIEWS = 48;

/** One Store picture at a time, from this computer or the server (`ILookStoreService.preview`). */
const createLookPreviews = ({
  auth: authNow,
  media,
  disk: previewDisk,
}: {
  auth: () => Promise<IGalleryAuth | undefined>;
  media: (
    auth: IGalleryAuth,
    item: TSceneMediaItem,
    maxBytes: number,
  ) => Promise<TSceneMediaOutcome>;
  disk?: IDiskCache;
}) => {
  const previews = new Map<string, string>();

  return async (packId: string, sha12: string): Promise<string | undefined> => {
    const key = lookPreviewItem(packId, sha12);
    const cached = previews.get(key);
    if (cached !== undefined) {
      return cached;
    }
    // From disk first: a picture seen in an earlier session is not asked of
    // the server again (Ivan, 2026-12-13: "are we caching the elements like
    // in scenes to free the server each time user navigates to the page?").
    if (await previewDisk?.read(key).catch(() => undefined)) {
      return keptPictureAddress('looks', key);
    }
    const auth = await authNow();
    if (!auth) {
      return undefined;
    }
    const outcome = await media(auth, { lookPreview: key }, MAX_PREVIEW_BYTES);
    if (outcome.kind !== 'bytes') {
      return undefined;
    }
    const { bytes } = outcome;
    const isKept = await previewDisk?.write(key, bytes).then(
      () => true,
      () => false,
    );
    // The file itself is checked as it is read: only a picture is pointed at.
    if (isKept && (await previewDisk?.read(key).catch(() => undefined))) {
      return keptPictureAddress('looks', key);
    }
    const url = `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
    previews.set(key, url);
    if (previews.size > MAX_PREVIEWS) {
      const oldest = previews.keys().next().value;
      if (oldest !== undefined) {
        previews.delete(oldest);
      }
    }
    return url;
  };
};

export default createLookPreviews;
