import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { openInFluidWallpapers, useWallpaperState } from './wallpaperStore';
import '../styles/Button.scss';
import '../styles/WallpaperControls.scss';

/**
 * Whether FluidWallpapers' engine plays every monitor now (engine priority):
 * a scene set here plays there, and how it plays is set there.
 */
export const usePlayedByFluidWallpapers = (): boolean =>
  useWallpaperState().playedBy === 'fluidwallpapers';

/**
 * Said where the desktop is managed while FluidWallpapers plays it (Ivan,
 * 2026-11-30: "it won't let me since it is playing from desktop wallpaper;
 * we need to show that"): the controls that cannot reach its engine are not
 * offered beside it, and the suggested way on is the loud button, which
 * brings FluidWallpapers forward on its desktop settings. Nothing when
 * FluidEQ's own engine plays.
 */
export default function PeerDesktopNotice() {
  const { t } = useTranslation();
  if (!usePlayedByFluidWallpapers()) {
    return null;
  }
  return (
    <div className="wallpaper-peer-notice" role="note">
      <span className="wallpaper-status__mark" aria-hidden="true">
        <Glyph name="monitor" />
      </span>
      <p className="wallpaper-peer-notice__text">
        {t('wallpaper.peer.notice')}
      </p>
      <button
        type="button"
        className="button small"
        onClick={openInFluidWallpapers}
      >
        {t('wallpaper.peer.open')}
      </button>
    </div>
  );
}
