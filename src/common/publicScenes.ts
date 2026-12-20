import type { TLocalizedName } from './scenePacks';

/**
 * The gallery's public posters and clips, for somebody not signed in (Ivan,
 * 2026-12-01: "public scene pictures and clips for people not signed in").
 *
 * The site copies every listed scene's picture and ten-second clip to a public
 * bucket and names them in the catalog (FluidEQ-Site
 * `api/lib/scene-public-media.mjs`, fluideq-premium 0139). Only a picture and a
 * clip ever go there — never a scene's code — so nothing of a scene that has
 * to be bought reaches a computer that has not bought it.
 *
 * Every URL is held to this prefix: a catalog row naming anything else is
 * read as having no picture.
 */
export const PUBLIC_SCENE_MEDIA_PREFIX =
  'https://scenes.fluidwallpapers.com/scenes/v1/';

/** A poster or clip URL the app will fetch: under the prefix, nothing else. */
export const isPublicSceneMediaUrl = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length > 400) {
    return false;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.href === value &&
    url.href.startsWith(PUBLIC_SCENE_MEDIA_PREFIX) &&
    url.search === '' &&
    url.hash === '' &&
    url.username === '' &&
    url.password === '' &&
    !url.pathname.includes('..')
  );
};

/** One scene as the signed-out page shows it: what its tile needs, no more. */
export interface IPublicScene {
  authorId: string;
  sceneId: string;
  version: number;
  names: TLocalizedName;
  /** Whether a clip is there to play over the poster. */
  hasClip: boolean;
}
