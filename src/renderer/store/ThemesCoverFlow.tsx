/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import { useTranslation } from '../utils/I18nContext';
import useDocumentShown from '../utils/useDocumentShown';
import { LookPicture } from './LookParts';

/** How many themes still show either side of the one in front. */
const SIDE = 4;

/**
 * Where a theme stands in the flow: its signed distance from the front, the
 * shorter way round the ring, so the last theme stands just left of the first.
 */
export function flowDistance(index: number, front: number, count: number) {
  const ahead = (((index - front) % count) + count) % count;
  return ahead > count / 2 ? ahead - count : ahead;
}

/**
 * A theme's place, in the stage's own width (`cqi`), so the flow keeps its
 * shape at any width of the Store: the front one flat and forward, the
 * others turned toward it and stepping back, dimmer the further they are.
 */
function placeOf(distance: number): CSSProperties {
  const away = Math.abs(distance);
  const side = Math.sign(distance);
  const x = away === 0 ? 0 : side * (23 + (away - 1) * 9);
  const z = away === 0 ? 4 : -16 - (away - 1) * 5;
  const turn = away === 0 ? 0 : -side * 52;
  return {
    transform: `translateX(${x}cqi) translateZ(${z}cqi) rotateY(${turn}deg)`,
    zIndex: 100 - away,
    filter: `brightness(${1 - Math.min(away, SIDE) * 0.15})`,
  };
}

/**
 * The window themes in Plus as a cover flow, for somebody without Plus
 * (Ivan, 2026-12-16: "A converflow", "this will be shown only if user
 * doesn't have plus"): the theme in front flat and large, the others turned
 * toward it on a floor that mirrors them. A press on a theme at the side
 * brings it to the front; on the front one, opens its page.
 *
 * It turns by itself on the fill of the lit dot under it: the next theme
 * comes forward when that fill's own animation ends, never on a clock. The
 * fill holds while the pointer or the keyboard is on the flow, and while the
 * window cannot be seen; under reduced motion there is no fill, so the flow
 * stays where it is put.
 */
export default function ThemesCoverFlow({
  themes,
  onOpen,
}: {
  themes: ILookListing[];
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const shown = useDocumentShown();
  const [front, setFront] = useState(0);
  const [held, setHeld] = useState(false);
  const count = themes.length;
  const step = (by: number) =>
    setFront((at) => (((at + by) % count) + count) % count);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    }
  };
  return (
    // The arrow keys move the flow while focus is in it; every control in it
    // is a real button, so the region needs no role of its own.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- keys only, for the buttons inside
    <div
      className={`themes-flow${held ? ' is-held' : ''}`}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setHeld(false);
        }
      }}
      onKeyDown={onKeyDown}
    >
      <div className="themes-flow__stage">
        {themes.map((look, index) => {
          const distance = flowDistance(index, front, count);
          const away = Math.abs(distance) > SIDE;
          const name = lookPackName(look.names, locale);
          return (
            <button
              key={look.id}
              type="button"
              className={`themes-flow__card${distance === 0 ? ' is-front' : ''}`}
              style={placeOf(distance)}
              aria-label={name}
              aria-current={distance === 0 ? 'true' : undefined}
              aria-hidden={away || undefined}
              tabIndex={distance === 0 ? 0 : -1}
              onClick={() =>
                distance === 0 ? onOpen(look.id) : setFront(index)
              }
            >
              <LookPicture
                pack={look.id}
                preview={look.previews[0]}
                className="themes-flow__picture"
                fill
              />
              <span className="themes-flow__name">{name}</span>
            </button>
          );
        })}
      </div>
      <div className="themes-flow__nav">
        <button
          type="button"
          className="themes-flow__arrow"
          aria-label={t('lookStore.band.previous')}
          onClick={() => step(-1)}
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M11 3.5 5.5 9l5.5 5.5" />
          </svg>
        </button>
        {/* A picture of where the flow is, for the mouse: the arrows and the
            themes themselves are its controls, so screen readers are not
            told every theme twice. */}
        <div className="themes-flow__dots" aria-hidden="true">
          {themes.map((look, index) => (
            <button
              key={look.id}
              type="button"
              className={`themes-flow__dot${index === front ? ' is-front' : ''}`}
              tabIndex={-1}
              onClick={() => setFront(index)}
            >
              {index === front && shown && (
                // Keyed by the front, so each theme's turn starts empty.
                <span
                  key={front}
                  className="themes-flow__wait"
                  onAnimationEnd={() => step(1)}
                />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="themes-flow__arrow"
          aria-label={t('lookStore.band.next')}
          onClick={() => step(1)}
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M7 3.5 12.5 9 7 14.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
