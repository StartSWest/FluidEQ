/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from 'react';
import type { TColumnWidths, TSizedColumn } from './libraryColumns';
import {
  columnWidths,
  IMeasuredColumn,
  isSizedColumn,
  keepColumnWidths,
  resetColumnWidths,
  showColumnWidths,
  widthsAfterDrag,
} from './libraryColumnWidths';

interface ILibraryColumnResizerProps {
  /** The column this line closes: the drag widens or narrows it alone. */
  column: TSizedColumn;
  /** "Resize Artist", for the tooltip and a screen reader. */
  label: string;
  /** This column's part of the sized columns on screen, 0 to 100. */
  percent: number;
}

/** One press of an arrow key moves the line this far. */
const KEY_STEP_PX = 16;

interface IDrag {
  x: number;
  measured: readonly IMeasuredColumn[];
  index: number;
  widths: TColumnWidths;
}

/**
 * The sized columns as they stand in this header right now, left to right.
 * Read from the document at the press, never kept: the table's width, the
 * columns that fit it and the language all change what each one measures.
 */
const measure = (handle: HTMLElement): readonly IMeasuredColumn[] => {
  const header = handle.closest('[role="row"]');
  if (!header) {
    return [];
  }
  const measured: IMeasuredColumn[] = [];
  header.querySelectorAll<HTMLElement>('[data-column]').forEach((cell) => {
    const name = cell.dataset.column;
    if (isSizedColumn(name)) {
      measured.push({
        column: name,
        width: cell.getBoundingClientRect().width,
      });
    }
  });
  return measured;
};

/**
 * The line on a heading's trailing edge that drags its width. Sits beside
 * the heading's own button, never inside it, so a drag is never a sort.
 * Double-press puts every column back to the design's width, and the
 * table back inside the window.
 */
const LibraryColumnResizer = ({
  column,
  label,
  percent,
}: ILibraryColumnResizerProps) => {
  const dragRef = useRef<IDrag | undefined>(undefined);
  const [isDragging, setIsDragging] = useState(false);

  const begin = (handle: HTMLElement, x: number): IDrag | undefined => {
    const measured = measure(handle);
    const index = measured.findIndex((entry) => entry.column === column);
    return index === -1
      ? undefined
      : { x, measured, index, widths: columnWidths() };
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.button !== 0) {
      return;
    }
    const drag = begin(event.currentTarget, event.clientX);
    if (!drag) {
      return;
    }
    // No text selection across the headings while the line moves.
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = drag;
    setIsDragging(true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = dragRef.current;
    if (!drag) {
      return;
    }
    showColumnWidths(
      widthsAfterDrag(
        drag.measured,
        drag.index,
        event.clientX - drag.x,
        drag.widths,
      ),
    );
  };

  // The release, a cancelled touch and a capture taken away all end it the
  // same way: what is on screen is what is kept.
  const end = () => {
    if (!dragRef.current) {
      return;
    }
    dragRef.current = undefined;
    setIsDragging(false);
    keepColumnWidths();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    const drag = begin(event.currentTarget, 0);
    if (!drag) {
      return;
    }
    event.preventDefault();
    showColumnWidths(
      widthsAfterDrag(
        drag.measured,
        drag.index,
        event.key === 'ArrowLeft' ? -KEY_STEP_PX : KEY_STEP_PX,
        drag.widths,
      ),
    );
    keepColumnWidths();
  };

  return (
    // A window splitter: focusable, moved with the arrow keys, as the
    // pattern asks. The lint rule knows `separator` only as a static rule.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <span
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      title={label}
      className={`library-list__resize${isDragging ? ' is-dragging' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onDoubleClick={resetColumnWidths}
      onKeyDown={onKeyDown}
    />
  );
};

export default LibraryColumnResizer;
