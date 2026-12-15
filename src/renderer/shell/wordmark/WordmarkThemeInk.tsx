/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';
import type { INameSkin } from 'common/lookPackFrame';
import { lookColourCss } from 'common/lookPackColour';
import type { IWornThemeName } from '../../store/wornThemeName';

interface IBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface IWordmarkThemeInkProps {
  theme: IWornThemeName;
  /** The letters' outline, the same path the word is drawn with. */
  path: string;
  box: IBox;
  /** How tall the word is drawn, px: a picture is laid at its own size in pixels. */
  heightPx: number;
}

/** A gradient's ends for a CSS angle, in the box the letters fill. */
const endsOf = (angle: number) => {
  const turn = (angle * Math.PI) / 180;
  const dx = Math.sin(turn) / 2;
  const dy = -Math.cos(turn) / 2;
  return { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy };
};

/**
 * The name in a worn theme's colours and picture, for one window ink: its
 * stops spread evenly along the theme's direction, and its picture laid
 * into the letters at its own size in pixels, over them at the theme's
 * strength. Shown only on the window ink it was made for
 * (`ThemeRails.scss`), laid over the window's own name.
 */
function ThemeInkFor({
  ink,
  skin,
  theme,
  path,
  box,
  heightPx,
}: IWordmarkThemeInkProps & { ink: 'dark' | 'light'; skin: INameSkin }) {
  const id = `wordmark-theme-${ink}-${useId().replace(/:/g, '')}`;
  const { stops, texture } = skin;
  const data = texture ? theme.pictures[texture.picture] : undefined;
  const scale = box.height / heightPx;
  const ends = endsOf(theme.angle);
  return (
    <g className={`wordmark-letters__theme wordmark-letters__theme--${ink}`}>
      <defs>
        {stops && (
          <linearGradient
            id={`${id}-stops`}
            x1={ends.x1}
            y1={ends.y1}
            x2={ends.x2}
            y2={ends.y2}
          >
            {stops.map((stop, index) => (
              <stop
                // The stops are the theme's, in its order, and never move.
                // eslint-disable-next-line react/no-array-index-key -- a run's stops have no identity but their place
                key={index}
                offset={index / (stops.length - 1)}
                style={{ stopColor: lookColourCss(stop) }}
              />
            ))}
          </linearGradient>
        )}
        {texture && data && (
          <pattern
            id={`${id}-texture`}
            patternUnits="userSpaceOnUse"
            width={texture.width * scale}
            height={texture.height * scale}
          >
            <image
              href={data}
              width={texture.width * scale}
              height={texture.height * scale}
            />
          </pattern>
        )}
      </defs>
      {/* Over the window's own name, which it covers; with no stops of its
          own the picture lies over the window's colours. */}
      {stops && <path d={path} fill={`url(#${id}-stops)`} />}
      {texture && data && (
        <path
          d={path}
          fill={`url(#${id}-texture)`}
          style={{
            opacity: texture.strength,
            mixBlendMode: texture.blend ?? 'normal',
          }}
        />
      )}
    </g>
  );
}

export default function WordmarkThemeInk({
  theme,
  path,
  box,
  heightPx,
}: IWordmarkThemeInkProps) {
  return (
    <>
      {(['dark', 'light'] as const).map((ink) => {
        const skin = theme[ink];
        return skin ? (
          <ThemeInkFor
            key={ink}
            ink={ink}
            skin={skin}
            theme={theme}
            path={path}
            box={box}
            heightPx={heightPx}
          />
        ) : null;
      })}
    </>
  );
}
