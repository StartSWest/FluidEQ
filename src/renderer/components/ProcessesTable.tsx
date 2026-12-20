/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties, ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import type { IAppProcess, TProcessRole } from '../../main/ipc/processes';
import { useTranslation } from '../utils/I18nContext';
import type { IProcessTotal } from '../utils/processReadings';
import windowCapabilities from '../utils/windowCapabilities';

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
const heat = (value: number | undefined, full: number): number =>
  value === undefined || value <= 0 ? 0 : Math.min(1, value / full);

const FULL_CPU_PERCENT = 25;
const FULL_GPU_PERCENT = 50;
const FULL_MEMORY_MB = 2048;
const FULL_IO_MB_PER_SECOND = 50;

interface IFigureProps {
  label: string;
  value: string | undefined;
  /** A quieter second line under the figure: the engine, the shared memory. */
  under?: string;
  load?: number;
}

/**
 * One figure cell. A dash for a figure nobody has measured yet, never a zero
 * — a zero reads as a process that costs nothing. The label rides along for
 * the narrow arrangement, where the column heads are gone and each figure
 * says what it is.
 */
function Figure({ label, value, under, load = 0 }: IFigureProps) {
  return (
    <td
      className="processes__number"
      data-label={label}
      style={{ '--processes-load': load } as CSSProperties}
    >
      <span className="processes__figure">{value ?? '—'}</span>
      {under ? <span className="processes__under">{under}</span> : undefined}
    </td>
  );
}

interface IProcessesTableProps {
  rows: readonly IAppProcess[];
  total: IProcessTotal;
}

export default function ProcessesTable({ rows, total }: IProcessesTableProps) {
  const { t, locale } = useTranslation();
  const hasGraphicsMemory = windowCapabilities().graphicsMemory;

  // The window's own language for every figure: "3,8 %" in German and
  // French, "3.8%" in English. One decimal at most, none on whole numbers.
  const decimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const wholeOrOne = (value: number) =>
    value >= 10 ? Math.round(value).toString() : decimal.format(value);

  // A process's memory under half a megabyte, like a console helper's,
  // reads as under one rather than as none: it is in RAM, and main rounds it
  // to whole megabytes. GPU memory is a true zero for a process that never
  // opened the graphics card, and says so.
  const megabytes = (value: number | undefined) =>
    value === undefined
      ? undefined
      : t('app.processes.megabytes', {
          value: value < 1 ? '<1' : decimal.format(value),
        });
  const cardMegabytes = (value: number | undefined) =>
    value === 0
      ? t('app.processes.megabytes', { value: '0' })
      : megabytes(value);
  const share = (value: number | undefined) =>
    value === undefined ? undefined : percent.format(value / 100);
  const rate = (value: number | undefined) =>
    value === undefined
      ? undefined
      : t('app.processes.megabytesPerSecond', { value: wholeOrOne(value) });
  const sharedUnder = (value: number | undefined) =>
    value === undefined || value < 1
      ? undefined
      : t('app.processes.gpuShared', { value: decimal.format(value) });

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
   * The processes this row counts besides its own, as a count beside its id
   * and their names on hover: a console helper's console host, the tools a
   * chat is running.
   */
  const started = (row: IAppProcess): ReactNode => {
    const others = (row.parts ?? []).slice(1);
    if (others.length === 0) {
      return undefined;
    }
    const names = others
      .map((part) => part.executable ?? String(part.pid))
      .join(', ');
    const said = t('app.processes.started', { names });
    return (
      <span className="processes__started" title={said} aria-label={said}>
        +{others.length}
      </span>
    );
  };

  const className = (row: IAppProcess) =>
    [
      row.role === 'window' ? 'is-this-window' : '',
      row.isShared ? 'is-shared' : '',
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="processes__scroll">
      <table className="processes__table">
        <thead>
          <tr>
            <th scope="col">{t('app.processes.process')}</th>
            <th scope="col" className="processes__number">
              {labels.pid}
            </th>
            <th
              scope="col"
              className="processes__number"
              title={t('app.processes.memoryHelp')}
            >
              {labels.memory}
            </th>
            <th
              scope="col"
              className="processes__number"
              title={t('app.processes.cpuHelp')}
            >
              {labels.cpu}
            </th>
            <th
              scope="col"
              className="processes__number"
              title={t('app.processes.gpuHelp')}
            >
              {labels.gpu}
            </th>
            {hasGraphicsMemory && (
              <th
                scope="col"
                className="processes__number"
                title={t('app.processes.gpuMemoryHelp')}
              >
                {labels.gpuMemory}
              </th>
            )}
            <th
              scope="col"
              className="processes__number"
              title={t('app.processes.ioHelp')}
            >
              {labels.io}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.pid} className={className(row)}>
              <td className="processes__who">
                <span className="processes__name">
                  {nameFor(row)}
                  {tag(row)}
                </span>
                <span className="processes__what">
                  {t(WHAT_KEYS[row.role])}
                </span>
              </td>
              <td className="processes__number" data-label={labels.pid}>
                <span className="processes__figure processes__pid">
                  {row.pid}
                  {started(row)}
                </span>
              </td>
              <Figure
                label={labels.memory}
                value={megabytes(row.memoryMb)}
                load={row.isShared ? 0 : heat(row.memoryMb, FULL_MEMORY_MB)}
              />
              <Figure
                label={labels.cpu}
                value={share(row.cpuPercent)}
                load={row.isShared ? 0 : heat(row.cpuPercent, FULL_CPU_PERCENT)}
              />
              <Figure
                label={labels.gpu}
                value={share(row.gpuPercent)}
                under={row.gpuEngine}
                load={row.isShared ? 0 : heat(row.gpuPercent, FULL_GPU_PERCENT)}
              />
              {hasGraphicsMemory && (
                <Figure
                  label={labels.gpuMemory}
                  value={cardMegabytes(row.gpuMemoryMb)}
                  under={sharedUnder(row.gpuSharedMb)}
                />
              )}
              <Figure
                label={labels.io}
                value={rate(row.ioMbPerSecond)}
                load={
                  row.isShared
                    ? 0
                    : heat(row.ioMbPerSecond, FULL_IO_MB_PER_SECOND)
                }
              />
            </tr>
          ))}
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
            <Figure label={labels.memory} value={megabytes(total.memoryMb)} />
            <Figure label={labels.cpu} value={share(total.cpuPercent)} />
            <Figure
              label={labels.gpu}
              value={share(total.gpuPercent)}
              under={total.gpuEngine}
            />
            {hasGraphicsMemory && (
              <Figure
                label={labels.gpuMemory}
                value={cardMegabytes(total.gpuMemoryMb)}
                under={sharedUnder(total.gpuSharedMb)}
              />
            )}
            <Figure label={labels.io} value={rate(total.ioMbPerSecond)} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
