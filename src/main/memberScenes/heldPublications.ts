/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IScenePack } from '../../common/scenePacks';
import type { IScenePackStore } from '../scenePackStore';
import type { IMemberSceneStore, IMemberSceneSummary } from './store';

/**
 * The copies of a scene this computer holds that say what was published:
 * FluidEQ's own in the scene store, a member's own in their looks.
 */

type TCopyFacts = Pick<
  IMemberSceneSummary,
  'own' | 'authorId' | 'packId' | 'version' | 'fromBench'
>;

const isOwnCopyOf = (
  scene: TCopyFacts,
  me: string,
  sceneId: string,
  version: number,
) =>
  scene.own &&
  scene.authorId === me &&
  scene.packId === sceneId &&
  scene.version === version;

/**
 * Whether a copy in the member's looks is one of their publications, held
 * here: their own, of this scene at this version, and NOT kept from the
 * bench. A copy kept from the Studio project ("Add to my looks", Play on the
 * graph, a setting saved) is the project as it stood, published or not; read
 * as a publication, a scene that never reached the server was recorded as
 * "version 1 as published" the moment its maker added it to their looks
 * (a tester's 3.0, 2026-12-20: nothing of the scene on the server, and the
 * log saying it was out).
 */
export const isHeldPublication = (
  scene: TCopyFacts,
  me: string,
  sceneId: string,
  version: number,
): boolean =>
  scene.fromBench !== true && isOwnCopyOf(scene, me, sceneId, version);

export interface IHeldPublication {
  pack: IScenePack;
  /**
   * FluidEQ's own signature says this is that version. A member's own copy
   * carries none: one kept by a FluidEQ from before the bench's mark (2.5)
   * may be the bench's, with nothing saying so.
   */
  signed: boolean;
}

export const createHeldPublications = ({
  official,
  member,
  accountId,
}: {
  official: () => Pick<IScenePackStore, 'newestVersion' | 'load'>;
  member: () => Pick<IMemberSceneStore, 'list' | 'load'>;
  accountId: () => string | undefined;
}) => ({
  /**
   * The copies held of `sceneId` at `version`. One is decrypted and verified
   * only once its kept summary names the version asked for: each is a whole
   * scene.
   */
  heldOf: (sceneId: string, version: number): IHeldPublication[] => {
    const me = accountId();
    const ours =
      official().newestVersion(sceneId) === version
        ? official().load(sceneId)
        : undefined;
    const theirs =
      me &&
      member()
        .list()
        .some((scene) => isHeldPublication(scene, me, sceneId, version))
        ? member().load(me, sceneId)
        : undefined;
    return [
      ...(ours?.version === version ? [{ pack: ours, signed: true }] : []),
      ...(theirs?.version === version ? [{ pack: theirs, signed: false }] : []),
    ];
  },
  /** Whether the member's own copy of this version came from their bench. */
  keptFromBench: (sceneId: string, version: number): boolean => {
    const me = accountId();
    return (
      me !== undefined &&
      member()
        .list()
        .some(
          (scene) =>
            scene.fromBench === true &&
            isOwnCopyOf(scene, me, sceneId, version),
        )
    );
  },
});
