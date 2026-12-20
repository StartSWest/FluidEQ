/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  LAUNCHER_MARK,
  launcherIconPaths,
  setLinuxLauncherIcon,
  tintedLauncher,
  type ILauncherIconPaths,
} from 'main/linux/linuxLauncherIcon';

const INSTALLED = [
  '[Desktop Entry]',
  'Name=FluidEQ',
  'Exec=/opt/FluidEQ/FluidEQ %U',
  'Terminal=false',
  'Type=Application',
  'Icon=FluidEQ',
  'StartupWMClass=fluideq-app',
  'Categories=AudioVideo;',
  '',
].join('\n');

describe('the launcher the dock reads its icon from', () => {
  it('is the installed one with the drawn icon, hidden once FluidEQ is gone, and marked ours', () => {
    const lines = tintedLauncher(
      INSTALLED,
      '/data/launcher-icon-ab.png',
    )?.split('\n');
    expect(lines).toContain('Icon=/data/launcher-icon-ab.png');
    expect(lines).toContain('TryExec=/opt/FluidEQ/FluidEQ');
    expect(lines).toContain(LAUNCHER_MARK);
    // Everything else as it was installed: it starts the same program.
    expect(lines).toContain('Exec=/opt/FluidEQ/FluidEQ %U');
    expect(lines).toContain('StartupWMClass=fluideq-app');
    expect(lines?.filter((line) => line.startsWith('Icon='))).toHaveLength(1);
  });

  it('reads a quoted program, and names none it cannot find on disk by path', () => {
    expect(
      tintedLauncher(
        INSTALLED.replace(
          'Exec=/opt/FluidEQ/FluidEQ %U',
          'Exec="/opt/Fluid EQ/FluidEQ" %U',
        ),
        '/i.png',
      ),
    ).toContain('TryExec=/opt/Fluid EQ/FluidEQ\n');
    expect(
      tintedLauncher(
        INSTALLED.replace('/opt/FluidEQ/FluidEQ', 'fluideq'),
        '/i',
      ),
    ).not.toContain('TryExec=');
  });

  it('dresses nothing that is not a launcher with an icon', () => {
    expect(tintedLauncher('Name=FluidEQ\nIcon=FluidEQ\n', '/i.png')).toBe(
      undefined,
    );
    expect(
      tintedLauncher(INSTALLED.replace('Icon=FluidEQ\n', ''), '/i.png'),
    ).toBe(undefined);
  });

  it('is looked for where the desktop looks', () => {
    expect(launcherIconPaths('/data', {}, '/home/u').own).toBe(
      '/home/u/.local/share/applications/fluideq-app.desktop',
    );
    expect(
      launcherIconPaths('/data', { XDG_DATA_HOME: '/x/share' }, '/home/u').own,
    ).toBe('/x/share/applications/fluideq-app.desktop');
    // A relative XDG_DATA_HOME is not one, by the specification.
    expect(
      launcherIconPaths('/data', { XDG_DATA_HOME: 'share' }, '/home/u').own,
    ).toBe('/home/u/.local/share/applications/fluideq-app.desktop');
  });
});

describe('tinting the dock icon', () => {
  let folder: string;
  let paths: ILauncherIconPaths;
  const icons = () =>
    fs.readdirSync(paths.iconDir).filter((name) => name.endsWith('.png'));

  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-launcher-'));
    paths = {
      installed: path.join(folder, 'system', 'fluideq-app.desktop'),
      own: path.join(folder, 'home', 'applications', 'fluideq-app.desktop'),
      iconDir: path.join(folder, 'data'),
    };
    fs.mkdirSync(path.dirname(paths.installed), { recursive: true });
    fs.mkdirSync(paths.iconDir, { recursive: true });
    fs.writeFileSync(paths.installed, INSTALLED);
  });

  afterEach(() => fs.rmSync(folder, { recursive: true, force: true }));

  it('writes the icon and a launcher of the user’s that names it', async () => {
    await setLinuxLauncherIcon(Buffer.from('first tint'), paths);
    const [icon] = icons();
    expect(icon).toMatch(/^launcher-icon-[0-9a-f]{12}\.png$/);
    const own = fs.readFileSync(paths.own, 'utf8');
    expect(own).toContain(`Icon=${path.join(paths.iconDir, icon)}`);
    expect(own).toContain(LAUNCHER_MARK);
    expect(fs.existsSync(`${paths.own}.tmp`)).toBe(false);
  });

  it('gives a new tint a new file and forgets the old one', async () => {
    await setLinuxLauncherIcon(Buffer.from('first tint'), paths);
    const [first] = icons();
    await setLinuxLauncherIcon(Buffer.from('second tint'), paths);
    expect(icons()).toHaveLength(1);
    expect(icons()[0]).not.toBe(first);
    expect(fs.readFileSync(paths.own, 'utf8')).toContain(icons()[0]);
  });

  it('puts the installed icon back by taking its own launcher away', async () => {
    await setLinuxLauncherIcon(Buffer.from('first tint'), paths);
    await setLinuxLauncherIcon(undefined, paths);
    expect(fs.existsSync(paths.own)).toBe(false);
    expect(icons()).toEqual([]);
    // The installed launcher is never touched.
    expect(fs.readFileSync(paths.installed, 'utf8')).toBe(INSTALLED);
  });

  it('never changes or deletes a launcher the user wrote', async () => {
    fs.mkdirSync(path.dirname(paths.own), { recursive: true });
    const theirs = INSTALLED.replace('Icon=FluidEQ', 'Icon=my-own');
    fs.writeFileSync(paths.own, theirs);
    await setLinuxLauncherIcon(Buffer.from('a tint'), paths);
    expect(fs.readFileSync(paths.own, 'utf8')).toBe(theirs);
    expect(icons()).toEqual([]);
    await setLinuxLauncherIcon(undefined, paths);
    expect(fs.readFileSync(paths.own, 'utf8')).toBe(theirs);
  });

  it('does nothing where no launcher was installed', async () => {
    // An AppImage, or a copy run from its sources.
    fs.rmSync(paths.installed);
    await setLinuxLauncherIcon(Buffer.from('a tint'), paths);
    expect(fs.existsSync(paths.own)).toBe(false);
    expect(icons()).toEqual([]);
  });
});
