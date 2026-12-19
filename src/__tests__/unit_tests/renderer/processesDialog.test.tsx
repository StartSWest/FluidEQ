/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list asks for new figures once each answer has had
 * `ASK_EVERY_FRAMES` frames, instead of on a one-second timer: one request in
 * flight, the next sent from `requestAnimationFrame`, so it keeps up while
 * looked at and stops by itself where no frames run. It used to ask on the
 * very next frame — sixty times a second, each a process snapshot on main, so
 * the dialog mostly measured itself. What is held here is the chain and its
 * pace — it goes on after a failed answer, and it ends when the dialog closes.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import type { IAppProcess } from '../../../main/ipc/processes';
import ProcessesDialog, {
  ASK_EVERY_FRAMES,
} from '../../../renderer/components/ProcessesDialog';

// Each string as its key, with what was put into it, so a figure's unit and
// value can both be read.
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, params?: Record<string, string>) =>
      params ? `${key}(${Object.values(params).join(',')})` : key,
  }),
}));

const ROWS: IAppProcess[] = [
  { pid: 11, role: 'window', memoryMb: 300, cpuPercent: 2 },
  {
    pid: 12,
    role: 'models',
    memoryMb: 900,
    cpuPercent: 0,
  },
];

let frames: FrameRequestCallback[];
let appProcesses: jest.Mock<Promise<IAppProcess[]>, []>;

/** Runs the frame the chain asked for, and lets its request settle. */
const nextFrame = async () => {
  const queued = frames;
  frames = [];
  await act(async () => {
    queued.forEach((callback) => callback(performance.now()));
  });
};

/** Runs `count` frames, one after another, as the screen would. */
const runFrames = async (count: number) => {
  for (let frame = 0; frame < count; frame += 1) {
    // eslint-disable-next-line no-await-in-loop -- each frame is asked for by the one before it
    await nextFrame();
  }
};

beforeEach(() => {
  frames = [];
  appProcesses = jest.fn(async () => ROWS);
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => frames.push(callback));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { appProcesses } },
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('names the karaoke models by what they do', async () => {
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  expect(screen.getByText('app.processes.name.models')).toBeInTheDocument();
  expect(screen.getByText('app.processes.what.models')).toBeInTheDocument();
});

it('asks again once each answer is in, one request at a time', async () => {
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  expect(appProcesses).toHaveBeenCalledTimes(1);
  // Nothing more while the answer's frames pass...
  expect(frames).toHaveLength(1);
  await runFrames(ASK_EVERY_FRAMES);
  expect(appProcesses).toHaveBeenCalledTimes(1);
  // ...and the next question on the frame after them.
  await nextFrame();
  expect(appProcesses).toHaveBeenCalledTimes(2);
  await runFrames(ASK_EVERY_FRAMES + 1);
  expect(appProcesses).toHaveBeenCalledTimes(3);
});

it('goes on after an answer that failed', async () => {
  appProcesses.mockRejectedValueOnce(new Error('window going away'));
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  expect(frames).toHaveLength(1);
  await runFrames(ASK_EVERY_FRAMES + 1);
  expect(appProcesses).toHaveBeenCalledTimes(2);
  expect(screen.getByText('app.processes.name.models')).toBeInTheDocument();
});

it('stops asking when the dialog closes', async () => {
  let answer: (rows: IAppProcess[]) => void = () => undefined;
  appProcesses.mockImplementationOnce(
    () =>
      new Promise<IAppProcess[]>((resolve) => {
        answer = resolve;
      }),
  );
  const view = render(<ProcessesDialog onClose={jest.fn()} />);
  view.unmount();
  await act(async () => {
    answer(ROWS);
  });
  // The answer that arrived after closing asks for no frame.
  expect(frames).toHaveLength(0);
  expect(appProcesses).toHaveBeenCalledTimes(1);
});

it('shows every column Task Manager has, with a total under them', async () => {
  // Two answers two seconds apart, as the meter gives them: running totals
  // that grew, and the figures read at the second.
  const at = (seconds: number): IAppProcess[] => [
    {
      pid: 21,
      role: 'graphics',
      memoryMb: 436,
      gpuMemoryMb: 132,
      gpuSharedMb: 45,
      parts: [
        {
          pid: 21,
          cpuSeconds: 0.32 * seconds,
          ioBytes: 6 * 1024 * 1024 * seconds,
          gpuEngines: { luid_1_phys_0_eng_0_engtype_3D: 0.05 * seconds },
        },
      ],
    },
    {
      pid: 22,
      role: 'volume',
      memoryMb: 1,
      gpuMemoryMb: 0,
      gpuSharedMb: 0,
      parts: [
        { pid: 22, cpuSeconds: 0, ioBytes: 0 },
        { pid: 23, executable: 'conhost.exe', cpuSeconds: 0, ioBytes: 0 },
      ],
    },
  ];
  let clock = 0;
  jest.spyOn(performance, 'now').mockImplementation(() => clock);
  appProcesses.mockImplementation(async () => at(clock / 1000));
  Object.defineProperty(navigator, 'hardwareConcurrency', {
    configurable: true,
    value: 32,
  });
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  for (let step = 1; step <= 3; step += 1) {
    clock = step * 1000;
    // eslint-disable-next-line no-await-in-loop -- each answer follows the one before
    await runFrames(ASK_EVERY_FRAMES + 1);
  }

  ['app.processes.gpu', 'app.processes.gpuMemory', 'app.processes.io'].forEach(
    (head) =>
      expect(screen.getByRole('columnheader', { name: head })).toBeVisible(),
  );
  const graphics = screen
    .getByText('app.processes.name.graphics')
    .closest('tr');
  expect(graphics).toHaveTextContent('app.processes.megabytes(436)');
  // 0.32 s a second on 32 processors is 1% of the machine.
  expect(graphics).toHaveTextContent('1%');
  expect(graphics).toHaveTextContent('5%');
  expect(graphics).toHaveTextContent('3D');
  expect(graphics).toHaveTextContent('app.processes.gpuShared(45)');
  expect(graphics).toHaveTextContent('app.processes.megabytesPerSecond(6)');
  // A console host counted in its helper's row, named on hover.
  expect(
    screen.getByLabelText('app.processes.started(conhost.exe)'),
  ).toHaveTextContent('+1');
  // GPU memory that is a true zero says so; a row's memory under a megabyte
  // reads as under one.
  const volume = screen.getByText('app.processes.name.volume').closest('tr');
  expect(volume).toHaveTextContent('app.processes.megabytes(0)');
  const total = screen.getByText('app.processes.totalLabel').closest('tr');
  expect(total).toHaveTextContent('app.processes.megabytes(437)');
  expect(total).toHaveTextContent('app.processes.megabytes(132)');
});
