/* FluidEQ — GPL-3.0-or-later */
import { createHash } from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';

/**
 * "TINT APP ICON" IN THE DOCK. GNOME's dock does not show a window's own
 * icon: it shows the icon of the launcher the window belongs to, and it
 * reads that when the app is started. Nothing a running app sets reaches it
 * (tried on GNOME 50, 2026-12-19: the window's icon, the user's icon theme
 * and a changed launcher all left the icon of the running FluidEQ as it
 * was), and a launcher of the user's own, read at the next start, does.
 *
 * So the drawn icon is kept as a file, and a launcher of the same name in
 * the user's own applications folder, which the desktop reads before the
 * installed one, names it. It is the installed launcher line for line with
 * the icon changed, so it starts the same program; `TryExec` hides it should
 * FluidEQ be removed, and a line of ours marks it, so a launcher the user
 * wrote themselves is never taken for ours, changed or deleted.
 *
 * The dock therefore wears the tint from the next time FluidEQ is opened,
 * and the installed icon again after the switch is turned off.
 */

/** The line that says the launcher was written here. */
export const LAUNCHER_MARK = 'X-FluidEQ-Tinted-Icon=true';

const ICON_PREFIX = 'launcher-icon-';

export interface ILauncherIconPaths {
  /** The launcher the package installed. */
  installed: string;
  /** The user's own of the same name, which wins. */
  own: string;
  /** Where the drawn icon is kept. */
  iconDir: string;
}

export const launcherIconPaths = (
  userDataDir: string,
  env: NodeJS.ProcessEnv = process.env,
  home: string = os.homedir(),
): ILauncherIconPaths => {
  const data = env.XDG_DATA_HOME?.startsWith('/')
    ? env.XDG_DATA_HOME
    : path.join(home, '.local', 'share');
  return {
    installed: '/usr/share/applications/fluideq-app.desktop',
    own: path.join(data, 'applications', 'fluideq-app.desktop'),
    iconDir: userDataDir,
  };
};

/** The program an `Exec=` line starts, when it is named by its whole path. */
const programOf = (exec: string): string | undefined => {
  const quoted = /^"((?:[^"\\]|\\.)+)"/.exec(exec);
  const program = quoted ? quoted[1] : exec.split(/\s/)[0];
  return program.startsWith('/') ? program : undefined;
};

/**
 * The installed launcher with its icon replaced by `iconFile`; undefined
 * when it is not a launcher this can dress (no icon line to change).
 */
export const tintedLauncher = (
  installed: string,
  iconFile: string,
): string | undefined => {
  const lines = installed.split('\n');
  const icon = lines.findIndex((line) => line.startsWith('Icon='));
  if (!lines.includes('[Desktop Entry]') || icon < 0) {
    return undefined;
  }
  const exec = lines.find((line) => line.startsWith('Exec='));
  const program = exec ? programOf(exec.slice('Exec='.length)) : undefined;
  const added = [
    `Icon=${iconFile}`,
    ...(program && !lines.some((line) => line.startsWith('TryExec='))
      ? [`TryExec=${program}`]
      : []),
    LAUNCHER_MARK,
  ];
  return [...lines.slice(0, icon), ...added, ...lines.slice(icon + 1)].join(
    '\n',
  );
};

const textOf = async (file: string): Promise<string | undefined> => {
  try {
    return await fs.readFile(file, 'utf8');
  } catch {
    // Not there, or not readable: either way there is nothing to go by.
    return undefined;
  }
};

const whole = async (file: string, bytes: Buffer | string) => {
  const temporary = `${file}.tmp`;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(temporary, bytes);
  await fs.rename(temporary, file);
};

const forgetIcons = async (iconDir: string, keep?: string) => {
  const names = await fs.readdir(iconDir).catch(() => [] as string[]);
  await Promise.all(
    names
      .filter(
        (name) =>
          name.startsWith(ICON_PREFIX) &&
          name.endsWith('.png') &&
          name !== keep,
      )
      .map((name) => fs.rm(path.join(iconDir, name), { force: true })),
  );
};

/**
 * The dock's icon for the next start: `png` drawn in the window's colours,
 * or undefined for the installed one.
 */
export const setLinuxLauncherIcon = async (
  png: Buffer | undefined,
  paths: ILauncherIconPaths,
): Promise<void> => {
  const current = await textOf(paths.own);
  // A launcher the user wrote is theirs, tinted or not.
  if (current !== undefined && !current.includes(LAUNCHER_MARK)) {
    return;
  }
  if (!png) {
    if (current !== undefined) {
      await fs.rm(paths.own, { force: true });
    }
    await forgetIcons(paths.iconDir);
    return;
  }
  const installed = await textOf(paths.installed);
  // An AppImage or a development copy has no installed launcher to dress.
  if (installed === undefined) {
    return;
  }
  // Named by what is in it: the dock keeps a picture by its file's name, and
  // a new tint under an old name would be shown as the old one.
  const name = `${ICON_PREFIX}${createHash('sha256').update(png).digest('hex').slice(0, 12)}.png`;
  const iconFile = path.join(paths.iconDir, name);
  const next = tintedLauncher(installed, iconFile);
  if (next === undefined) {
    return;
  }
  const kept = await fs.stat(iconFile).then(
    () => true,
    () => false,
  );
  if (!kept) {
    await whole(iconFile, png);
  }
  if (next !== current) {
    await whole(paths.own, next);
  }
  await forgetIcons(paths.iconDir, name);
};
