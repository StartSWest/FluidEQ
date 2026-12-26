/** @jest-environment node */
import { ipcMain } from 'electron';
import { VIDEO_AD_BLOCK_REQUEST } from '../../../common/videoAdBlock';
import { guardHandlers } from '../../../main/senderGate';

/** Main answers FluidEQ's own pages, and no page shown inside the app. */

const mockPlayer = { name: 'the player’s session' };
const mockHandlers = new Map<string, (...args: unknown[]) => unknown>();
const mockListeners = new Map<string, Set<(...args: unknown[]) => unknown>>();
jest.mock('electron', () => ({
  session: { fromPartition: () => mockPlayer },
  ipcMain: {
    handle: (channel: string, fn: (...args: unknown[]) => unknown) =>
      mockHandlers.set(channel, fn),
    on: (channel: string, fn: (...args: unknown[]) => unknown) =>
      mockListeners.set(
        channel,
        (mockListeners.get(channel) ?? new Set()).add(fn),
      ),
    removeListener: (channel: string, fn: (...args: unknown[]) => unknown) =>
      mockListeners.get(channel)?.delete(fn),
  },
}));

const mainFrame = {};
const from = (over: object = {}, senderFrame: unknown = mainFrame) => ({
  senderFrame,
  sender: { getType: () => 'window', session: {}, mainFrame, ...over },
});
const window = from();
const player = from({ getType: () => 'webview', session: mockPlayer });
const popup = from({ session: mockPlayer });
const framed = from({}, {});

const answer = jest.fn(() => 'answered');

beforeAll(() => guardHandlers());
beforeEach(() => {
  answer.mockClear();
  mockHandlers.clear();
  mockListeners.clear();
});

it('answers a request from the window, and refuses every other page', () => {
  ipcMain.handle('scene-store-buy', answer);
  const ask = (event: unknown) =>
    mockHandlers.get('scene-store-buy')?.(event, 'a scene');
  expect(ask(window)).toBe('answered');
  expect(answer).toHaveBeenCalledWith(window, 'a scene');
  // A page saving as it closes has no frame left to name.
  expect(ask(from({}, null))).toBe('answered');
  answer.mockClear();
  [player, popup, framed].forEach((event) => {
    expect(() => ask(event)).toThrow('Refused');
  });
  expect(answer).not.toHaveBeenCalled();
});

it('answers the player the one thing it asks', () => {
  ipcMain.handle(VIDEO_AD_BLOCK_REQUEST, answer);
  expect(mockHandlers.get(VIDEO_AD_BLOCK_REQUEST)?.(player)).toBe('answered');
});

it('hears messages from the window alone, and stops when it is told to', () => {
  /* eslint-disable no-restricted-properties -- the gate under the one registration is what is tested */
  ipcMain.on('saved', answer);
  const send = (event: unknown) =>
    mockListeners.get('saved')?.forEach((listener) => listener(event));
  send(player);
  expect(answer).not.toHaveBeenCalled();
  send(window);
  expect(answer).toHaveBeenCalledTimes(1);
  ipcMain.removeListener('saved', answer);
  /* eslint-enable no-restricted-properties */
  send(window);
  expect(answer).toHaveBeenCalledTimes(1);
});
