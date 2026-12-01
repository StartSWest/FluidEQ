/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import type { IGalleryScene } from 'common/plusGallery';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { useCanSetDesktop } from '../wallpaper/WallpaperControls';
import { openWallpaperDialog } from '../wallpaper/wallpaperDialogs';
import { useWallpaperState } from '../wallpaper/wallpaperStore';
import { addGalleryScene, useAddingScenes } from './galleryActions';
import { useOwnsLook } from './sceneStore';
import '../styles/Button.scss';
import '../styles/WallpaperControls.scss';

interface ISceneDesktopActionProps {
  scene: IGalleryScene;
  name: string;
  /** The looks already hold this scene at its listed version. */
  current: boolean;
  /** The page could not fetch the scene, so it cannot be added either. */
  unavailable: boolean;
}

/**
 * Put this scene behind the desktop icons, from its page in the gallery,
 * under its Add or Play.
 *
 * The desktop plays only what the looks hold — the monitors dialog names and
 * pictures it from there, and main loads it from there — so it used to be
 * offered only for a scene already added, and a scene the member owned but
 * had not added had no way to the desktop at all (Ivan, 2026-11-28: "huge
 * issue we need a set to wallpapers button there too"). A press now adds or
 * updates it first, the same download Add makes, and then opens the dialog
 * that asks which monitors: the one way every other control sets a
 * background.
 *
 * Shown for a scene this account plays (its own, kept with a credit, or
 * through Plus) and nowhere else. A scene's file stays on disk after Plus
 * lapses, and offered from what is installed the button reached accounts the
 * desktop manager then refused with `not-entitled`, at the end of the
 * dialog; the page's own Get is the way to the rest.
 *
 * Afterwards it says where the scene stands: on the desktop, or, with a
 * monitor still showing something else, the way onto another one. The
 * change of words, and a check that arrives, are the confirmation — nothing
 * appears and goes away again.
 */
export default function SceneDesktopAction({
  scene,
  name,
  current,
  unavailable,
}: ISceneDesktopActionProps) {
  const { t } = useTranslation();
  const canSet = useCanSetDesktop();
  const owned = useOwnsLook(scene.lookId);
  const adding = useAddingScenes().has(scene.lookId);
  const { displays, screens } = useWallpaperState();
  const showing = screens.filter(
    (screen) => screen.lookId === scene.lookId && screen.phase !== 'error',
  );
  const onDesktop = showing.length > 0;
  const starting = showing.some((screen) => screen.phase === 'starting');
  const everywhere = displays.every((display) =>
    showing.some((screen) => screen.displayId === display.id),
  );
  // The check only arrives with motion when it arrived during this visit: a
  // page opened on a scene that was already on the desktop states it still.
  const [seenOff, setSeenOff] = useState(!onDesktop);
  if (!onDesktop && !seenOff) {
    setSeenOff(true);
  }
  // The add is awaited before the dialog opens; by then the page may show a
  // different scene (its arrows) or none, and a dialog for the scene left
  // behind would be a surprise.
  const shownRef = useRef<string | undefined>(scene.lookId);
  shownRef.current = scene.lookId;
  useEffect(
    () => () => {
      shownRef.current = undefined;
    },
    [],
  );

  if (!canSet || !owned) {
    return null;
  }

  const open = () => {
    if (adding) {
      return;
    }
    if (current) {
      openWallpaperDialog(scene.lookId);
      return;
    }
    addGalleryScene(scene, name)
      .then((added) => {
        if (added && shownRef.current === scene.lookId) {
          openWallpaperDialog(scene.lookId);
        }
        return undefined;
      })
      .catch(() => undefined);
  };

  const busy = adding || starting;
  let label = t('wallpaper.action');
  if (starting) {
    label = t('wallpaper.status.starting');
  } else if (onDesktop && !adding) {
    label = t(
      everywhere ? 'wallpaper.scene.onDesktop' : 'wallpaper.scene.another',
    );
  }
  // The check stands for "it is on the desktop" in both wordings: with a
  // monitor left over, the words move on to the next step and the check is
  // what still says the press worked.
  const settled = onDesktop && !busy;
  return (
    <button
      type="button"
      className={`button small subtle wallpaper-scene-action${
        busy ? ' is-running' : ''
      }${settled ? ' is-on' : ''}${settled && seenOff ? ' is-arrived' : ''}`}
      aria-busy={busy}
      // Not disabled while it adds: the busy ring is drawn on an enabled
      // button only, and a second press is refused by the add itself.
      disabled={!current && unavailable}
      onClick={open}
    >
      <Glyph name={settled ? 'check' : 'monitor'} />
      {label}
    </button>
  );
}
