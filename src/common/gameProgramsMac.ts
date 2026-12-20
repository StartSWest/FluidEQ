/* FluidEQ — GPL-3.0-or-later */

/**
 * A Mac application: a folder that macOS, and everybody using one, treats as
 * a single file.
 */
export const isMacApp = (candidate: string): boolean =>
  /\.app\/?$/i.test(candidate);

/**
 * The stores' own windows, and the parts of macOS somebody keeps in front.
 * What is inside `/System/Library` — the Finder, the Dock, the login window —
 * is left out by where it is.
 */
export const MAC_NON_GAME_PROGRAMS: readonly string[] = [
  'finder.app',
  'activity monitor.app',
  'system settings.app',
  'system preferences.app',
  'terminal.app',
  'app store.app',
  'steam.app',
  'steam helper.app',
  'epic games launcher.app',
  'battle.net.app',
  'gog galaxy.app',
  'ea app.app',
  'origin.app',
  'ubisoft connect.app',
  'heroic.app',
];

export const isMacSystemProgram = (path: string): boolean =>
  path.startsWith('/System/Library/');
