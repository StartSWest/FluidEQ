/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fluidWallpapersIcon from '../../../assets/fluidwallpapers/icon-96.png';
import { useTranslation } from '../utils/I18nContext';
import {
  openFluidWallpapers,
  useFluidWallpapersInstalled,
} from './fluidWallpapersStore';
import '../styles/FluidWallpapersPointers.scss';

/**
 * Where FluidEQ used to offer a desktop background, it now says where they
 * live (Ivan, 2026-12-04: "point somehow users to get fluidwallpapers app if
 * they want wallpapers"). Each pointer is quiet next to what the place is for,
 * names the other app by its own icon, and goes to the app itself once it is
 * installed: "Open" then, "Get" until then.
 */

/** FluidWallpapers' own icon, from its own build, decorative beside its name. */
export function FluidWallpapersMark({ className }: { className: string }) {
  return (
    <img className={className} src={fluidWallpapersIcon} alt="" aria-hidden />
  );
}

/** "Open FluidWallpapers" or "Get FluidWallpapers", in the style the place asks for. */
export function FluidWallpapersButton({
  className,
  onPress,
}: {
  className: string;
  /** Told of the press before FluidWallpapers opens: a notice puts itself away. */
  onPress?: () => void;
}) {
  const { t } = useTranslation();
  const installed = useFluidWallpapersInstalled();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onPress?.();
        openFluidWallpapers();
      }}
    >
      {t(installed ? 'fluidWallpapers.open' : 'fluidWallpapers.get')}
    </button>
  );
}

/**
 * The graph view menu's last row while a scene plays, where "Desktop
 * background…" stood: the question, and the app that answers it — opened on
 * the scene playing (Ivan, 2026-12-06: "open the scene's detail view in
 * FluidWallpapers, or the gallery").
 */
export function FluidWallpapersMenuLine({
  sceneLookId,
  onChoose,
}: {
  /** The scene the graph plays, which FluidWallpapers opens on. */
  sceneLookId: string;
  /** Closes the menu the row sits in. */
  onChoose: () => void;
}) {
  const { t } = useTranslation();
  const installed = useFluidWallpapersInstalled();
  return (
    <button
      type="button"
      role="menuitem"
      className="fw-menu-line"
      onClick={() => {
        onChoose();
        openFluidWallpapers(sceneLookId);
      }}
    >
      <FluidWallpapersMark className="fw-menu-line__mark" />
      <span className="fw-menu-line__ask">{t('fluidWallpapers.menu.ask')}</span>
      <strong className="fw-menu-line__go">
        {t(installed ? 'fluidWallpapers.open' : 'fluidWallpapers.get')}
      </strong>
    </button>
  );
}

/**
 * After the gallery's last row: the gallery lists scenes made for FluidEQ,
 * and this says where the ones for a desktop are, with the same Plus.
 */
export function FluidWallpapersCard() {
  const { t } = useTranslation();
  return (
    <section className="fw-card" aria-labelledby="fw-card-title">
      <FluidWallpapersMark className="fw-card__mark" />
      <span className="fw-card__words">
        <strong id="fw-card-title" className="fw-card__title">
          {t('fluidWallpapers.card.title')}
        </strong>
        <span className="fw-card__line">{t('fluidWallpapers.card.line')}</span>
      </span>
      <FluidWallpapersButton className="button small fw-card__action" />
    </section>
  );
}
