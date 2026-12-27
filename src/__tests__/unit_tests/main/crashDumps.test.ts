/** @jest-environment node */
import { EventEmitter } from 'events';
import fs from 'fs';
import os from 'os';
import path from 'path';

const mockStart = jest.fn();
// A folder of the test's own for userData: installCrashLogging writes when
// this launch began there (`startFailures.ts`), and an empty path put that
// file in whatever folder the tests ran from - the repository's root.
const mockUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'crash-dumps-'));
const mockApp = Object.assign(new EventEmitter(), {
  getPath: jest.fn((name: string) => {
    if (name === 'crashDumps') {
      return 'C:/Users/me/AppData/Roaming/FluidEQ/Crashpad';
    }
    return name === 'userData' ? mockUserData : '';
  }),
});

afterAll(() => {
  fs.rmSync(mockUserData, { recursive: true, force: true });
});
const mockLogError = jest.fn();
const mockLogInfo = jest.fn();
jest.mock('electron', () => ({
  app: mockApp,
  crashReporter: { start: (...args: unknown[]) => mockStart(...args) },
}));
jest.mock('electron-log', () => ({
  error: (...args: unknown[]) => mockLogError(...args),
  info: (...args: unknown[]) => mockLogInfo(...args),
  warn: jest.fn(),
  initialize: jest.fn(),
  transports: { file: { level: 'warn', getFile: () => ({ path: '' }) } },
}));
jest.mock('../../../main/asyncWriter', () => ({
  flushPendingWrites: jest.fn(),
}));
jest.mock('../../../main/tray', () => ({
  getTrayLocale: () => 'en',
  isAppQuitting: () => false,
}));

// eslint-disable-next-line import/first -- The Electron mock has to exist before the modules that import it.
import { startCrashDumps } from '../../../main/crashDumps';
// eslint-disable-next-line import/first -- As above.
import { installCrashLogging } from '../../../main/crashRecovery';
// eslint-disable-next-line import/first -- As above.
import { ERROR_STACK_FRAMES } from '../../../common/errorStacks';

const DUMPS = 'C:/Users/me/AppData/Roaming/FluidEQ/Crashpad';

beforeEach(() => {
  mockStart.mockClear();
  mockLogError.mockClear();
  mockLogInfo.mockClear();
  mockApp.removeAllListeners();
});

it('keeps every dump on this computer: Crashpad starts with uploads off and no address to send to', () => {
  startCrashDumps();
  expect(mockStart).toHaveBeenCalledTimes(1);
  expect(mockStart).toHaveBeenCalledWith({ uploadToServer: false });
});

// installCrashLogging also arms the main process's fatal-error handlers,
// which must not outlive this test inside Jest's own process.
const FATAL_EVENTS = ['uncaughtException', 'unhandledRejection'] as const;
const withoutFatalHandlers = (run: () => void) => {
  const before = FATAL_EVENTS.map((name) => process.listeners(name));
  try {
    run();
  } finally {
    FATAL_EVENTS.forEach((name, index) => {
      process
        .listeners(name)
        .filter((listener) => !before[index].includes(listener))
        .forEach((listener) => process.removeListener(name, listener));
    });
  }
};

it("names the dump folder beside the window's crash and a helper process's", () => {
  withoutFatalHandlers(installCrashLogging);
  const crash = { reason: 'crashed', exitCode: -1073741819 };
  mockApp.emit('render-process-gone', {}, { getType: () => 'window' }, crash);
  mockApp.emit('child-process-gone', {}, { ...crash, type: 'GPU' });
  expect(mockLogError).toHaveBeenNthCalledWith(
    1,
    'Render process gone (window): crashed',
    { ...crash, dumps: DUMPS },
  );
  expect(mockLogError).toHaveBeenNthCalledWith(
    2,
    'Child process gone (GPU): crashed',
    { ...crash, type: 'GPU', dumps: DUMPS },
  );
});

it('does not write down as a crash a helper process FluidEQ ended itself', () => {
  // Asked once for each process that goes: the graphics process of a window
  // that sleeps is ended on purpose (`graphicsRest.ts`).
  const wasMeant = jest.fn(({ type }: { type: string }) => type === 'GPU');
  withoutFatalHandlers(() => installCrashLogging(wasMeant));
  const ending = { reason: 'killed', exitCode: 1 };
  mockApp.emit('child-process-gone', {}, { ...ending, type: 'GPU' });
  expect(mockLogError).not.toHaveBeenCalled();
  expect(mockLogInfo).toHaveBeenCalledWith(
    'Child process gone (GPU): ended on purpose (killed)',
  );
  expect(wasMeant).toHaveBeenCalledTimes(1);

  // Control: any other that goes the same way is a crash, with its dumps.
  mockApp.emit('child-process-gone', {}, { ...ending, type: 'Utility' });
  expect(mockLogError).toHaveBeenCalledWith(
    'Child process gone (Utility): killed',
    { ...ending, type: 'Utility', dumps: DUMPS },
  );
});

it('keeps deep error stacks in main from the moment crash logging is installed', () => {
  const original = Error.stackTraceLimit;
  Error.stackTraceLimit = 10;
  try {
    withoutFatalHandlers(installCrashLogging);
    expect(Error.stackTraceLimit).toBe(ERROR_STACK_FRAMES);
  } finally {
    Error.stackTraceLimit = original;
  }
});
