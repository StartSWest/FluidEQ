/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The amp chooses its ink from the ground its words really stand on (Ivan,
 * 2026-12-11: "fix amp ui text smart detection it needs to be able to detect
 * scenes and transparent to choose white instead"): the pane's colour at the
 * share Transparency leaves it, over the scene. It was chosen from the
 * Brightness alone, and a white window at Transparency 80 over a night sky
 * wrote dark words on dark grey glass.
 *
 * Held here: the rule (`ampGround.ts`), the painter that wears it
 * (`holdWindowDark`), and the places the stylesheet answers it. jsdom paints
 * nothing, so the sheet is held by its compiled shape.
 */

import '@testing-library/jest-dom';
import {
  createAmpGroundFollower,
  GROUND_READS_WELL,
  groundSide,
  INK_ON_DARK,
  INK_ON_LIGHT,
  paneGround,
  readsWorst,
  type IAmpGroundInput,
  type IAmpPicture,
} from '../../../../renderer/player/ampGround';
import { contrast } from '../../../../renderer/utils/oklab';
import { lumOf, rgbOf } from '../../../../renderer/utils/themeInk';
import {
  DARK_END_SHADE,
  themeInkTokens,
} from '../../../../renderer/utils/themeShade';
import { compileStylesheet, styleRules } from '../../../utils/stylesheetRules';

const WHITE = rgbOf('#ffffff');
/** A night sky, a daylit snowfield: mean relative luminance. */
const NIGHT = 0.03;
const SNOW = 0.7;

/** One brightness top to foot. */
const all = (picture: number): IAmpPicture => ({
  keys: picture,
  decks: picture,
  words: picture,
});

const input = (over: Partial<IAmpGroundInput> = {}): IAmpGroundInput => ({
  identity: 'premium:aurora@3',
  tint: WHITE,
  veil: 0.2,
  isFolded: false,
  prior: NIGHT,
  ...over,
});

/** One ground under both inks. */
const on = (ground: number) => ({ dark: [ground], light: [ground] });

describe('the ground under the amp’s panes', () => {
  it('is a dark grey under a fifth of white over a night sky, where the dark ink does not read', () => {
    // His window: Brightness 100, Transparency 80.
    const glass = paneGround(WHITE, 0.2, NIGHT);
    expect(contrast(INK_ON_LIGHT, glass)).toBeLessThan(3);
    expect(contrast(INK_ON_DARK, glass)).toBeGreaterThan(5);
    expect(groundSide(on(glass))).toBe('dark');
    // CONTROL: the same sky under half of white is a light grey.
    const half = paneGround(WHITE, 0.5, NIGHT);
    expect(contrast(INK_ON_LIGHT, half)).toBeGreaterThan(GROUND_READS_WELL);
    expect(groundSide(on(half))).toBe('light');
  });

  it('is the pane’s own colour when the pane is solid, whatever is behind', () => {
    expect(paneGround(WHITE, 1, NIGHT)).toBeCloseTo(1, 5);
    expect(paneGround(WHITE, 1, SNOW)).toBeCloseTo(1, 5);
    expect(groundSide(on(paneGround(WHITE, 1, NIGHT)))).toBe('light');
  });

  it('stays light over a bright scene, however thin the pane', () => {
    expect(groundSide(on(paneGround(WHITE, 0.2, SNOW)))).toBe('light');
  });

  it('is darker under a shade, by the shade', () => {
    expect(paneGround(WHITE, 0.2, SNOW, 0.3)).toBeLessThan(
      paneGround(WHITE, 0.2, SNOW),
    );
    expect(paneGround(WHITE, 0.2, SNOW, 1)).toBeCloseTo(
      paneGround(WHITE, 0.2, 0),
      5,
    );
  });

  it('measures with the two inks the window really writes in', () => {
    const dark = lumOf(rgbOf(themeInkTokens(100)['--text-primary']));
    const light = lumOf(
      rgbOf(themeInkTokens(DARK_END_SHADE)['--text-primary']),
    );
    expect(Math.abs(INK_ON_LIGHT - dark)).toBeLessThan(0.01);
    expect(Math.abs(INK_ON_DARK - light)).toBeLessThan(0.05);
  });
});

describe('the side the amp takes', () => {
  it('stays the Brightness’s own while its dark ink reads well, even where light ink would read better', () => {
    // The folded line: a thick white floor over a night sky is a mid grey
    // the dark ink reads on at 5:1, and a black floor would give white 14:1.
    const grounds = { dark: [0.02], light: [0.26] };
    expect(readsWorst(INK_ON_LIGHT, grounds.light)).toBeGreaterThan(
      GROUND_READS_WELL,
    );
    expect(readsWorst(INK_ON_DARK, grounds.dark)).toBeGreaterThan(10);
    expect(groundSide(grounds)).toBe('light');
  });

  it('takes the dark side where the dark ink does not read and the light ink reads better', () => {
    expect(groundSide(on(0.1))).toBe('dark');
  });

  it('goes by the worst place of each side, not by the mean', () => {
    // A sky over a dark ground: the keys stand on a light grey, the decks on
    // a dark one. White would be 2.7:1 on the keys; the dark ink is 3.4:1 at
    // its worst, on the decks. Neither reads well, and dark is less bad.
    const grounds = { dark: [0.3, 0.1], light: [0.3, 0.16] };
    expect(readsWorst(INK_ON_LIGHT, grounds.light)).toBeLessThan(
      GROUND_READS_WELL,
    );
    expect(readsWorst(INK_ON_DARK, grounds.dark)).toBeLessThan(
      readsWorst(INK_ON_LIGHT, grounds.light),
    );
    expect(groundSide(grounds)).toBe('light');
    // CONTROL: the decks alone are the dark side's; the keys decided.
    expect(groundSide({ dark: [0.1], light: [0.16] })).toBe('dark');
  });

  it('keeps its side across the band, and leaves it past either end', () => {
    // Inside: the dark ink between 3.5:1 and 4.5:1.
    expect(groundSide(on(0.19), 'dark')).toBe('dark');
    expect(groundSide(on(0.19), 'light')).toBe('light');
    // With no side yet, by which ink reads better.
    expect(groundSide(on(0.18))).toBe('dark');
    expect(groundSide(on(0.2))).toBe('light');
    // Past it.
    expect(groundSide(on(0.24), 'dark')).toBe('light');
    expect(groundSide(on(0.15), 'light')).toBe('dark');
  });
});

describe('following the amp’s grounds', () => {
  it('is decided the moment the amp is set, before any reading', () => {
    const follower = createAmpGroundFollower();
    expect(follower.get()).toBeUndefined();
    follower.set(input());
    expect(follower.get()).toEqual({ panes: 'dark', words: 'dark' });
    // CONTROL: a scene last measured bright starts on the other side.
    follower.set(input({ identity: 'premium:alpine@2', prior: SNOW }));
    expect(follower.get()).toEqual({ panes: 'light', words: 'light' });
    // And one never measured is taken for a night sky.
    follower.set(input({ identity: 'member:new@1', prior: undefined }));
    expect(follower.get()).toEqual({ panes: 'dark', words: 'dark' });
    follower.set(undefined);
    expect(follower.get()).toBeUndefined();
  });

  it('follows Transparency at once, and a solid pane is the window’s own side', () => {
    const follower = createAmpGroundFollower();
    follower.set(input({ veil: 0.2 }));
    expect(follower.get()?.panes).toBe('dark');
    follower.set(input({ veil: 1 }));
    expect(follower.get()?.panes).toBe('light');
    // The song's words are on the picture itself, which no pane covers.
    expect(follower.get()?.words).toBe('dark');
  });

  it('does not turn on one flash, and turns when the picture really changes', () => {
    const follower = createAmpGroundFollower();
    const heard = jest.fn();
    follower.subscribe(heard);
    follower.set(input());
    follower.hear(all(NIGHT));
    heard.mockClear();
    // A white flash on one frame, then night again.
    follower.hear(all(1));
    follower.hear(all(NIGHT));
    expect(follower.get()).toEqual({ panes: 'dark', words: 'dark' });
    expect(heard).not.toHaveBeenCalled();
    // CONTROL: the camera turned to a daylit snowfield for good.
    for (let reading = 0; reading < 40; reading += 1) {
      follower.hear(all(SNOW));
    }
    expect(follower.get()).toEqual({ panes: 'light', words: 'light' });
    // Told once per ground that turned, never once per reading.
    expect(heard.mock.calls.length).toBeLessThanOrEqual(2);
  });

  it.each([
    ['from the dark side', NIGHT],
    ['from the light side', SNOW],
  ])(
    'never flips back and forth on a picture pulsing with the beat, %s',
    (_, start) => {
      const follower = createAmpGroundFollower();
      // A picture hovering on the line: under a fifth of white the dark ink
      // reads well on one beat and does not on the next.
      const low = 0.08;
      const high = 0.2;
      expect(contrast(INK_ON_LIGHT, paneGround(WHITE, 0.2, low))).toBeLessThan(
        GROUND_READS_WELL,
      );
      expect(
        contrast(INK_ON_LIGHT, paneGround(WHITE, 0.2, high)),
      ).toBeGreaterThan(GROUND_READS_WELL);
      follower.set(input({ prior: start }));
      const heard = jest.fn();
      follower.subscribe(heard);
      const sides: string[] = [];
      for (let beat = 0; beat < 400; beat += 1) {
        follower.hear(all(beat % 2 === 0 ? low : high));
        sides.push(follower.get()?.panes ?? '');
      }
      // It may cross once on the way to where the picture really is, and
      // then it stays.
      const turns = sides.filter(
        (side, at) => at > 0 && side !== sides[at - 1],
      );
      expect(turns.length).toBeLessThanOrEqual(1);
      expect(new Set(sides.slice(200)).size).toBe(1);
    },
  );

  it('reads the keys apart from the decks', () => {
    // A sky behind the transport and a dark ground under it, through a
    // fifth of white: white ink would sink into the keys' glass.
    const follower = createAmpGroundFollower();
    follower.set(input({ prior: undefined }));
    follower.hear({ keys: 0.22, decks: 0.05, words: 0.22 });
    expect(follower.get()?.panes).toBe('light');
    // CONTROL: the same dark ground top to foot is the dark side's.
    const even = createAmpGroundFollower();
    even.set(input({ prior: undefined }));
    even.hear(all(0.05));
    expect(even.get()?.panes).toBe('dark');
  });

  it('lets the first reading decide with no side to keep, when the start was a guess', () => {
    // Just inside the band: by itself the light side, and the dark side for
    // a ground that was dark already.
    const reading = all(0.108);
    const guessed = createAmpGroundFollower();
    guessed.set(input({ prior: undefined }));
    expect(guessed.get()?.panes).toBe('dark');
    guessed.hear(reading);
    expect(guessed.get()?.panes).toBe('light');
    // CONTROL: a scene measured dark keeps its side on the same reading.
    const measured = createAmpGroundFollower();
    measured.set(input({ prior: NIGHT }));
    measured.hear(reading);
    expect(measured.get()?.panes).toBe('dark');
  });

  it('starts a new scene from its own picture, with no side carried over', () => {
    const follower = createAmpGroundFollower();
    follower.set(input());
    for (let reading = 0; reading < 40; reading += 1) {
      follower.hear(all(SNOW));
    }
    expect(follower.get()?.panes).toBe('light');
    follower.set(input({ identity: 'premium:nebula@1', prior: NIGHT }));
    expect(follower.get()).toEqual({ panes: 'dark', words: 'dark' });
  });

  it('reads the folded line through its own floor', () => {
    // The line's floor is thick where the open amp's glass is thin: over
    // the same night sky the open amp is the dark side's and the line is
    // still the Brightness's own.
    const open = createAmpGroundFollower();
    open.set(input());
    expect(open.get()).toEqual({ panes: 'dark', words: 'dark' });
    const folded = createAmpGroundFollower();
    folded.set(input({ isFolded: true }));
    expect(folded.get()).toEqual({ panes: 'light', words: 'light' });
  });

  it('ignores a reading that is not a number', () => {
    const follower = createAmpGroundFollower();
    follower.set(input());
    follower.hear({ keys: Number.NaN, decks: SNOW, words: SNOW });
    expect(follower.get()).toEqual({ panes: 'dark', words: 'dark' });
  });
});

describe('the window held on its dark side', () => {
  type TTheme = typeof import('../../../../renderer/utils/theme');
  type TStore = typeof import('../../../../renderer/utils/sceneTintStore');
  const root = document.documentElement;

  const load = (brightness: number) => {
    window.localStorage.setItem('fluideq.themeScale', '2');
    window.localStorage.setItem('fluideq.theme', String(brightness));
    let theme: TTheme | undefined;
    let store: TStore | undefined;
    jest.isolateModules(() => {
      /* eslint-disable global-require */
      theme = require('../../../../renderer/utils/theme');
      store = require('../../../../renderer/utils/sceneTintStore');
      /* eslint-enable global-require */
    });
    if (!theme || !store) {
      throw new Error('the painter did not load');
    }
    return { theme, store };
  };

  const lum = (colour: string) => lumOf(rgbOf(colour));

  afterEach(() => {
    root.removeAttribute('data-window-ink');
    root.removeAttribute('style');
    window.localStorage.clear();
  });

  it('wears light ink on dark plates at Brightness 100, and keeps the glass white', () => {
    const { store } = load(100);
    // CONTROL: the white window as the Brightness alone paints it.
    expect(root).toHaveAttribute('data-window-ink', 'dark');
    store.holdWindowDark(true);
    expect(root).not.toHaveAttribute('data-window-ink');
    expect(lum(root.style.getPropertyValue('--text-primary'))).toBeGreaterThan(
      0.7,
    );
    expect(lum(root.style.getPropertyValue('--surface-base'))).toBeLessThan(
      0.2,
    );
    expect(lum(root.style.getPropertyValue('--surface-menu-top'))).toBeLessThan(
      0.3,
    );
    // The panes' own colour is still the Brightness's.
    expect(root.style.getPropertyValue('--own-surface-panel')).toBe('#ffffff');
    // And let go, the window is its Brightness's again, with nothing left.
    store.holdWindowDark(false);
    expect(root).toHaveAttribute('data-window-ink', 'dark');
    expect(root.style.getPropertyValue('--own-surface-panel')).toBe('');
    expect(root.style.getPropertyValue('--text-primary')).toBe('');
    expect(root.style.getPropertyValue('--surface-base')).toBe('');
  });

  it('leaves the Brightness itself alone', () => {
    const { theme, store } = load(100);
    store.holdWindowDark(true);
    expect(theme.getThemeShade()).toBe(100);
    expect(root).toHaveAttribute('data-theme-shade', '100');
    store.holdWindowDark(false);
  });

  it('changes nothing on a window already dark', () => {
    const { store } = load(40);
    const before = root.getAttribute('style');
    store.holdWindowDark(true);
    expect(root.getAttribute('style')).toBe(before);
    expect(root).not.toHaveAttribute('data-window-ink');
    expect(root.style.getPropertyValue('--own-surface-panel')).toBe('');
    store.holdWindowDark(false);
  });
});

describe('the amp’s sheet', () => {
  const rules = styleRules(compileStylesheet('MiniPlayer.scss'));

  it('keeps the glass the Brightness’s own colour while the window is held dark', () => {
    const glass = rules.filter(
      (rule) =>
        rule.selectors.includes('.mini-player.is-backdrop') &&
        rule.declarations.has('--player-pane'),
    );
    expect(glass).toHaveLength(1);
    expect(glass[0].declarations.get('--player-pane')).toContain(
      'var(--own-surface-panel, var(--surface-panel)) var(--backdrop-veil)',
    );
  });

  it('stands the song’s words light on a band of shade over a dark picture, on a white window', () => {
    const words =
      ':root[data-window-ink=dark] .mini-player[data-words-ground=dark]';
    const own = rules.find((rule) => rule.selectors.includes(words));
    expect(own?.declarations.get('--player-scrim')).toBe('#000000');
    expect(own?.declarations.get('--player-words-shade')).toBe('#000000');
    const ink = rules.find((rule) =>
      rule.selectors.includes(`${words} .player-hero__words`),
    );
    expect(ink?.declarations.has('--player-text')).toBe(true);
    expect(ink?.declarations.has('--player-text-muted')).toBe(true);
    // No shadow came with the light ink.
    expect(
      rules.some(
        (rule) =>
          rule.selectors.some((selector) => selector.startsWith(words)) &&
          rule.declarations.has('text-shadow'),
      ),
    ).toBe(false);
  });

  it('lays no shade under the glass while the window writes in dark ink', () => {
    // The black that holds the picture down under the sound and the queue
    // is the light ink's: under dark ink it only took the ground away.
    const shade = rules.filter(
      (rule) =>
        rule.selectors.some(
          (selector) =>
            selector.startsWith(':root[data-window-ink=dark]') &&
            selector.includes('.mini-player.is-backdrop') &&
            selector.endsWith('.player-stage::after'),
        ) && rule.declarations.has('background'),
    );
    expect(shade).toHaveLength(1);
    expect(shade[0].declarations.get('background')).toBe('none');
  });

  it('leaves the sound row’s tabs their underline on a white window', () => {
    const named = (selector: string) =>
      selector.includes('data-window-ink') &&
      (selector.includes('.player-sound__head') ||
        selector.includes('.player-sound__tabs'));
    // The amp's sheet has no rule of its own for the row on a white window:
    // a raised key there was a few pixels off the underlined tab, and the
    // row moved when the amp's ink turned.
    expect(rules.some((rule) => rule.selectors.some(named))).toBe(false);
    // And the page's raised keys leave the amp's tabs out.
    const page = styleRules(compileStylesheet('EqLayers.scss'));
    const keys = page.filter((rule) =>
      rule.selectors.some(
        (selector) =>
          selector.includes('data-window-ink') &&
          selector.includes('.eq-layer-tabs__tab'),
      ),
    );
    // CONTROL: the page still has them.
    expect(keys.length).toBeGreaterThan(2);
    keys.forEach((rule) => {
      rule.selectors.forEach((selector) => {
        expect(selector).toContain(
          ':where(.eq-layer-tabs__list:not(.player-sound__tabs))',
        );
      });
    });
  });

  it('writes the lit AUTO in Play’s ink, and the lit Auto EQ key in the row’s', () => {
    const colourOf = (ends: string) =>
      rules
        .filter(
          (rule) =>
            rule.selectors.some((selector) => selector.endsWith(ends)) &&
            rule.declarations.has('color'),
        )
        .map((rule) => rule.declarations.get('color'));
    expect(
      colourOf('.tone-knob:has(.player-tone__auto.is-on) .knob-readout__unit'),
    ).toEqual(['var(--player-play-ink)']);
    // Under a theme, the lit key wears the theme's "on" ink (2cb2f5e5d); with
    // none, the row's own, as before.
    expect(
      colourOf('.eq-auto .button.small.eq-mode__main:not(.subtle)'),
    ).toEqual(['var(--dress-on-ink, var(--player-text))']);
  });
});
