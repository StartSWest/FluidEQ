/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import Chevron from '../icons/Chevron';
import useChatPopover from '../studio/chat/useChatPopover';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import type { TListApp } from './galleryListApp';
import '../styles/SceneChoice.scss';

/** Which app's scenes: both, FluidEQ's (the gallery's own), FluidWallpapers'. */
const APPS: readonly { app: TListApp | undefined; name?: string }[] = [
  { app: 'all' },
  { app: undefined, name: 'FluidEQ' },
  { app: 'wallpaper', name: 'FluidWallpapers' },
];

/**
 * Which app's scenes the gallery lists, as one key with its menu beside the
 * categories' (Ivan, 2026-12-17, picking the bar whose apps are "un menú"):
 * three segments side by side took the room the search needs to stand whole
 * on the bar's one line.
 */
export default function GalleryAppMenu({
  app,
  onPick,
}: {
  app: TListApp | undefined;
  onPick: (app: TListApp | undefined) => void;
}) {
  const { t } = useTranslation();
  const menu = useChatPopover();
  const nameOf = (entry: (typeof APPS)[number]) =>
    entry.name ?? t('plus.gallery.all');
  const current = APPS.find((entry) => entry.app === app) ?? APPS[1];
  return (
    <>
      <button
        ref={menu.setAnchor}
        type="button"
        className={`gallery-category gallery-app${app !== undefined ? ' is-chosen' : ''}`}
        aria-label={`${t('plus.gallery.app')}: ${nameOf(current)}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        onClick={menu.toggle}
      >
        <span className="gallery-category__name">{nameOf(current)}</span>
        <Chevron />
      </button>
      <AnchoredMenu
        anchor={menu.anchor}
        isOpen={menu.isOpen}
        role="menu"
        className="scene-choice__menu gallery-sorts__list"
        ariaLabel={t('plus.gallery.app')}
        align="left"
      >
        {APPS.map((entry) => (
          <button
            key={entry.app ?? 'fluideq'}
            type="button"
            role="menuitemradio"
            aria-checked={entry.app === app}
            className={`scene-choice__item${entry.app === app ? ' is-chosen' : ''}`}
            onClick={() => {
              menu.close();
              onPick(entry.app);
            }}
          >
            <span className="scene-choice__mark" aria-hidden />
            <span className="scene-choice__name">{nameOf(entry)}</span>
          </button>
        ))}
      </AnchoredMenu>
    </>
  );
}
