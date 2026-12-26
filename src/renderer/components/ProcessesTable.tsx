/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties, ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import type { IAppProcess, TProcessRole } from '../../main/ipc/processes';
import { useTranslation } from '../utils/I18nContext';
import type { IProcessPlace } from '../utils/processPlaces';
import type { IProcessTotal } from '../utils/processReadings';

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
  outputs: 'app.processes.name.outputs',
  games: 'app.processes.name.games',
  gameCard: 'app.processes.name.gameCard',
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
  outputs: 'app.processes.what.outputs',
  games: 'app.processes.what.games',
  gameCard: 'app.processes.what.gameCard',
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

/**
 * The widest figure each column makes room for, whatever it shows: a process
 * of a hundred thousand megabytes, a whole processor, ten thousand megabytes
 * a second. Written in the head by the same formatters as the figures, so the
 * room is right in every language, unit and letter a theme may bring, and no
 * column is ever measured again as its figures change.
 */
const WIDEST = {
  pid: '888888',
  memoryMb: 88_888.8,
  percent: 188.8,
  gpuMemoryMb: 88_888,
  ioMbPerSecond: 8_888.8,
  /** Task Manager's own names; a longer one ends in an ellipsis. */
  engine: 'Video Decode',
};

interface IHeadProps {
  label: string;
  help?: string;
  widest: string;
  widestUnder?: string;
}

/** A column's head, which also holds the column's width open. */
function Head({ label, help, widest, widestUnder }: IHeadProps) {
  return (
    <th scope="col" className="processes__number" title={help}>
      {label}
      <span className="processes__room" aria-hidden="true">
        <span className="processes__figure">{widest}</span>
        <span className="processes__under">{widestUnder}</span>
      </span>
    </th>
  );
}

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
  label: string;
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
 * the figures that cost something. The label rides along for the narrow
 * arrangement, where the column heads are gone and each figure says what it
 * is.
 */
function Figure({ label, amount, write, full, under }: IFigureProps) {
  const load =
    amount === undefined || full === undefined ? 0 : heat(amount, full);
  const isNothing = amount === undefined || write(amount) === write(0);
  return (
    <td
      className="processes__number"
      data-label={label}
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
  const { t, locale } = useTranslation();

  // The window's own language for every figure: "3,8 %" in German and
  // French, "3.8%" in English. Always the same number of decimals in a
  // column: with none on a whole number, "3%" and "3.1%" put the figure in
  // two places from one second to the next.
  const tenths = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  const megabytes = (value: number) =>
    t('app.processes.megabytes', { value: tenths.format(value) });
  const cardMegabytes = (value: number) =>
    t('app.processes.megabytes', { value: whole.format(value) });
  const share = (value: number) => percent.format(value / 100);
  const rate = (value: number) =>
    t('app.processes.megabytesPerSecond', { value: tenths.format(value) });
  const sharedUnder = (value: number | undefined) =>
    value === undefined || value < 1
      ? ''
      : t('app.processes.gpuShared', { value: whole.format(value) });

  const labels = {
    pid: t('app.processes.pid'),
    memory: t('app.processes.memory'),
    cpu: t('app.processes.cpu'),
    gpu: t('app.processes.gpu'),
    gpuMemory: t('app.processes.gpuMemory'),
    io: t('app.processes.io'),
  };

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
        <td className="processes__number" data-label={labels.pid}>
          <span className="processes__figure is-nothing">
            {hasEnded ? '—' : row.pid}
          </span>
          {underPid(place)}
        </td>
        <Figure
          label={labels.memory}
          amount={read.memoryMb}
          write={megabytes}
          full={fullAt(FULL_MEMORY_MB)}
        />
        <Figure
          label={labels.cpu}
          amount={read.cpuPercent}
          write={share}
          full={fullAt(FULL_CPU_PERCENT)}
        />
        <Figure
          label={labels.gpu}
          amount={read.gpuPercent}
          write={share}
          full={fullAt(FULL_GPU_PERCENT)}
          under={read.gpuEngine ?? ''}
        />
        <Figure
          label={labels.gpuMemory}
          amount={read.gpuMemoryMb}
          write={cardMegabytes}
          under={sharedUnder(read.gpuSharedMb)}
        />
        <Figure
          label={labels.io}
          amount={read.ioMbPerSecond}
          write={rate}
          full={fullAt(FULL_IO_MB_PER_SECOND)}
        />
      </tr>
    );
  };

  return (
    <div className="processes__scroll">
      <table className="processes__table">
        <thead>
          <tr>
            <th scope="col">{t('app.processes.process')}</th>
            <Head
              label={labels.pid}
              widest={WIDEST.pid}
              widestUnder={t('app.processes.ended')}
            />
            <Head
              label={labels.memory}
              help={t('app.processes.memoryHelp')}
              widest={megabytes(WIDEST.memoryMb)}
            />
            <Head
              label={labels.cpu}
              help={t('app.processes.cpuHelp')}
              widest={share(WIDEST.percent)}
            />
            <Head
              label={labels.gpu}
              help={t('app.processes.gpuHelp')}
              widest={share(WIDEST.percent)}
              widestUnder={WIDEST.engine}
            />
            <Head
              label={labels.gpuMemory}
              help={t('app.processes.gpuMemoryHelp')}
              widest={cardMegabytes(WIDEST.gpuMemoryMb)}
              widestUnder={sharedUnder(WIDEST.gpuMemoryMb)}
            />
            <Head
              label={labels.io}
              help={t('app.processes.ioHelp')}
              widest={rate(WIDEST.ioMbPerSecond)}
            />
          </tr>
        </thead>
        <tbody>
          {places.map(drawPlace)}
          {/* Takes whatever height the rows leave, before the first answer
              all of it, so the total stands at the foot from the start. */}
          <tr className="processes__rest">
            <td colSpan={7} aria-hidden="true" />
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
            <td className="processes__number processes__blank" aria-hidden />
            <Figure
              label={labels.memory}
              amount={total.memoryMb}
              write={megabytes}
            />
            <Figure
              label={labels.cpu}
              amount={total.cpuPercent}
              write={share}
            />
            <Figure
              label={labels.gpu}
              amount={total.gpuPercent}
              write={share}
              under={total.gpuEngine ?? ''}
            />
            <Figure
              label={labels.gpuMemory}
              amount={total.gpuMemoryMb}
              write={cardMegabytes}
              under={sharedUnder(total.gpuSharedMb)}
            />
            <Figure
              label={labels.io}
              amount={total.ioMbPerSecond}
              write={rate}
            />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
