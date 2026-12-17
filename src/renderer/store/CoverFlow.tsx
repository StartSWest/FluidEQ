/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import useDocumentShown from '../utils/useDocumentShown';

/** One piece in a cover flow: its picture, its name and, over it, its kind. */
export interface ICoverFlowItem {
  id: string;
  name: string;
  /** What it is, ahead of its name on its plate: a scene, a window theme. */
  kind?: string;
  /** Its picture, filling the card: the card's size never comes from it. */
  picture: ReactNode;
}

/** How many pieces still show either side of the one in front. */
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
 * Pieces as a cover flow (Ivan, 2026-12-16: "A converflow"): the piece in
 * front flat and large, the others turned toward it on a floor that mirrors
 * them. A press on a piece at the side brings it to the front; on the front
 * one, opens it. Featured's window themes for somebody without Plus
 * (`ThemesCoverFlow`) and its parade of what is new for a member
 * (`FeaturedParade`) are each one.
 *
 * It turns by itself on the fill of the lit dot under it: the next piece
 * comes forward when that fill's own animation ends, never on a clock. The
 * fill holds while the pointer or the keyboard is on the flow, and while the
 * window cannot be seen; under reduced motion there is no fill, so the flow
 * stays where it is put.
 */
export default function CoverFlow({
  items,
  onOpen,
  previousLabel,
  nextLabel,
}: {
  items: ICoverFlowItem[];
  onOpen: (id: string) => void;
  previousLabel: string;
  nextLabel: string;
}) {
  const shown = useDocumentShown();
  const [front, setFront] = useState(0);
  const [held, setHeld] = useState(false);
  const count = items.length;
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
        {items.map((item, index) => {
          const distance = flowDistance(index, front, count);
          const away = Math.abs(distance) > SIDE;
          const { name } = item;
          return (
            // The card and its reflection stand and turn together.
            <div
              key={item.id}
              className={`themes-flow__slot${away ? ' is-away' : ''}`}
              style={placeOf(distance)}
            >
              <button
                type="button"
                className={`themes-flow__card${distance === 0 ? ' is-front' : ''}`}
                aria-label={name}
                aria-current={distance === 0 ? 'true' : undefined}
                aria-hidden={away || undefined}
                tabIndex={distance === 0 ? 0 : -1}
                onClick={() =>
                  distance === 0 ? onOpen(item.id) : setFront(index)
                }
              >
                <span className="themes-flow__picture">{item.picture}</span>
                <span className="themes-flow__name">
                  {item.kind !== undefined && (
                    <span className="themes-flow__kind">{item.kind}</span>
                  )}
                  {name}
                </span>
              </button>
              {/* The floor's reflection, drawn: the browser's own
                (-webkit-box-reflect) was dropped now and then on a card
                turned in 3D while it eased (Ivan, 2026-12-16: "why the
                shadow doesn't show always"). The same picture again, its
                decoded image shared, flipped and faded. */}
              <span className="themes-flow__mirror" aria-hidden="true">
                {item.picture}
              </span>
            </div>
          );
        })}
      </div>
      <div className="themes-flow__nav">
        <button
          type="button"
          className="themes-flow__arrow"
          aria-label={previousLabel}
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
          {items.map((item, index) => (
            <button
              key={item.id}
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
          aria-label={nextLabel}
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
