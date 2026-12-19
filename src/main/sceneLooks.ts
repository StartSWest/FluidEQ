/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { sceneMakerOf, type TSceneMaker } from '../common/sceneMaker';
import {
  isPremiumLookId,
  packIdOfLook,
  type IScenePack,
} from '../common/scenePacks';
import type { IVisibleScene } from './memberScenes/visibleScenes';

/** A look's pack, and who made it, which is how its page runs it (`sceneRules.ts`). */
export interface ISceneLook {
  pack: IScenePack;
  madeBy: TSceneMaker;
}

/** FluidEQ's own looks, by pack id (`registerScenePacksIpc`). */
export interface IOfficialLooks {
  store: { load(id: string): IScenePack | undefined };
}

/** Members' looks, by look id (`registerMemberScenesIpc`). */
export interface IMemberLooks {
  /** The pack, and whether this account made it. */
  loadVisible(lookId: unknown): IVisibleScene | undefined;
}

/**
 * Both kinds of look behind one call: the look id says which store answers,
 * so a premium id never reaches the member store or the other way. Each comes
 * with who made it, as the window's own list has it, so a listener's own
 * scene is never run as a stranger's.
 */
export const createSceneLookLoader =
  (official: IOfficialLooks, member: IMemberLooks) =>
  (lookId: string): ISceneLook | undefined => {
    if (isPremiumLookId(lookId)) {
      const pack = official.store.load(packIdOfLook(lookId));
      return pack ? { pack, madeBy: 'fluideq' } : undefined;
    }
    const scene = member.loadVisible(lookId);
    return scene
      ? {
          pack: scene.pack,
          madeBy: sceneMakerOf({ member: true, own: scene.own }),
        }
      : undefined;
  };
