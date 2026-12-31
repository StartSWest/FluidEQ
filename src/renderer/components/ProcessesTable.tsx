/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState, type CSSProperties, type ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import type { IAppProcess, TProcessRole } from '../../main/ipc/processes';
import { useTranslation } from '../utils/I18nContext';
import type { IProcessPlace } from '../utils/processPlaces';
import type { IProcessTotal } from '../utils/processReadings';
import ProcessesHead from './ProcessesHead';
import useProcessFigures from './useProcessFigures';

/** Exhaustive by type: a new role does not compile until it has a name. */
const NAME_KEYS: Record<TProcessRole, TranslationKey> = {
  window: 'app.processes.name.window',
  core: 'app.processes.name.core',
  engine: 'app.processes.name.engine',
  systemEngine: 'app.processes.name.systemEngine',
  meter: 'app.processes.name.meter',
  lighting: 'app.processes.name.lighting',
  graphics: 'app.processes.name.graphics',
  models: 'app.processes.name.models',
  libraryScan: 'app.processes.name.libraryScan',
  shareCapture: 'app.processes.name.shareCapture',
  sharePlayback: 'app.processes.name.sharePlayback',
  volume: 'app.processes.name.volume',
  soundCore: 'app.processes.name.soundCore',
  outputs: 'app.processes.name.outputs',
  games: 'app.processes.name.games',
  gameCard: 'app.processes.name.gameCard',
  awayCard: 'app.processes.name.awayCard',
  trayMenu: 'app.processes.name.trayMenu',
  ornaments: 'app.processes.name.ornaments',
  mediaWatch: 'app.processes.name.mediaWatch',
  sound: 'app.processes.name.sound',
  network: 'app.processes.name.network',
  devices: 'app.processes.name.devices',
  page: 'app.processes.name.page',
  helper: 'app.processes.name.helper',
  crashReporter: 'app.processes.name.crashReporter',
  chatRelay: 'app.processes.name.chatRelay',
  studioChat: 'app.processes.name.studioChat',
};

/** The sentence under the name: what it does, and why it is running. */
const WHAT_KEYS: Record<TProcessRole, TranslationKey> = {
  window: 'app.processes.what.window',
  core: 'app.processes.what.core',
  engine: 'app.processes.what.engine',
  systemEngine: 'app.processes.what.systemEngine',
  meter: 'app.processes.what.meter',
  lighting: 'app.processes.what.lighting',
  graphics: 'app.processes.what.graphics',
  models: 'app.processes.what.models',
  libraryScan: 'app.processes.what.libraryScan',
  shareCapture: 'app.processes.what.shareCapture',
  sharePlayback: 'app.processes.what.sharePlayback',
  volume: 'app.processes.what.volume',
  soundCore: 'app.processes.what.soundCore',
  outputs: 'app.processes.what.outputs',
  games: 'app.processes.what.games',
  gameCard: 'app.processes.what.gameCard',
  awayCard: 'app.processes.what.awayCard',
  trayMenu: 'app.processes.what.trayMenu',
  ornaments: 'app.processes.what.ornaments',
  mediaWatch: 'app.processes.what.mediaWatch',
  sound: 'app.processes.what.sound',
  network: 'app.processes.what.network',
  devices: 'app.processes.what.devices',
  page: 'app.processes.what.page',
  helper: 'app.processes.what.helper',
  crashReporter: 'app.processes.what.crashReporter',
  chatRelay: 'app.processes.what.chatRelay',
  studioChat: 'app.processes.what.studioChat',
};

/**
 * How loaded a figure reads, 0 to 1, for the bar along the foot of its cell —
 * what Task Manager's shading is for, so the busy row is found by eye before
 * any number is read. Each column has the level at which the bar is full: a
 * quarter of the whole machine's processors, half an engine, two gigabytes,
 * fifty megabytes a second. Under those it grows in proportion; nothing at
 * rest draws a bar at all.
 */
const heat = (amount: number, full: number): number =>
  Math.min(1, Math.max(0, amount / full));

const FULL_CPU_PERCENT = 25;
const FULL_GPU_PERCENT = 50;
const FULL_MEMORY_MB = 2048;
const FULL_IO_MB_PER_SECOND = 50;

interface IUnderProps {
  /** Empty while there is nothing to say, its room kept. */
  children: string;
  /** The whole of what it stands for, on hover. */
  said?: string;
}

/** A quieter second line: the engine, the shared memory, the count. */
function Under({ children, said }: IUnderProps) {
  return (
    <span
      className="processes__under"
      title={said ?? (children || undefined)}
      aria-label={said}
    >
      {children}
    </span>
  );
}

interface IFigureProps {
  /** Undefined while nothing has measured it. */
  amount: number | undefined;
  /** The amount in the window's language, with its unit. */
  write: (amount: number) => string;
  /** The amount at which the bar is full; no bar without it. */
  full?: number;
  /** Absent in a column that never has a second line. */
  under?: string;
}

/**
 * One figure cell. A dash for a figure nobody has measured yet, never a zero
 * — a zero reads as a process that costs nothing, and is written quieter than
 * the figures that cost something.
 */
function Figure({ amount, write, full, under }: IFigureProps) {
  const load =
    amount === undefined || full === undefined ? 0 : heat(amount, full);
  const isNothing = amount === undefined || write(amount) === write(0);
  return (
    <td
      className="processes__number"
      style={{ '--processes-load': load } as CSSProperties}
    >
      <span className={`processes__figure${isNothing ? ' is-nothing' : ''}`}>
        {amount === undefined ? '—' : write(amount)}
      </span>
      {under === undefined ? undefined : <Under>{under}</Under>}
    </td>
  );
}

