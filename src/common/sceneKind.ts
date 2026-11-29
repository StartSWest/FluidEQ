/**
 * What a member scene was made for (fluideq-premium 0130; Ivan, 2026-11-29:
 * "scenes created for FluidEQ inside fluid needs to have a type so we can
 * filter out those"). FluidEQ's Studio makes scenes for FluidEQ — the EQ
 * graph, the desktop and the lights; FluidWallpapers' Studio makes general
 * live wallpapers. Both publish into the one gallery.
 *
 * Every scene published before the type existed was made in FluidEQ, so a
 * row without one is FluidEQ's. FluidWallpapers reads it the same way: only
 * the exact word 'wallpaper' makes a wallpaper.
 */
export const SCENE_KINDS = ['fluideq', 'wallpaper'] as const;

export type TSceneKind = (typeof SCENE_KINDS)[number];

/** What FluidEQ's Studio stamps on everything it publishes. */
export const STUDIO_SCENE_KIND: TSceneKind = 'fluideq';

export const isSceneKind = (value: unknown): value is TSceneKind =>
  typeof value === 'string' &&
  (SCENE_KINDS as readonly string[]).includes(value);

/**
 * Whether a server's rows carry a type at all: a server from before 0130
 * sends none, and then every scene on it is FluidEQ's.
 */
export const rowsCarryKind = (rows: readonly unknown[]): boolean =>
  rows.some((row) => typeof row === 'object' && row !== null && 'kind' in row);

/** A gallery row's `kind`: a wallpaper only when it says exactly that. */
export const isWallpaperKind = (value: unknown): boolean =>
  value === 'wallpaper';
