/** @jest-environment node */
import isGameProgramEligible from 'common/gamePrograms';
import { isMacApp } from 'common/gameProgramsMac';
import { macGameIconSource, parseInstalledGames } from 'main/macGames';

jest.mock('electron', () => ({ app: { isPackaged: false } }));

describe('the games a Mac has', () => {
  it('reads the watcher’s list of applications that are games', () => {
    expect(
      parseInstalledGames(
        'game\tRetroArch\t/Applications/RetroArch.app\nlisted\ngame\t\t\n',
      ),
    ).toEqual([
      {
        name: 'RetroArch',
        path: '/Applications/RetroArch.app',
        source: 'file',
      },
    ]);
  });

  it('takes an application as its own icon', () => {
    expect(isMacApp('/Applications/Ryujinx.app')).toBe(true);
    expect(isMacApp('/Applications/Ryujinx')).toBe(false);
    expect(macGameIconSource('/Applications/Ryujinx.app')).toBe(
      '/Applications/Ryujinx.app',
    );
  });

  it('offers no part of macOS and no store as a game', () => {
    const offered = (path: string) =>
      isGameProgramEligible({ path, name: 'x' });
    expect(offered('/Applications/RetroArch.app')).toBe(true);
    expect(offered('/Applications/Steam.app')).toBe(false);
    expect(offered('/System/Library/CoreServices/Finder.app')).toBe(false);
  });
});
