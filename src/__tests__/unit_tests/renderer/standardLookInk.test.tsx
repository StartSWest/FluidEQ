/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The look picker's standard looks are drawn in the colours the window takes
 * once one is picked, never in the scene's that lends the window its colours
 * now (Ivan, 2026-11-29: "fix standard looks colour showing in the current
 * scene colour instead of the current app colour"). Measured the way the
 * window is: `SceneTint` and `RainbowSource` paint the root under a scene,
 * the scope the picker draws in is taken, a standard look is picked, and
 * every colour the root then carries - and every colour role a shipped
 * still lays on its plate - must be the scope's. Each case keeps its
 * control: under the scene the window's accent is not the scope's.
 */

import type * as TestingLibrary from '@testing-library/react';
import type { ReactElement } from 'react';
import {
  SCENE_SKY_MEASUREMENT,
  type ISceneColour,
  type ISceneSky,
} from 'renderer/utils/sceneTint';
import type { IWindowInkScope } from 'renderer/utils/windowInkScope';

let mockLookId = 'premium:forest';
/**
 * Whether the scene names the colours it lends, as most Plus scenes do:
 * then it lends the stops too (`RainbowSource`), a pink-to-violet run, where
 * a scene measured from its picture leaves the stops the window's own.
 */
let mockNamed = false;

jest.mock('renderer/utils/graphStyle', () => ({
  useSelectedLookId: () => mockLookId,
  useSceneLook: () => undefined,
}));
jest.mock('renderer/utils/scenePacks', () => ({
  useUsableScenes: () => [
    {
      id: 'forest',
      lookId: 'premium:forest',
      version: 1,
      swatch: ['#1a0500', '#ff6a00', '#ffd000'],
      ...(mockNamed
        ? {
            windowColours: {
              surface: '#1c0f2e',
              accent: '#c45cff',
              glow: '#ff5ca8',
            },
          }
        : {}),
    },
  ],
}));
jest.mock('renderer/utils/memberScenes', () => ({
  useUsableMemberScenes: () => [],
}));
// The scene's sky is remembered already; nothing is drawn to measure it.
jest.mock('renderer/graph/sceneSky', () => ({
  measureSceneSky: () => Promise.resolve(undefined),
  measureStudioSky: () => Promise.resolve(undefined),
  sceneSkyVersion: (_lookId: string, version: string) => version,
}));

const colour = (hue: number): ISceneColour => ({
  lightness: 0.7,
  chroma: 0.16,
  hue,
  share: 0.05,
});

/** A scene measured in purples and pinks, far from Lagoon's cyan. */
const PURPLE: ISceneSky = {
  ...colour(310),
  accent: colour(310),
  active: colour(350),
  palette: [310, 350].map(colour),
};

interface IMeasured {
  /** The scope under the scene, and the root's accent there. */
  scope: IWindowInkScope | undefined;
  sceneAccent: string;
  /** Once a standard look is picked: the root's tokens and stops. */
  picked: Record<string, string>;
  pickedStops: readonly string[];
  /** The stops under the scene. */
  sceneStops: readonly string[];
  /** Under a standard look the picker needs no scope. */
  scopeAfter: IWindowInkScope | undefined;
  /** The shipped still's colour roles: from the scope, and from the root. */
  scopedRoles: Readonly<Record<string, string>>;
  pickedRoles: Readonly<Record<string, string>>;
}

const measure = (
  settings: Record<string, string>,
  shade: number,
): IMeasured => {
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
  // Colourful mode is on for good in the app (`EuphoriaGlow`).
  document.documentElement.classList.add('is-euphoric');
  window.localStorage.setItem(
    'fluideq.sceneTint.skies',
    JSON.stringify({
      measurement: SCENE_SKY_MEASUREMENT,
      rows: [['premium:forest', '1', PURPLE]],
    }),
  );
  window.localStorage.setItem('fluideq.sceneTintMode', 'tint');
  Object.entries(settings).forEach(([key, value]) =>
    window.localStorage.setItem(key, value),
  );
  mockLookId = 'premium:forest';
  let measured: IMeasured | undefined;
  jest.isolateModules(() => {
    /* eslint-disable global-require -- fresh stores for each launch */
    const library: typeof TestingLibrary = require('@testing-library/react/pure');
    const SceneTint: () => ReactElement | null =
      require('renderer/components/SceneTint').default;
    const RainbowSource: () => ReactElement | null =
      require('renderer/components/RainbowSource').default;
    const { useStandardLookInk } = require('renderer/graph/standardLookInk');
    const { setThemeShade } = require('renderer/utils/theme');
    const { getRainbowStops } = require('renderer/utils/rainbowPalette');
    const shipped = require('renderer/graph/lookStills/shippedStill');
    const roles = require('renderer/graph/lookStills/stillRoles');
    /* eslint-enable global-require */
    setThemeShade(shade);
    const scopes: Array<IWindowInkScope | undefined> = [];
    const Probe = () => {
      scopes.push(useStandardLookInk());
      return null;
    };
    const Stage = () => (
      <>
        <SceneTint />
        <RainbowSource />
        <Probe />
      </>
    );
    const view = library.render(<Stage />);
    const root = document.documentElement.style;
    const scope = scopes[scopes.length - 1];
    const sceneAccent = root.getPropertyValue('--accent').trim();
    const sceneStops = getRainbowStops();
    const scopedRoles = scope ? shipped.stillWindowIn(scope).roles : {};

    mockLookId = 'look:signal';
    view.rerender(<Stage />);
    const picked: Record<string, string> = {};
    Object.keys(scope?.tokens ?? {}).forEach((token) => {
      const value = root.getPropertyValue(token).trim();
      if (value) {
        picked[token] = value;
      }
    });
    measured = {
      scope,
      sceneAccent,
      picked,
      pickedStops: getRainbowStops(),
      sceneStops,
      scopeAfter: scopes[scopes.length - 1],
      scopedRoles,
      pickedRoles: roles.readStillRoles(roles.stillColours()),
    };
    library.cleanup();
  });
  window.localStorage.clear();
  document.documentElement.removeAttribute('style');
  if (!measured) {
    throw new Error('nothing measured');
  }
  return measured;
};

const WINDOWS: Array<[string, Record<string, string>, number]> = [
  ['dark, Lagoon and the default second colour', {}, 50],
  ['the white window', {}, 95],
  ['a hue chosen on the Tint', { 'fluideq.windowTint': '40' }, 50],
  [
    'a colour picked whole with one colour asked for',
    {
      'fluideq.windowTint': '140',
      'fluideq.windowTintColour': '#33cc66',
      'fluideq.windowTintSecondary': 'none',
    },
    60,
  ],
];

/** Every window, under a scene measured and under one naming its colours. */
const CASES = WINDOWS.flatMap(([name, settings, shade]) => [
  [`${name}, a measured scene`, settings, shade, false] as const,
  [`${name}, a scene naming its colours`, settings, shade, true] as const,
]);

describe('the look picker’s standard looks under a scene', () => {
  it.each(CASES)(
    'are drawn in the colours the window takes once one is picked: %s',
    (_name, settings, shade, named) => {
      mockNamed = named;
      const result = measure(settings, shade);
      // CONTROL: a scene naming its colours lends its own stops, which a
      // tile drawn in the window's colours as they are would show; a
      // measured one leaves them the window's own.
      const stopsLent =
        result.sceneStops.join(',') !== result.pickedStops.join(',');
      expect(stopsLent).toBe(named);
      const { scope } = result;
      if (!scope) {
        throw new Error('no scope under a scene');
      }
      // CONTROL: under the scene the window wears the scene's accent.
      expect(result.sceneAccent).not.toBe('');
      expect(result.sceneAccent).not.toBe(scope.tokens['--accent']);

      // Every colour the window wears once the look is picked is the
      // scope's, and so are its stops.
      expect(Object.keys(result.picked).length).toBeGreaterThan(20);
      Object.entries(result.picked).forEach(([token, value]) => {
        expect([token, scope.tokens[token]]).toEqual([token, value]);
      });
      expect(scope.stops).toEqual(result.pickedStops);

      // And a shipped still is laid in exactly those colours.
      expect(result.scopedRoles).toEqual(result.pickedRoles);
      expect(result.scopedRoles.accent).toBeDefined();

      // Picked, the window already wears them: no scope is needed.
      expect(result.scopeAfter).toBeUndefined();
    },
  );
});
