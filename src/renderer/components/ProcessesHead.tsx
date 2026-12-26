/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect, useRef, useState } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { useTranslation } from '../utils/I18nContext';
import {
  LEAST_NAME_WIDTH,
  MOST_COLUMN_WIDTH,
  PROCESS_COLUMNS,
  keepColumnWidths,
  readColumnWidths,
  widthsAfterDrag,
  widthsWithout,
  type IColumnDrag,
  type TProcessColumn,
  type TProcessColumnWidths,
} from '../utils/processColumns';
import ColumnResizer from './ColumnResizer';
import type { IProcessFigures } from './useProcessFigures';

const COLUMN_KEYS: Record<
  TProcessColumn,
  { label: TranslationKey; help?: TranslationKey }
> = {
  who: { label: 'app.processes.process' },
  pid: { label: 'app.processes.pid' },
  memory: {
    label: 'app.processes.memory',
    help: 'app.processes.memoryHelp',
  },
  cpu: { label: 'app.processes.cpu', help: 'app.processes.cpuHelp' },
  gpu: { label: 'app.processes.gpu', help: 'app.processes.gpuHelp' },
  gpuMemory: {
    label: 'app.processes.gpuMemory',
    help: 'app.processes.gpuMemoryHelp',
  },
  io: { label: 'app.processes.io', help: 'app.processes.ioHelp' },
};

/** Task Manager's own names; a longer one ends in an ellipsis. */
const WIDEST_ENGINE = 'Video Decode';

interface IDragNow extends IColumnDrag {
  /** The line, the box's visible edge, and how far it was scrolled. */
  right: number;
  edge: number;
  scrolled: number;
  /** What it has come to; none for a press that has not moved. */
  widths?: TProcessColumnWidths;
}

interface IProcessesHeadProps {
  figures: IProcessFigures;
}

/**
 * The columns' heads, which also hold the columns' widths.
 *
 * Each makes room for the widest figure its column can show, whatever it
 * shows: a process of a hundred thousand megabytes, a whole processor, ten
 * thousand megabytes a second. It is written here by the same formatters as
 * the figures, so the room is right in every language, unit and letter a theme
 * may bring, and no column is measured again as its figures change. That room
 * is the column's own width, and the least a drag leaves it.
 */
export default function ProcessesHead({ figures }: IProcessesHeadProps) {
  const { t } = useTranslation();
  const { megabytes, cardMegabytes, share, rate, shared } = figures;
  const row = useRef<HTMLTableRowElement>(null);
  const [widths, setWidths] = useState(readColumnWidths);
  const dragNow = useRef<IDragNow>(undefined);
  /** The drag the widths shown come from: an arrow key's is over by then. */
  const shownBy = useRef<IDragNow>(undefined);

  const widest: Partial<Record<TProcessColumn, [string, string?]>> = {
    pid: ['888888', t('app.processes.ended')],
    memory: [megabytes(88_888.8)],
    cpu: [share(188.8)],
    gpu: [share(188.8), WIDEST_ENGINE],
    gpuMemory: [cardMegabytes(88_888), shared(88_888)],
    io: [rate(8_888.8)],
  };

  const begin = (column: TProcessColumn) => {
    const cellOf = (name: TProcessColumn) =>
      row.current?.querySelector<HTMLElement>(`[data-column="${name}"]`);
    const cell = cellOf(column);
    const name = cellOf('who');
    const box = row.current?.closest('.processes__scroll');
    const own = cell?.querySelector('.processes__own');
    if (!cell || !name || !box || !own) {
      return;
    }
    const { paddingLeft, paddingRight } = getComputedStyle(cell);
    const { right, width } = cell.getBoundingClientRect();
    dragNow.current = {
      column,
      width,
      least:
        column === 'who'
          ? LEAST_NAME_WIDTH
          : own.getBoundingClientRect().width +
            (Number.parseFloat(paddingLeft) || 0) +
            (Number.parseFloat(paddingRight) || 0),
      nameWidth: name.getBoundingClientRect().width,
      before: widths,
      right,
      edge: box.getBoundingClientRect().left + box.clientLeft + box.clientWidth,
      scrolled: box.scrollLeft,
    };
  };

  const drag = (delta: number) => {
    const now = dragNow.current;
    // A press that has not moved sizes nothing: half of a double click.
    if (!now || (delta === 0 && !now.widths)) {
      return;
    }
    now.widths = widthsAfterDrag(now, delta);
    shownBy.current = now;
    setWidths(now.widths);
  };

  // A line taken past the box's edge stays at the edge, the table going by
  // under it, and comes back as the hand does.
  useLayoutEffect(() => {
    const now = shownBy.current;
    const box = row.current?.closest('.processes__scroll');
    if (now && box && now.widths === widths) {
      const moved = (widths[now.column] ?? now.width) - now.width;
      box.scrollLeft = now.scrolled + Math.max(0, now.right + moved - now.edge);
    }
  }, [widths]);

  const end = () => {
    if (dragNow.current?.widths) {
      keepColumnWidths(dragNow.current.widths);
    }
    dragNow.current = undefined;
  };

  const reset = (column: TProcessColumn) => {
    const next = widthsWithout(widths, column);
    setWidths(next);
    keepColumnWidths(next);
  };

  return (
    <thead>
      <tr
        ref={row}
        className={widths.who === undefined ? undefined : 'is-sized'}
      >
        {PROCESS_COLUMNS.map((column) => {
          const { label: labelKey, help } = COLUMN_KEYS[column];
          const label = t(labelKey);
          const width = widths[column];
          const [figure, under] = widest[column] ?? [];
          const resize = t('app.processes.resize', { column: label });
          return (
            <th
              key={column}
              scope="col"
              data-column={column}
              className={
                column === 'who' ? 'processes__who' : 'processes__number'
              }
              title={help && t(help)}
              aria-label={label}
              style={
                width === undefined ? undefined : { width, minWidth: width }
              }
            >
              <span className="processes__own">
                {label}
                {figure === undefined ? undefined : (
                  <span className="processes__room" aria-hidden="true">
                    <span className="processes__figure">{figure}</span>
                    <span className="processes__under">{under}</span>
                  </span>
                )}
              </span>
              <ColumnResizer
                ariaLabel={resize}
                hint={resize}
                valuePercent={Math.round(
                  (100 * (width ?? 0)) / MOST_COLUMN_WIDTH,
                )}
                onStart={() => begin(column)}
                onDrag={drag}
                onEnd={end}
                onReset={() => reset(column)}
              />
            </th>
          );
        })}
        <td className="processes__spare" aria-hidden="true" />
      </tr>
    </thead>
  );
}