interface IProcessesTableProps {
  places: readonly IProcessPlace[];
  total: IProcessTotal;
}

/** What a process that has ended shows: its name, and no figure. */
const NO_FIGURES: Partial<IAppProcess> = {};

export default function ProcessesTable({
  places,
  total,
}: IProcessesTableProps) {
  const { t } = useTranslation();
  const figures = useProcessFigures();
  const { megabytes, cardMegabytes, share, rate, shared } = figures;
  // Scrolled sideways, the names stand over figures going by under them.
  const [isAside, setIsAside] = useState(false);

  /**
   * The app's name for a process, and the sentence that makes it make sense.
   *
   * Written out rather than built from the role — `app.processes.name.${role}`
   * would be a string the key type cannot check, and the first role added
   * without a string would render the key itself in every language. A helper
   * keeps the service name Chromium gave it, which is more informative than
   * any label this app could invent for a process it never asked for.
   */
  const nameFor = (row: IAppProcess): string =>
    row.role === 'helper' && row.detail ? row.detail : t(NAME_KEYS[row.role]);

  const tag = (row: IAppProcess): ReactNode => {
    if (row.role === 'window') {
      return (
        <span className="processes__tag">{t('app.processes.thisWindow')}</span>
      );
    }
    return row.isShared ? (
      <span className="processes__tag processes__tag--quiet">
        {t('app.processes.sharedTag')}
      </span>
    ) : undefined;
  };

  /**
   * Under the id, the processes this row counts besides its own, as a count
   * with their names on hover: a console helper's console host, the tools a
   * chat is running. For a process that has ended, that it has.
   */
  const underPid = ({ row, hasEnded }: IProcessPlace): ReactNode => {
    const others = (row.parts ?? []).slice(1);
    if (hasEnded || others.length === 0) {
      return <Under>{hasEnded ? t('app.processes.ended') : ''}</Under>;
    }
    const names = others
      .map((part) => part.executable ?? String(part.pid))
      .join(', ');
    return (
      <Under said={t('app.processes.started', { names })}>
        {`+${others.length}`}
      </Under>
    );
  };

  const className = ({ row, hasEnded }: IProcessPlace) =>
    [
      row.role === 'window' ? 'is-this-window' : '',
      row.isShared ? 'is-shared' : '',
      hasEnded ? 'has-ended' : '',
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  const drawPlace = (place: IProcessPlace) => {
    const { key, row, hasEnded } = place;
    const read = hasEnded ? NO_FIGURES : row;
    // The bars are for finding what costs, and this row is not FluidEQ's cost.
    const fullAt = (full: number) => (row.isShared ? undefined : full);
    return (
      <tr key={key} className={className(place)}>
        <td className="processes__who">
          <span className="processes__name">
            {nameFor(row)}
            {tag(row)}
          </span>
          <span className="processes__what">{t(WHAT_KEYS[row.role])}</span>
        </td>
        <td className="processes__number">
          <span className="processes__figure is-nothing">
            {hasEnded ? '—' : row.pid}
          </span>
          {underPid(place)}
        </td>
        <Figure
          amount={read.memoryMb}
          write={megabytes}
          full={fullAt(FULL_MEMORY_MB)}
        />
        <Figure
          amount={read.cpuPercent}
          write={share}
          full={fullAt(FULL_CPU_PERCENT)}
        />
        <Figure
          amount={read.gpuPercent}
          write={share}
          full={fullAt(FULL_GPU_PERCENT)}
          under={read.gpuEngine ?? ''}
        />
        <Figure
          amount={read.gpuMemoryMb}
          write={cardMegabytes}
          under={shared(read.gpuSharedMb)}
        />
        <Figure
          amount={read.ioMbPerSecond}
          write={rate}
          full={fullAt(FULL_IO_MB_PER_SECOND)}
        />
        <td className="processes__spare" aria-hidden="true" />
      </tr>
    );
  };

  return (
    <div
      className={`processes__scroll${isAside ? ' is-aside' : ''}`}
      onScroll={({ currentTarget }) => setIsAside(currentTarget.scrollLeft > 0)}
    >
      <table className="processes__table">
        <ProcessesHead figures={figures} />
        <tbody>
          {places.map(drawPlace)}
          {/* Takes whatever height the rows leave, before the first answer
              all of it, so the total stands at the foot from the start. */}
          <tr className="processes__rest">
            <td colSpan={8} aria-hidden="true" />
          </tr>
        </tbody>
        {/* The total under the columns it adds up, held at the foot of the
          scrolling body: it is the one line somebody reads after scanning
          the table, and the first thing that used to scroll out of sight. */}
        <tfoot>
          <tr>
            <td className="processes__who">
              <span className="processes__name">
                {t('app.processes.totalLabel')}
              </span>
              <span className="processes__what">
                {t('app.processes.totalWhat')}
              </span>
            </td>
            <td className="processes__number" aria-hidden />
            <Figure amount={total.memoryMb} write={megabytes} />
            <Figure amount={total.cpuPercent} write={share} />
            <Figure
              amount={total.gpuPercent}
              write={share}
              under={total.gpuEngine ?? ''}
            />
            <Figure
              amount={total.gpuMemoryMb}
              write={cardMegabytes}
              under={shared(total.gpuSharedMb)}
            />
            <Figure amount={total.ioMbPerSecond} write={rate} />
            <td className="processes__spare" aria-hidden="true" />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
