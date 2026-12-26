/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { useTranslation } from '../utils/I18nContext';
import { FINE_DRAG_FACTOR } from '../widgets/dialGesture';
import useCtrlWheel from '../widgets/useCtrlWheel';
import BandWidthMark from './BandWidthMark';
import { heldQuality, qualityKeyed } from './qualityWheel';
import { takeWidthGrip, type TWidthSide } from './widthGrips';
import type { IOtherNode, IWidthHold } from './widthHold';
import '../styles/BandWidthGrips.scss';

/** How far a grip is taken hold of round itself. */
const HOLD = 12;
/** Nearer than this, a grip and another band's node are one place to a hand. */
const ONE_PLACE = 8;
/** How far a hand goes before the way it goes is read. */
const DECIDED = 4;

interface IHeldGrip {
  x: number;
  turn: (moved: number) => number;
  /** Where it was pressed on another band's node, until the hand decides. */
  upon?: { node: IOtherNode; x: number; y: number };
}

/**
 * The two grips at the sides of the band in hand: one control, the band's Q,
 * that either grip pulls. Drawn here (`BandWidthMark`), or unseen over the ones
 * a theme draws. A drag is written as a drag of the node is, the curve at once
 * and the engine after it, and ends in one commit.
 *
 * A LAYOUT'S OWN Q ENDS EACH BAND'S WIDTH ON ITS NEIGHBOURS
 * (`qualityForMainRack`), so on a flat EQ the grips stand upon the two nodes
 * beside the one in hand. Such a press belongs to whichever the hand goes for:
 * sideways it pulls the width, up or down it is the neighbour's own drag, and a
 * press that goes nowhere picks the neighbour. Without it the next band could
 * not be taken until this one was let go.
 */
