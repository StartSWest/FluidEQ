/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { useBackdropVeil } from '../utils/backdropVeil';
import { clamp01 } from '../utils/oklab';
import { stopKeyOf } from '../utils/sceneDayColours';
import { holdWindowDark, useRememberedSceneSky } from '../utils/sceneTintStore';
import { useThemeShade } from '../utils/theme';
import { rgbOf } from '../utils/themeInk';
import { isLightShade, themeShadeTokens } from '../utils/themeShade';
import {
  createAmpGroundFollower,
  type IAmpGround,
  type IAmpPicture,
} from './ampGround';

interface IAmpGroundOptions {
  /** The scene behind the amp's glass, drawn; undefined with none. */
  identity: string | undefined;
  /** Its look, for the colour it was last measured at. */
  lookId: string | undefined;
  isFolded: boolean;
}

interface IAmpGroundState {
  /** The grounds' sides (`ampGround.ts`); undefined with no scene. */
  ground: IAmpGround | undefined;
  /**
   * For the stage's probe: the picture as it plays. Undefined where nothing
   * turns on it, so nothing is read.
   */
  onPicture: ((picture: IAmpPicture) => void) | undefined;
}

/**
 * The amp's grounds, followed (`ampGround.ts`), and the window held on its
 * dark side while the glass is dark (`holdWindowDark`).
 *
 * Everything is settled in layout effects, before the browser paints: the
 * commit that turns the panes to glass - a scene arriving, Transparency
 * moved - is the one whose ink is right, never the frame after it. With the
 * amp gone, or no scene on it, the window is its Brightness's again.
 *
 * A DARK WINDOW IS LEFT AS IT IS: its glass is its own dark surface, the
 * shades under its words are black, and its light ink was drawn for exactly
 * that. Nothing is followed there and the picture is not read.
 */
const useAmpGround = ({
  identity,
  lookId,
  isFolded,
}: IAmpGroundOptions): IAmpGroundState => {
  const [follower] = useState(createAmpGroundFollower);
  const brightness = useThemeShade();
  const veil = useBackdropVeil();
  // The scene as it was last measured, by day where it has a day: on the
  // light stretch of the Brightness a scene with a daylight is drawn in it.
  const night = useRememberedSceneSky(lookId ?? '');
  const day = useRememberedSceneSky(stopKeyOf(lookId ?? '', '100'));
  const isLight = isLightShade(brightness);
  const measured = (isLight ? day : undefined) ?? night;
  // Its lightness taken as a grey's: enough to start on the right side. One
  // never measured has none, and the follower takes its first reading as it
  // comes.
  const prior = measured ? clamp01(measured.lightness ** 3) : undefined;
  const tint = useMemo(
    () => rgbOf(themeShadeTokens(brightness)['--surface-panel']),
    [brightness],
  );

  useLayoutEffect(() => {
    follower.set(
      identity === undefined || !isLight
        ? undefined
        : { identity, tint, veil: veil / 100, isFolded, prior },
    );
  }, [follower, identity, isLight, tint, veil, isFolded, prior]);

  const ground = useSyncExternalStore(
    follower.subscribe,
    follower.get,
    () => undefined,
  );

  const isDark = ground?.panes === 'dark';
  useLayoutEffect(() => {
    holdWindowDark(isDark);
  }, [isDark]);
  // Let go with the amp itself, whatever it held.
  useLayoutEffect(() => () => holdWindowDark(false), []);

  return { ground, onPicture: isLight ? follower.hear : undefined };
};

export default useAmpGround;
