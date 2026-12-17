import type { IGalleryQuery } from 'common/plusGallery';

/**
 * Which app's scenes a list holds. Absent: the scenes made for FluidEQ, which
 * every list but the gallery's own browsing asks (`kindForApp`), so no other
 * list can forget it. The gallery may ask FluidWallpapers' too, or both (Ivan,
 * 2026-12-16: "we need a filter to show them").
 */
export type TListApp = 'wallpaper' | 'all';

/**
 * The question for the scenes made for FluidEQ alone (server migration 0130),
 * added to every list the window asks: the gallery, a maker's page, "More
 * by", the look picker's count and the pictures behind Get Plus. Desktop
 * wallpapers are FluidWallpapers' (Ivan, 2026-12-04): published there and kept
 * on the server, they show here only when the gallery's choice of app asks.
 */
const FLUIDEQ_SCENES_ONLY = { kind: 'fluideq' } as const;

/** The server's type for a list's app: none at all asks every app's scenes. */
export const kindForApp = (
  app: TListApp | undefined,
): Pick<IGalleryQuery, 'kind'> => {
  if (app === 'wallpaper') {
    return { kind: 'wallpaper' };
  }
  if (app === 'all') {
    return {};
  }
  return FLUIDEQ_SCENES_ONLY;
};