const BandWidthGrips = ({ width }: { width: IWidthHold }) => {
  const { t } = useTranslation();
  const group = useRef<SVGGElement>(null);
  const drag = useRef<IHeldGrip>(undefined);
  const { quality, factor, min, max, played, axis, grips, x, y } = width;
  const { others, isResting, isDrawn, onTouch, nodeUnder } = width;
  // A held key or a quick hand asks again before the band is drawn with what
  // it was last given.
  const latest = useRef(quality);
  latest.current = quality;
  const change = (asked: number) => {
    const next = heldQuality(asked, min, max);
    if (next !== latest.current) {
      latest.current = next;
      width.onChange(next);
    }
  };
  // Told only to a theme, which draws by it; FluidEQ's own drawing is lit by
  // its stylesheet, with no render of the graph for a pointer passing.
  const say = isDrawn ? () => {} : onTouch;

  useCtrlWheel(group, (direction) => {
    if (isResting) {
      return false;
    }
    width.onNotch(direction);
    return true;
  });

  /** The other bands' nodes level with the grips, which share their row. */
  const beside = others.filter((node) => Math.abs(node.y - y) < HOLD * 2);
  const nodeUpon = (at: number) =>
    beside.find((node) => Math.abs(node.x - at) < ONE_PLACE);

  const take = (event: PointerEvent<SVGRectElement>, side: TWidthSide) => {
    if (isResting || event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    // The keyboard's from here on, and without its ring, as a dial's.
    group.current?.focus({ preventScroll: true, focusVisible: false });
    event.currentTarget.setPointerCapture(event.pointerId);
    const node = nodeUpon(grips[side] ?? NaN);
    drag.current = {
      x: event.clientX,
      turn: takeWidthGrip(played, axis, side),
      upon: node && { node, x: event.clientX, y: event.clientY },
    };
    if (!node) {
      say('held');
    }
  };

  /** The press goes on to the band under the grip, from where it was made. */
  const handOn = (
    event: PointerEvent<SVGRectElement>,
    { node, x: clientX, y: clientY }: NonNullable<IHeldGrip['upon']>,
  ) => {
    drag.current = undefined;
    say(undefined);
    const { pointerId, pointerType, ctrlKey, metaKey, shiftKey } = event;
    nodeUnder(node.id, event.currentTarget)?.dispatchEvent(
      new window.PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        buttons: 1,
        clientX,
        clientY,
        pointerId,
        pointerType,
        ctrlKey,
        metaKey,
        shiftKey,
      }),
    );
  };

  const pull = (event: PointerEvent<SVGRectElement>) => {
    const held = drag.current;
    if (!held) {
      return;
    }
    if (held.upon) {
      const across = Math.abs(event.clientX - held.upon.x);
      const down = Math.abs(event.clientY - held.upon.y);
      if (Math.max(across, down) < DECIDED) {
        return;
      }
      if (down > across) {
        handOn(event, held.upon);
        return;
      }
      held.upon = undefined;
      say('held');
    }
    const moved = event.clientX - held.x;
    held.x = event.clientX;
    change(
      held.turn(event.shiftKey ? moved / FINE_DRAG_FACTOR : moved) / factor,
    );
  };

  const letGo = (event: PointerEvent<SVGRectElement>) => {
    const held = drag.current;
    if (!held) {
      return;
    }
    drag.current = undefined;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (held.upon) {
      say(undefined);
      held.upon.node.onPick(event);
      return;
    }
    say('near');
    width.onCommit();
  };

  const gripAt = (side: TWidthSide) => {
    const at = grips[side];
    if (at === undefined) {
      return undefined;
    }
    // Toward a node beside it only half the way there: the rest is the node's.
    const reachTo = (way: 1 | -1) =>
      Math.min(
        HOLD,
        ...[x, ...beside.map((node) => node.x)]
          .map((other) => (other - at) * way)
          .filter((apart) => apart >= ONE_PLACE)
          .map((apart) => apart / 2),
      );
    const left = reachTo(-1);
    return (
      <rect
        key={side}
        className="graph-width__grip"
        data-side={side}
        x={at - left}
        y={y - HOLD}
        width={left + reachTo(1)}
        height={HOLD * 2}
        onPointerDown={(event) => take(event, side)}
        onPointerMove={pull}
        onPointerUp={letGo}
        onPointerCancel={letGo}
      />
    );
  };

  return (
    <g
      ref={group}
      className={`graph-width${width.isOff ? ' graph-width--off' : ''}`}
      style={{ '--point-color': width.color } as CSSProperties}
      role="slider"
      tabIndex={isResting ? -1 : 0}
      aria-disabled={isResting || undefined}
      aria-label={t('eq.quality')}
      aria-orientation="horizontal"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={quality}
      aria-valuetext={`Q ${quality}`}
      // FluidEQ's own drawing writes "Q" and its figure beside the grip: a
      // second label would only lie on the curve. A theme may draw no figure.
      data-tooltip={isDrawn ? undefined : t('eq.quality')}
      onPointerEnter={() => {
        if (!isResting && !drag.current) {
          say('near');
        }
      }}
      onPointerLeave={() => {
        if (!drag.current) {
          say(undefined);
        }
      }}
      onFocus={() => say(drag.current ? 'held' : 'near')}
      onBlur={() => say(undefined)}
      onDoubleClick={(event) => {
        event.stopPropagation();
        if (!isResting) {
          width.onHome();
        }
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        width.onMenu(event.clientX, event.clientY);
      }}
      onKeyDown={(event) => {
        if (isResting || event.ctrlKey || event.altKey || event.metaKey) {
          return;
        }
        const next = qualityKeyed(latest.current, event);
        if (next === undefined) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        change(next);
      }}
      onKeyUp={(event) => {
        if (!isResting && qualityKeyed(quality, event) !== undefined) {
          width.onCommit();
        }
      }}
    >
      {isDrawn && <BandWidthMark width={width} />}
      {gripAt('low')}
      {gripAt('high')}
    </g>
  );
};

export default BandWidthGrips;
