/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TLookFetchFailure } from '../../common/lookStore';
import { readLookPack, type ILookPack } from '../../common/lookPack';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';
import type { TSceneMediaItem, TSceneMediaOutcome } from './sceneMediaApi';

/** A pack's file is a few hundred kilobytes at most. */
const MAX_FILE_BYTES = 1_100_000;

export interface ILookDownloadDeps {
  /** FluidEQ's own key: the payload it signed, or undefined. */
  verify: (envelope: IScenePackEnvelope) => string | undefined;
  media: (
    auth: IGalleryAuth,
    item: TSceneMediaItem,
    maxBytes: number,
  ) => Promise<TSceneMediaOutcome>;
}

export type TLookDownload =
  { text: string; pack?: ILookPack } | { reason: TLookFetchFailure };

/** One owned pack's signed payload: from R2, or the database where R2 has not got it. */
export const downloadLookPack = async (
  auth: IGalleryAuth,
  packId: string,
  { verify, media }: ILookDownloadDeps,
): Promise<TLookDownload> => {
  const failed = { reason: 'failed' as const };
  let envelope: unknown;
  try {
    const outcome = await media(auth, { lookPack: packId }, MAX_FILE_BYTES);
    if (outcome.kind === 'paused' || outcome.kind === 'refused') {
      return { reason: outcome.kind };
    }
    if (outcome.kind === 'bytes') {
      envelope = JSON.parse(Buffer.from(outcome.bytes).toString('utf8'));
    } else {
      const response = await rpc(auth, 'look_pack_file', { p_pack: packId });
      if (!response.ok) {
        return response.status === 429 ? { reason: 'paused' } : failed;
      }
      envelope = await response.json();
    }
  } catch {
    return failed;
  }
  if (!isScenePackEnvelope(envelope)) {
    return failed;
  }
  const text = verify(envelope);
  // Signed by FluidEQ, and the pack it says it is: anything else is never kept.
  if (text === undefined) {
    return failed;
  }
  // A pack too new for this app is kept all the same, so a newer FluidEQ
  // draws it without fetching it again; it must still say it is this one.
  const read = readLookPack(text);
  if (read.ok) {
    return read.pack.id === packId ? { text, pack: read.pack } : failed;
  }
  return read.reason === 'too-new' && 'id' in read && read.id === packId
    ? { text }
    : failed;
};
