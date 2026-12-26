/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list asks for new figures once a second, by the time its
 * painted frames carry, instead of on a timer: one request in flight, the
 * next sent from `requestAnimationFrame`, so it keeps up while looked at and
 * stops by itself where no frames run. It used to count frames, which on a
 * 240 Hz screen asked sixteen times a second, each a process snapshot on main.
 * What is held here is the chain and its pace — it goes on after a failed
 * answer, and it ends when the dialog closes — and that nothing is put in or
 * taken out of the table's flow as figures come and go.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import type { IAppProcess } from '../../../main/ipc/processes';
import ProcessesDialog, {
  READ_EVERY_MS,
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
let clock: number;
let appProcesses: jest.Mock<Promise<IAppProcess[]>, []>;

/** Paints a frame `afterMs` later, and lets the request it sent settle. */
const nextFrame = async (afterMs: number) => {
  clock += afterMs;
  const queued = frames;
  frames = [];
  await act(async () => {
    queued.forEach((callback) => callback(clock));
  });
};

beforeEach(() => {
  frames = [];
  clock = 0;
  appProcesses = jest.fn(async () => ROWS);
  jest.spyOn(performance, 'now').mockImplementation(() => clock);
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
  // Nothing more on the frames of the second after it, however many...
  expect(frames).toHaveLength(1);
  await nextFrame(4);
  await nextFrame(4);
  await nextFrame(READ_EVERY_MS - 9);
  expect(appProcesses).toHaveBeenCalledTimes(1);
  // ...and the next question on the first frame past it.
  await nextFrame(1);
  expect(appProcesses).toHaveBeenCalledTimes(2);
  await nextFrame(READ_EVERY_MS);
  expect(appProcesses).toHaveBeenCalledTimes(3);
});

it('goes on after an answer that failed', async () => {
  appProcesses.mockRejectedValueOnce(new Error('window going away'));
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  expect(frames).toHaveLength(1);
  await nextFrame(READ_EVERY_MS);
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
  appProcesses.mockImplementation(async () => at(clock / 1000));
  Object.defineProperty(navigator, 'hardwareConcurrency', {
    configurable: true,
    value: 32,
  });
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  await nextFrame(READ_EVERY_MS);
  await nextFrame(READ_EVERY_MS);

  ['app.processes.gpu', 'app.processes.gpuMemory', 'app.processes.io'].forEach(
    (head) =>
      expect(screen.getByRole('columnheader', { name: head })).toBeVisible(),
  );
  const graphics = screen
    .getByText('app.processes.name.graphics')
    .closest('tr');
  expect(graphics).toHaveTextContent('app.processes.megabytes(436.0)');
  // 0.32 s a second on 32 processors is 1% of the machine.
  expect(graphics).toHaveTextContent('1.0%');
  expect(graphics).toHaveTextContent('5.0%');
  expect(graphics).toHaveTextContent('3D');
  expect(graphics).toHaveTextContent('app.processes.gpuShared(45)');
  expect(graphics).toHaveTextContent('app.processes.megabytesPerSecond(6.0)');
  // A console host counted in its helper's row, named on hover.
  expect(
    screen.getByLabelText('app.processes.started(conhost.exe)'),
  ).toHaveTextContent('+1');
  // GPU memory that is a true zero says so.
  const volume = screen.getByText('app.processes.name.volume').closest('tr');
  expect(volume).toHaveTextContent('app.processes.megabytes(0)');
  const total = screen.getByText('app.processes.totalLabel').closest('tr');
  expect(total).toHaveTextContent('app.processes.megabytes(437.0)');
  expect(total).toHaveTextContent('app.processes.megabytes(132)');
});

/** Every element of the list, by tag and class: what the page lays out. */
const laidOut = () =>
  [...document.querySelectorAll('.dialog-frame *')].map(
    (element) => `${element.tagName}.${element.getAttribute('class')}`,
  );

it('puts nothing in and takes nothing out as the figures come and go', async () => {
  const rowsWith = (over: Partial<IAppProcess>): IAppProcess[] => [
    ROWS[0],
    { pid: 12, role: 'graphics', memoryMb: 900, ...over },
  ];
  const busy = (seconds: number) =>
    rowsWith({
      gpuMemoryMb: 740,
      gpuSharedMb: 53,
      parts: [
        {
          pid: 12,
          cpuSeconds: seconds,
          gpuEngines: { engtype_3D: 0.2 * seconds },
        },
        { pid: 13, executable: 'conhost.exe', cpuSeconds: 0 },
      ],
    });
  appProcesses.mockImplementation(async () => rowsWith({}));
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  const quiet = laidOut();
  appProcesses.mockImplementation(async () => busy(clock / 1000));
  await nextFrame(READ_EVERY_MS);
  await nextFrame(READ_EVERY_MS);
  await nextFrame(READ_EVERY_MS);
  // The control: an engine, shared memory and a count are there now.
  const graphics = screen
    .getByText('app.processes.name.graphics')
    .closest('tr');
  expect(graphics).toHaveTextContent('3D');
  expect(graphics).toHaveTextContent('app.processes.gpuShared(53)');
  expect(graphics).toHaveTextContent('+1');
  const colourless = (elements: string[]) =>
    elements.map((element) => element.replace(' is-nothing', ''));
  expect(colourless(laidOut())).toEqual(colourless(quiet));
});

it('keeps the row of a process that ends, and says that it has', async () => {
  await act(async () => {
    render(<ProcessesDialog onClose={jest.fn()} />);
  });
  const models = screen.getByText('app.processes.name.models').closest('tr');
  // The control: running, it has its figures and no such word.
  expect(models).toHaveTextContent('app.processes.megabytes(900.0)');
  expect(models).not.toHaveTextContent('app.processes.ended');
  appProcesses.mockImplementation(async () => [ROWS[0]]);
  await nextFrame(READ_EVERY_MS);
  expect(screen.getByText('app.processes.name.models').closest('tr')).toBe(
    models,
  );
  expect(models).toHaveTextContent('app.processes.ended');
  expect(models).not.toHaveTextContent('app.processes.megabytes(900.0)');
  // And it is out of the total.
  expect(
    screen.getByText('app.processes.totalLabel').closest('tr'),
  ).toHaveTextContent('app.processes.megabytes(300.0)');
});
