/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { DeviceHand, useDeviceDesk } from '../../device/deviceStage';
import { useTranslation } from '../../utils/I18nContext';
import DeviceSaid from './DeviceSaid';
import SeenSpark from './SeenSpark';
import { seenInks, useSeenPlace } from './seenPlace';
import '../../styles/HeadsetDevice.scss';

export interface ISeenRow {
  key: string;
  name: string;
  /** Its second line: whose it is, where it came from. */
  meta: string;
  isPlaying: boolean;
  /** The curve's text, for a list that draws each. */
  curve?: string;
}

interface ISeenListProps {
  label: string;
  count: number;
  /** Asked for the rows in sight alone: the library has six thousand. */
  rowAt: (index: number) => ISeenRow;
  /** The row in hand, or -1. */
  picked: number;
  onPick: (index: number) => void;
  /** A double press or Enter: what the page's Apply does. */
  onChoose: () => void;
  /** Said in its middle when there is nothing to list. */
  note: string;
}

/** Rows kept ready past either edge, so that a flick shows no gap. */
const SPARE = 4;
const ROW_UNITS = 40;

/** The list's own wheel, on a device that has one: a hand's drag scrolls it. */
const SeenWheel = ({ list }: { list: RefObject<HTMLDivElement | null> }) => {
  const from = useRef<number>(undefined);
  return (
    <DeviceHand id="list.wheel">
      {/* The list scrolls by its own keys and wheel; this is one more way to
          turn it, for a hand on the drawing. */}
      <div
        className="seen-wheel"
        role="presentation"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          from.current = event.clientY;
        }}
        onPointerMove={(event) => {
          if (from.current !== undefined && list.current) {
            const { scrollTop } = list.current;
            list.current.scrollTop =
              scrollTop + (event.clientY - from.current) * 4;
            from.current = event.clientY;
          }
        }}
        onPointerUp={() => {
          from.current = undefined;
        }}
        onPointerCancel={() => {
          from.current = undefined;
        }}
        onWheel={(event) => {
          if (list.current) {
            list.current.scrollTop += event.deltaY;
          }
        }}
      />
    </DeviceHand>
  );
};

/**
 * The list of a theme's device: the app's own, seen where the device drew its
 * window. Only the rows in sight are made, all of one height.
 */
const SeenList = ({
  label,
  count,
  rowAt,
  picked,
  onPick,
  onChoose,
  note,
}: ISeenListProps) => {
  const { t } = useTranslation();
  const desk = useDeviceDesk();
  const place = useSeenPlace('list');
  const hasWheel = useSeenPlace('list.wheel') !== undefined;
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const [view, setView] = useState({ top: 0, height: 0 });
  const rowUnits = place?.row ?? ROW_UNITS;
  const rowPx = place ? (view.height / place.h) * rowUnits : 0;
  const isLaid = place !== undefined && desk?.layer !== undefined;

  // Its height is the drawing's, which follows the window.
  useLayoutEffect(() => {
    const element = list.current;
    if (!isLaid || !element) {
      return undefined;
    }
    const look = () =>
      setView((was) =>
        was.height === element.clientHeight
          ? was
          : { top: element.scrollTop, height: element.clientHeight },
      );
    look();
    const observer = new ResizeObserver(look);
    observer.observe(element);
    return () => observer.disconnect();
  }, [isLaid]);

  // The row in hand is brought into sight when it is another one, and when
  // the list is first laid: never while somebody only scrolls.
  const isSized = rowPx > 0;
  useLayoutEffect(() => {
    const element = list.current;
    if (!element || !isSized || picked < 0) {
      return;
    }
    const top = picked * rowPx;
    if (top < element.scrollTop) {
      element.scrollTop = top;
    } else if (top + rowPx > element.scrollTop + element.clientHeight) {
      element.scrollTop = top - rowPx * 2;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a window resized keeps what was in sight
  }, [picked, isSized, count]);

  if (!place) {
    return undefined;
  }

  const first = isSized ? Math.max(0, Math.floor(view.top / rowPx) - SPARE) : 0;
  const end = isSized
    ? Math.min(count, Math.ceil((view.top + view.height) / rowPx) + SPARE)
    : 0;
  const range = Math.max(1, count * rowPx - view.height);
  const at = Math.max(0, Math.min(1, view.top / range));

  const onKeyDown = (event: KeyboardEvent) => {
    const page = Math.max(1, Math.floor(view.height / Math.max(1, rowPx)) - 1);
    const steps: Record<string, number> = {
      ArrowDown: picked + 1,
      ArrowUp: picked - 1,
      PageDown: picked + page,
      PageUp: picked - page,
      Home: 0,
      End: count - 1,
    };
    const next = steps[event.key];
    if (next !== undefined && count > 0) {
      event.preventDefault();
      onPick(Math.max(0, Math.min(count - 1, next)));
    } else if (event.key === 'Enter' && picked >= 0) {
      event.preventDefault();
      onChoose();
    }
  };

  return (
    <>
      <DeviceHand id="list">
        <div
          ref={list}
          className={`seen-list${hasWheel ? ' has-wheel' : ''}`}
          style={seenInks(place)}
          role="listbox"
          aria-label={label}
          aria-activedescendant={picked >= 0 ? `${id}-${picked}` : undefined}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onScroll={(event) => {
            const { scrollTop, clientHeight } = event.currentTarget;
            setView({ top: scrollTop, height: clientHeight });
          }}
        >
          {count === 0 && <p className="seen-list__note">{note}</p>}
          <div className="seen-list__all" style={{ height: count * rowPx }}>
            {Array.from({ length: Math.max(0, end - first) }, (_, step) => {
              const index = first + step;
              const row = rowAt(index);
              return (
                // The keys are the list's own, above: a row is not a stop.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus
                <div
                  key={row.key}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === picked}
                  className={`seen-row${index === picked ? ' is-picked' : ''}${
                    row.curve === undefined ? '' : ' has-curve'
                  }${row.isPlaying ? ' is-playing' : ''}`}
                  style={{ top: index * rowPx, height: rowPx }}
                  onClick={() => onPick(index)}
                  onDoubleClick={onChoose}
                >
                  <span className="seen-row__name" title={row.name}>
                    {row.name}
                  </span>
                  <span className="seen-row__meta">{row.meta}</span>
                  {row.curve !== undefined && <SeenSpark text={row.curve} />}
                  {row.isPlaying && (
                    <span className="seen-row__on">
                      {t('myCurves.playing')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </DeviceHand>
      {hasWheel && (
        <>
          <DeviceSaid id="list" control={{ text: { at } }} />
          <SeenWheel list={list} />
        </>
      )}
    </>
  );
};

export default SeenList;
