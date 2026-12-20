import { capabilitiesFor } from '../../../common/platformCapabilities';
import { isLiveFigure } from '../../../common/helpGuide';
import helpChaptersFor from '../../../common/helpPlatformText';
import { translate } from '../../../common/i18n';
import { setWordingPlatform } from '../../../common/i18n/macWording';

describe('platform-specific engine choices and help', () => {
  it('offers the built-in engine on Mac and APO on Windows', () => {
    expect(capabilitiesFor('darwin')).toEqual({
      apoConfig: false,
      builtInEngine: true,
      micRacks: false,
      wallpapersApp: false,
      graphicsMemory: false,
      drawnTrayMenu: true,
    });
    expect(capabilitiesFor('win32')).toEqual({
      apoConfig: true,
      builtInEngine: false,
      micRacks: true,
      wallpapersApp: true,
      graphicsMemory: true,
      drawnTrayMenu: true,
    });
    expect(capabilitiesFor('linux')).toEqual({
      apoConfig: false,
      builtInEngine: false,
      micRacks: false,
      wallpapersApp: false,
      graphicsMemory: false,
      drawnTrayMenu: false,
    });
  });

  it('does not let a caller change another window’s capabilities', () => {
    const changed = capabilitiesFor('darwin');
    changed.builtInEngine = false;
    expect(capabilitiesFor('darwin').builtInEngine).toBe(true);
  });

  it('removes Windows installation instructions only from the Mac guide', () => {
    expect(helpChaptersFor(true).map(({ id }) => id)).not.toContain('engine');
    expect(helpChaptersFor(false).map(({ id }) => id)).toContain('engine');
  });

  it('leaves the Mic tab out of the Mac guide and counts the tabs left', () => {
    const header = (isMac: boolean) =>
      helpChaptersFor(isMac)
        .flatMap(({ figures }) => figures)
        .filter(isLiveFigure)
        .find((figure) => figure.live === 'header-left');
    const places = (isMac: boolean) =>
      (header(isMac)?.controls ?? []).flatMap(
        ({ target }) => /nth-of-type(\(\d+\))$/.exec(target)?.[1] ?? [],
      );
    expect(places(false)).toEqual(['(1)', '(2)', '(3)', '(4)', '(5)']);
    expect(places(true)).toEqual(['(1)', '(2)', '(3)', '(4)']);
    const texts = header(true)?.controls?.map(({ text }) => text) ?? [];
    expect(texts).not.toContain('help.window.mic');
  });

  it('points at no effects of an output’s own in the Mac guide', () => {
    const callouts = (isMac: boolean) =>
      helpChaptersFor(isMac)
        .flatMap(({ figures }) => figures)
        .filter(isLiveFigure)
        .flatMap(({ controls }) => controls ?? [])
        .map(({ text }) => text);
    expect(callouts(false)).toEqual(
      expect.arrayContaining(['help.profiles.own', 'help.profiles.spatial']),
    );
    expect(callouts(true)).not.toContain('help.profiles.own');
    expect(callouts(true)).not.toContain('help.profiles.spatial');
    // The card's other callouts stay.
    expect(callouts(true)).toContain('help.profiles.output');
  });

  it('says a Mac’s own words on a Mac, and only there', () => {
    expect(translate('en', 'library.reveal')).toBe('Show in Explorer');
    setWordingPlatform('darwin');
    expect(translate('en', 'library.reveal')).toBe('Show in Finder');
    // A line with no Mac wording is the one everybody reads.
    expect(translate('en', 'help.menu')).toBe('Help');
    setWordingPlatform('win32');
    expect(translate('en', 'library.reveal')).toBe('Show in Explorer');
  });
});
