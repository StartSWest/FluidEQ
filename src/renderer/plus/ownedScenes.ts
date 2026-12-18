/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { LocaleCode } from 'common/i18n';
import { FLUIDEQ_CREATOR_ID } from 'common/plusGallery';
import { resolveSceneName } from 'common/scenePacks';
import type { IUnpublishedScene } from 'common/sceneStore';
import type { IUsableMemberScene } from '../utils/memberScenes';
import type { IUsableScene } from '../utils/scenePacks';

/** A scene the account has, as a tile or a card draws it. */
export interface IOwnedScene {
  lookId: string;
  name: string;
  official: boolean;
  /** Its maker took it out of the gallery; kept for this account (0103). */
  unpublished: boolean;
  /** What its picture is asked by (`ScenePicture`). */
  ref: {
    lookId: string;
    authorId: string;
    sceneId: string;
    version: number;
  };
}

/**
 * The scenes named by `lookIds`, in that order, that are already on this
 * computer: one still arriving has no name or picture here yet, and shows
 * the next time the list is drawn (the account panel's rule, 2026-10-24).
 */
export const ownedScenes = (
  lookIds: readonly string[],
  official: readonly IUsableScene[],
  members: readonly IUsableMemberScene[],
  unpublished: readonly IUnpublishedScene[],
  locale: LocaleCode,
): IOwnedScene[] =>
  lookIds.flatMap((lookId): IOwnedScene[] => {
    const own = official.find((scene) => scene.lookId === lookId);
    if (own) {
      return [
        {
          lookId,
          name: resolveSceneName(own, locale),
          official: true,
          unpublished: false,
          ref: {
            lookId,
            authorId: FLUIDEQ_CREATOR_ID,
            sceneId: own.id,
            version: own.version,
          },
        },
      ];
    }
    const member = members.find((scene) => scene.lookId === lookId);
    return member
      ? [
          {
            lookId,
            name: resolveSceneName(member, locale),
            official: false,
            unpublished: unpublished.some((scene) => scene.lookId === lookId),
            ref: {
              lookId,
              authorId: member.authorId,
              sceneId: member.packId,
              version: member.version,
            },
          },
        ]
      : [];
  });

/**
 * The scenes Yours lists, newest got first: what the account bought, never
 * what it made (Ivan, 2026-12-17: "en Yours sí se van a mostrar todos los
 * elementos que el usuario ha comprado, pero no se muestran esas escenas que
 * él mismo ha creado"; those are under Create scene's menu). The admin owns
 * every scene there is (0061), so theirs is every one on this computer but
 * their own.
 */
export const boughtSceneIds = (
  store: { owned: readonly string[]; everything?: boolean },
  me: string,
  official: readonly IUsableScene[],
  members: readonly IUsableMemberScene[],
): string[] => {
  // The account's own: its Studio work added here (`own`), or a scene of
  // its own got from the gallery, under its own id (`member:<me>:...`).
  const made = new Set(
    members
      .filter((scene) => scene.own || scene.authorId === me)
      .map((scene) => scene.lookId),
  );
  const got = store.everything
    ? [...official, ...members].map((scene) => scene.lookId)
    : [...store.owned].reverse();
  return got.filter((lookId) => !made.has(lookId));
};
