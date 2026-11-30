import type { IMemberScenePayload } from '../../common/memberSceneFile';
import { memberLookId } from '../../common/memberScenes';
import {
  premiumLookId,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import { openMemberEnvelope } from '../memberScenes/sharing';
import type { IGalleryAccess } from './galleryAccess';
import { fetchEnvelope } from './galleryApi';
import {
  fetchOfficialScene,
  officialSceneFromEnvelope,
  type IFetchedOfficialScene,
} from './officialGallery';
import type { IOwnedSceneCache } from './ownedSceneCache';

/**
 * A scene's file for somebody who owns it, from the copy kept on disk when it
 * has the publication asked for, downloaded otherwise and then kept
 * (`ownedSceneCache.ts`). The caller has checked ownership before asking and
 * checks it again after; this only decides where the bytes come from, and
 * holds every copy, kept or downloaded, to the same verification.
 *
 * A copy is the version AND the revision (when the publication was made) the
 * gallery row names: content changes only under a higher version, but a copy
 * that cannot be confused with another needs no such rule to be right.
 */

export interface IFetchedMemberScene {
  envelope: IScenePackEnvelope;
  payload: IMemberScenePayload;
}

export type TMemberFetch = IFetchedMemberScene | 'unavailable' | 'changed';

/** The publication a gallery row names. */
export interface IAskedCopy {
  version?: number;
  revision?: string;
}

export interface IOwnedSceneFetch {
  member(
    authorId: string,
    sceneId: string,
    asked: IAskedCopy,
  ): Promise<TMemberFetch>;
  official(
    sceneId: string,
    asked: IAskedCopy,
  ): Promise<IFetchedOfficialScene | 'plus-required' | undefined>;
}

/** Scene files kept in memory as well: the last few pages opened. */
const RECENT_SCENES = 4;

/** The member key's word on a file, and that it is the scene asked for. */
const openAs = (
  envelope: IScenePackEnvelope,
  authorId: string,
  sceneId: string,
): IMemberScenePayload | undefined => {
  const payload = openMemberEnvelope(envelope);
  return payload &&
    payload.author.id === authorId &&
    payload.pack.id === sceneId
    ? payload
    : undefined;
};

const copyOf = (lookId: string, { version, revision = '' }: IAskedCopy) =>
  version === undefined ? undefined : `${lookId}@${version}#${revision}`;

export const createOwnedSceneFetch = ({
  access,
  cache,
  logger,
}: {
  access: Pick<IGalleryAccess, 'auth'>;
  cache?: IOwnedSceneCache;
  logger?: { warn(message: string): void };
}): IOwnedSceneFetch => {
  // The last few in memory too, so a page's Add right after its preview does
  // not even read the disk — and does not download twice where there is no
  // disk to keep them on.
  const recent = new Map<string, IScenePackEnvelope>();

  const readKept = async (copy: string | undefined) => {
    if (copy === undefined) {
      return undefined;
    }
    const inMemory = recent.get(copy);
    return inMemory ?? cache?.read(copy);
  };

  /**
   * Kept under the copy asked for, and only when the file is that version:
   * a row older than the server would otherwise name a newer file.
   */
  const keep = async (
    copy: string | undefined,
    asked: IAskedCopy,
    version: number,
    envelope: IScenePackEnvelope,
  ) => {
    if (copy === undefined || asked.version !== version) {
      return;
    }
    recent.delete(copy);
    recent.set(copy, envelope);
    if (recent.size > RECENT_SCENES) {
      const [oldest] = recent.keys();
      recent.delete(oldest);
    }
    await cache
      ?.write(copy, envelope)
      .catch((error: unknown) =>
        logger?.warn(`Could not keep a scene file: ${String(error)}`),
      );
  };

  return {
    member: async (authorId, sceneId, asked) => {
      const copy = copyOf(memberLookId(authorId, sceneId), asked);
      const kept = await readKept(copy);
      const keptPayload = kept ? openAs(kept, authorId, sceneId) : undefined;
      if (kept && keptPayload) {
        return { envelope: kept, payload: keptPayload };
      }
      const auth = await access.auth();
      const envelope = auth
        ? await fetchEnvelope(auth, authorId, sceneId, asked.version)
        : undefined;
      if (!envelope) {
        return 'unavailable';
      }
      // The file must be the scene that was asked for: a row pointing at
      // somebody else's work is refused however well it is signed.
      const payload = openAs(envelope, authorId, sceneId);
      if (!payload) {
        return 'changed';
      }
      await keep(copy, asked, payload.pack.version, envelope);
      return { envelope, payload };
    },
    official: async (sceneId, asked) => {
      const copy = copyOf(premiumLookId(sceneId), asked);
      const kept = await readKept(copy);
      const keptScene = kept
        ? officialSceneFromEnvelope(kept, sceneId)
        : undefined;
      if (keptScene) {
        return keptScene;
      }
      const auth = await access.auth();
      const fetched = auth
        ? await fetchOfficialScene(auth, sceneId)
        : undefined;
      if (typeof fetched === 'object') {
        await keep(copy, asked, fetched.pack.version, fetched.envelope);
      }
      return fetched;
    },
  };
};
