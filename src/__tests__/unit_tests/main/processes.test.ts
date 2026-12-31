/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { EventEmitter } from 'events';

const handlers = new Map<string, () => unknown>();
const getAppMetrics = jest.fn();
const allWebContents = jest.fn((): unknown[] => []);

jest.mock('electron', () => ({
  app: { getAppMetrics: () => getAppMetrics(), on: jest.fn() },
  ipcMain: {
    handle: (channel: string, handler: () => unknown) =>
      handlers.set(channel, handler),
    on: jest.fn(),
    removeListener: jest.fn(),
  },
  webContents: { getAllWebContents: () => allWebContents() },
}));

// eslint-disable-next-line import/first -- Electron must be mocked before import.
import type { BrowserWindow } from 'electron';
// eslint-disable-next-line import/first
import { registerProcessIpc } from '../../../main/ipc/processes';
// eslint-disable-next-line import/first
import {
  LIBRARY_SCAN_PROCESS_NAME,
  MODEL_PROCESS_NAME,
  SHARE_AUDIO_PROCESS_NAME,
} from '../../../main/utilityProcessNames';

const metric = (over: Record<string, unknown>) => ({
  serviceName: undefined,
  name: undefined,
  memory: { workingSetSize: 10_240 },
  cpu: { percentCPUUsage: 0, cumulativeCPUUsage: 1.5 },
  ...over,
});

const windowFor = (pid: number) =>
  Object.assign(new EventEmitter(), {
    getOSProcessId: () => pid,
    isDestroyed: () => false,
  });

const rowsFor = async (metrics: unknown[]) => {
  getAppMetrics.mockReturnValue(metrics);
  const window = {
    webContents: windowFor(1),
  } as unknown as BrowserWindow;
  registerProcessIpc({
    getMainWindow: () => window,
    getNativeHostPid: () => undefined,
    getNativeHostStats: () => undefined,
  });
  return (await handlers.get('app-processes')?.()) as Array<
    Record<string, unknown>
  >;
};

describe('process diagnostics IPC', () => {
  beforeEach(() => {
    handlers.clear();
    getAppMetrics.mockReset();
  });

  it('returns process rows in a production build', async () => {
    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    getAppMetrics.mockReturnValue([
      {
        pid: 42,
        type: 'Tab',
        serviceName: undefined,
        memory: { workingSetSize: 131_072 },
        cpu: { percentCPUUsage: 2.34 },
      },
    ]);

    const window = {
      webContents: windowFor(42),
    } as unknown as BrowserWindow;
    registerProcessIpc({
      getMainWindow: () => window,
      getNativeHostPid: () => 99,
      getNativeHostStats: () => ({
        workingSetBytes: 64 * 1024 * 1024,
        cpuSeconds: 3.5,
      }),
    });

    try {
      await expect(handlers.get('app-processes')?.()).resolves.toEqual([
        {
          pid: 42,
          role: 'window',
          detail: undefined,
          memoryMb: 128,
          // As Electron said it: the list rounds what it writes, and only then.
          cpuPercent: 2.34,
        },
        {
          pid: 99,
          role: 'engine',
          memoryMb: 64,
          cpuSeconds: 3.5,
        },
      ]);
    } finally {
      if (previousEnvironment === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = previousEnvironment;
      }
    }
  });

  it("names the app's own forks by the name they were given, not their shared service", async () => {
    const rows = await rowsFor([
      metric({
        pid: 21,
        type: 'Utility',
        serviceName: 'node.mojom.NodeService',
        name: MODEL_PROCESS_NAME,
      }),
      metric({
        pid: 22,
        type: 'Utility',
        serviceName: 'node.mojom.NodeService',
        name: LIBRARY_SCAN_PROCESS_NAME,
      }),
      // The control: a fork of the same service under another name stays a
      // helper, and says which one it is.
      metric({
        pid: 23,
        type: 'Utility',
        serviceName: 'node.mojom.NodeService',
        name: 'Storage Service',
      }),
    ]);
    expect(
      rows.map(({ pid, role, detail }) => ({ pid, role, detail })),
    ).toEqual([
      { pid: 21, role: 'models', detail: undefined },
      { pid: 22, role: 'libraryScan', detail: undefined },
      { pid: 23, role: 'helper', detail: 'Storage Service' },
    ]);
  });

  it('calls the video-capture service a device list, and keeps the fixed order', async () => {
    const rows = await rowsFor([
      metric({
        pid: 31,
        type: 'Utility',
        serviceName: 'video_capture.mojom.VideoCaptureService',
      }),
      metric({
        pid: 32,
        type: 'Utility',
        serviceName: 'network.mojom.NetworkService',
      }),
      metric({
        pid: 33,
        type: 'Utility',
        serviceName: 'node.mojom.NodeService',
        name: LIBRARY_SCAN_PROCESS_NAME,
      }),
      metric({ pid: 34, type: 'GPU' }),
      metric({ pid: 1, type: 'Tab' }),
    ]);
    expect(rows.map((entry) => entry.role)).toEqual([
      'window',
      'graphics',
      'libraryScan',
      'network',
      'devices',
    ]);
  });

  it('names the game card’s renderer, and leaves other pages as pages', async () => {
    const page = (pid: number, url: string, destroyed = false) => ({
      // Electron throws on asking a closed page anything.
      getOSProcessId: () => {
        if (destroyed) {
          throw new Error('Object has been destroyed');
        }
        return pid;
      },
      getURL: () => {
        if (destroyed) {
          throw new Error('Object has been destroyed');
        }
        return url;
      },
      isDestroyed: () => destroyed,
    });
    allWebContents.mockReturnValueOnce([
      page(51, 'file:///C:/FluidEQ/resources/app.asar/game-toast.html'),
      // The control: a video page in its own renderer, and a closed card
      // whose renderer number has been given to another page.
      page(52, 'https://www.youtube.com/watch?v=1'),
      page(53, 'file:///C:/FluidEQ/game-toast.html', true),
      // The tray's menu, while its window exists.
      page(54, 'file:///C:/FluidEQ/resources/assets/tray-menu.html'),
      // The question asked with the window out of sight, while it is up.
      page(55, 'file:///C:/FluidEQ/resources/assets/away-card.html'),
    ]);
    const rows = await rowsFor([
      metric({ pid: 1, type: 'Tab' }),
      metric({ pid: 51, type: 'Tab' }),
      metric({ pid: 52, type: 'Tab' }),
      metric({ pid: 53, type: 'Tab' }),
      metric({ pid: 54, type: 'Tab' }),
      metric({ pid: 55, type: 'Tab' }),
    ]);
    expect(Object.fromEntries(rows.map((row) => [row.pid, row.role]))).toEqual({
      1: 'window',
      51: 'gameCard',
      52: 'page',
      53: 'page',
      54: 'trayMenu',
      55: 'awayCard',
    });
  });

  it("hands on each Electron process's running CPU total", async () => {
    const [row] = await rowsFor([metric({ pid: 1, type: 'Tab' })]);
    expect(row).toMatchObject({ cpuSeconds: 1.5, memoryMb: 10 });
  });

  it('counts the separate shared-audio owner under shared audio rather than browser sound', async () => {
    const rows = await rowsFor([
      metric({
        pid: 24,
        type: 'Utility',
        serviceName: 'node.mojom.NodeService',
        name: SHARE_AUDIO_PROCESS_NAME,
      }),
    ]);
    expect(rows).toEqual([
      expect.objectContaining({
        pid: 24,
        role: 'sharePlayback',
        memoryMb: 10,
        cpuSeconds: 1.5,
      }),
    ]);
  });
});
