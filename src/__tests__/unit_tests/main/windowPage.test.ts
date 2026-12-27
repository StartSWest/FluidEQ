/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window's page let go and had again (`main/windowPage.ts`): its picture
 * taken first, the page loaded asleep at the app's own address, and no waking
 * lost whenever the window comes back, at any step of the way.
 */

import {
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_WAKE_CHANNEL,
} from '../../../common/windowMode';
import {
  askApp,
  createWindowPage,
  registerWindowPage,
  restUrlOf,
  sendToApp,
  wakeApp,
} from '../../../main/windowPage';

const APP = 'file:///app/index.html?windowMode=player';
const PICTURE = `data:image/jpeg;base64,${Buffer.from('a picture').toString('base64')}`;

/** A promise settled by hand, for a step that is still on its way. */
const pending = <T>() => {
  let settle: (value: T) => void = () => {};
  let fail: (reason: unknown) => void = () => {};
  const promise = new Promise<T>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  return { promise, settle, fail };
};
const turns = async () => {
  for (let turn = 0; turn < 8; turn += 1) {
    await Promise.resolve();
  }
};

const page = ({ isEmpty = false } = {}) => {
  const image = {
    isEmpty: () => isEmpty,
    toJPEG: () => Buffer.from('a picture'),
  };
  const state = { isAway: true, isDestroyed: false, isMinimized: true };
  const capture = jest.fn(() => Promise.resolve(image));
  const loadURL = jest.fn((_url: string) => Promise.resolve());
  const send = jest.fn();
  const endPageWork = jest.fn(() => Promise.resolve());
  const log = jest.fn();
  const windowPage = createWindowPage({
    contents: {
      capturePage: capture,
      loadURL,
      send,
      isDestroyed: () => state.isDestroyed,
    },
    appUrl: () => APP,
    endPageWork,
    isAway: () => state.isAway,
    isMinimized: () => state.isMinimized,
    log,
  });
  return { windowPage, state, capture, loadURL, send, endPageWork, log };
};

it('loads the page asleep at the app’s own address, after its picture and its work', async () => {
  const { windowPage, capture, loadURL, endPageWork } = page();
  await windowPage.letGo();
  expect(capture).toHaveBeenCalledTimes(1);
  expect(endPageWork).toHaveBeenCalledTimes(1);
  expect(loadURL.mock.calls).toEqual([
    ['file:///app/index.html?windowMode=player&rest=1'],
  ]);
  expect(restUrlOf(APP)).toBe(loadURL.mock.calls[0][0]);
  expect(windowPage.isAsleep()).toBe(true);
});

describe('a window hidden, which answers no picture asked of it then', () => {
  it('is let go with the picture asked for before it was hidden', async () => {
    const { windowPage, state, capture, send } = page();
    state.isAway = false;
    state.isMinimized = false;
    windowPage.aboutToHide();
    state.isAway = true;
    // From here on the window would never answer.
    capture.mockReturnValue(new Promise(() => {}));
    await windowPage.letGo();
    expect(windowPage.isAsleep()).toBe(true);
    expect(capture).toHaveBeenCalledTimes(1);
    windowPage.restReady();
    expect(send.mock.calls).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);
  });

  it('is let go with none where it was never in sight, or none could be taken', async () => {
    const tray = page();
    tray.state.isMinimized = false;
    tray.capture.mockReturnValue(new Promise(() => {}));
    await tray.windowPage.letGo();
    expect(tray.windowPage.isAsleep()).toBe(true);
    expect(tray.capture).not.toHaveBeenCalled();

    const refused = page();
    refused.state.isMinimized = false;
    refused.capture.mockRejectedValue(new Error('UnknownVizError'));
    refused.windowPage.aboutToHide();
    await refused.windowPage.letGo();
    expect(refused.windowPage.isAsleep()).toBe(true);
  });

  it('is asked for no picture of its sleeping page either', async () => {
    const { windowPage, state, capture } = page();
    await windowPage.letGo();
    capture.mockClear();
    state.isMinimized = false;
    windowPage.restShown();
    expect(capture).not.toHaveBeenCalled();
    // The control: minimised, it is what has the page draw a frame.
    state.isMinimized = true;
    windowPage.restShown();
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it('asks for a new one each time it is hidden', async () => {
    const { windowPage, state, capture } = page();
    state.isMinimized = false;
    windowPage.aboutToHide();
    windowPage.seen();
    windowPage.aboutToHide();
    await windowPage.letGo();
    expect(capture).toHaveBeenCalledTimes(2);
  });
});

it('gives the sleeping page the picture when it asks, and nothing where none was taken', async () => {
  const { windowPage, send } = page();
  await windowPage.letGo();
  windowPage.restReady();
  expect(send.mock.calls).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);

  const blind = page({ isEmpty: true });
  await blind.windowPage.letGo();
  blind.windowPage.restReady();
  expect(blind.send.mock.calls).toEqual([[WINDOW_REST_PICTURE_CHANNEL, '']]);
});

it('wakes a sleeping page, once', async () => {
  const { windowPage, send } = page();
  await windowPage.letGo();
  windowPage.wake();
  windowPage.wake();
  expect(send.mock.calls).toEqual([[WINDOW_WAKE_CHANNEL]]);
});

it('wakes a page that was not listening yet when the window came back', async () => {
  const { windowPage, loadURL, send } = page();
  const loading = pending<void>();
  loadURL.mockReturnValueOnce(loading.promise);
  const going = windowPage.letGo();
  await turns();
  // On its way to sleep: the word goes to a page that cannot hear it.
  windowPage.wake();
  loading.settle();
  await going;
  send.mockClear();
  // As soon as it listens it asks, and is told what is wanted by then.
  windowPage.restReady();
  expect(send.mock.calls).toEqual([[WINDOW_WAKE_CHANNEL]]);
});

it('does not let go of a page whose window came back while its picture was taken', async () => {
  const { windowPage, capture, loadURL, endPageWork } = page();
  const taking = pending<Awaited<ReturnType<typeof capture>>>();
  capture.mockReturnValueOnce(taking.promise);
  const going = windowPage.letGo();
  windowPage.wake();
  taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
  await going;
  expect(endPageWork).not.toHaveBeenCalled();
  expect(loadURL).not.toHaveBeenCalled();
  expect(windowPage.isAsleep()).toBe(false);

  // Control: asked again with the window away, the same page goes.
  await windowPage.letGo();
  expect(loadURL).toHaveBeenCalledTimes(1);
});

it('does not let go of a page whose window is no longer away, though nobody said wake', async () => {
  const { windowPage, state, loadURL } = page();
  state.isAway = false;
  await windowPage.letGo();
  expect(loadURL).not.toHaveBeenCalled();
  expect(windowPage.isAsleep()).toBe(false);
});

it('lets go of one page at a time', async () => {
  const { windowPage, capture, loadURL } = page();
  const first = windowPage.letGo();
  const second = windowPage.letGo();
  await Promise.all([first, second]);
  await windowPage.letGo();
  expect(capture).toHaveBeenCalledTimes(1);
  expect(loadURL).toHaveBeenCalledTimes(1);
});

it('loads the app again when the page cannot be loaded asleep', async () => {
  const { windowPage, loadURL, log } = page();
  loadURL.mockRejectedValueOnce(new Error('ERR_FAILED'));
  await windowPage.letGo();
  expect(loadURL.mock.calls.map(([url]) => url)).toEqual([restUrlOf(APP), APP]);
  expect(windowPage.isAsleep()).toBe(false);
  expect(log).toHaveBeenCalledWith(
    'The page could not be let go; loading the app again',
    expect.any(Error),
  );
});

it('has the sleeping page drawn once its picture is in place, by taking one more', async () => {
  const { windowPage, capture } = page();
  await windowPage.letGo();
  expect(capture).toHaveBeenCalledTimes(1);
  windowPage.restShown();
  expect(capture).toHaveBeenCalledTimes(2);
  // Not of a page that is waking: it is about to draw the app itself.
  windowPage.wake();
  windowPage.restShown();
  expect(capture).toHaveBeenCalledTimes(2);
});

it('takes a page that woke by itself for one waking, and one the app drew for one that is up', async () => {
  const { windowPage, send } = page();
  await windowPage.letGo();
  windowPage.pageWoke();
  // Main's own word is not sent on top of it.
  windowPage.wake();
  expect(send).not.toHaveBeenCalled();
  expect(windowPage.isAsleep()).toBe(true);
  windowPage.appDrawn();
  expect(windowPage.isAsleep()).toBe(false);

  // Up again, it can be let go again, with a new picture.
  await windowPage.letGo();
  windowPage.restReady();
  expect(send.mock.calls).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);
});

it('keeps what is asked of a sleeping page, wakes it for that, and has it done once the app is drawn', async () => {
  const { windowPage, send } = page();
  await windowPage.letGo();
  windowPage.toApp('tray-command', 'next');
  windowPage.toApp('preset-link', { id: 7 });
  // Woken once and told nothing more: there is no app yet to hear it.
  expect(send.mock.calls).toEqual([[WINDOW_WAKE_CHANNEL]]);
  // Nor when its app is in place: it has read nothing of FluidEQ yet, and
  // would answer for an empty one.
  windowPage.appDrawn();
  expect(send).toHaveBeenCalledTimes(1);
  windowPage.arrived();
  expect(send.mock.calls.slice(1)).toEqual([
    ['tray-command', 'next'],
    ['preset-link', { id: 7 }],
  ]);
  // Done once: its next word, or the app drawing itself again, repeats nothing.
  windowPage.arrived();
  windowPage.appDrawn();
  expect(send).toHaveBeenCalledTimes(3);

  // Control: up, it is told at once.
  windowPage.toApp('tray-command', 'previous');
  expect(send).toHaveBeenLastCalledWith('tray-command', 'previous');
});

it('keeps a page that is asked something while its picture is taken', async () => {
  const { windowPage, capture, loadURL, send } = page();
  const taking = pending<Awaited<ReturnType<typeof capture>>>();
  capture.mockReturnValueOnce(taking.promise);
  const going = windowPage.letGo();
  windowPage.toApp('tray-command', 'next');
  expect(send.mock.calls).toEqual([['tray-command', 'next']]);
  taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
  await going;
  // Loaded asleep a moment later, it would never have done it.
  expect(loadURL).not.toHaveBeenCalled();
  expect(windowPage.isAsleep()).toBe(false);
});

describe('whoever has something for a window’s app to do', () => {
  it('goes through its page where one is kept, and straight to the window where none is', async () => {
    const { windowPage, send } = page();
    const contents = { send, isDestroyed: () => false };
    sendToApp(contents, 'tray-command', 'next');
    expect(send.mock.calls).toEqual([['tray-command', 'next']]);

    registerWindowPage(contents, windowPage);
    await windowPage.letGo();
    send.mockClear();
    sendToApp(contents, 'tray-command', 'previous');
    expect(send.mock.calls).toEqual([[WINDOW_WAKE_CHANNEL]]);
    windowPage.appDrawn();
    windowPage.arrived();
    expect(send).toHaveBeenLastCalledWith('tray-command', 'previous');
  });

  it('asks a page with no keeper straight, for whoever waits on its answer', () => {
    // No question about a page that is gone: who asks and waits holds one
    // that is there, and a pretend page in a test need not say so.
    const send = jest.fn();
    askApp({ send }, 'an-ask', { id: 1 });
    expect(send.mock.calls).toEqual([['an-ask', { id: 1 }]]);
  });

  it('says nothing to a window that is gone and has no page kept', () => {
    const send = jest.fn();
    sendToApp({ send, isDestroyed: () => true }, 'tray-command', 'next');
    expect(send).not.toHaveBeenCalled();
  });

  it('wakes a window’s page by the window alone', async () => {
    const { windowPage, send } = page();
    const contents = {};
    // No page kept for it: nothing to wake, and nothing breaks.
    wakeApp(contents);
    registerWindowPage(contents, windowPage);
    await windowPage.letGo();
    wakeApp(contents);
    expect(send.mock.calls).toEqual([[WINDOW_WAKE_CHANNEL]]);
  });
});

describe('a page woken with its window still out of sight', () => {
  it('goes again behind the picture it already stood behind: no other is taken', async () => {
    const { windowPage, capture, send } = page();
    await windowPage.letGo();
    // The tray's menu asks it something; the app comes up unseen, answers.
    windowPage.toApp('tray-menu-ask');
    windowPage.appDrawn();
    windowPage.arrived();
    await windowPage.letGo();
    // A second capture would be the first picture, pressed again.
    expect(capture).toHaveBeenCalledTimes(1);
    send.mockClear();
    windowPage.restReady();
    expect(send.mock.calls).toEqual([[WINDOW_REST_PICTURE_CHANNEL, PICTURE]]);

    // Control: seen in between, the window has moved on and is taken anew.
    windowPage.seen();
    windowPage.appDrawn();
    await windowPage.letGo();
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('is done with its picture once the app is drawn in sight', async () => {
    const { windowPage, state, capture } = page();
    await windowPage.letGo();
    windowPage.wake();
    // Back on screen by the time its app is up: what it shows was painted.
    state.isAway = false;
    windowPage.appDrawn();
    state.isAway = true;
    await windowPage.letGo();
    expect(capture).toHaveBeenCalledTimes(2);
  });

  it('wakes a sleeping page when its window is seen, as a plain waking does', async () => {
    const { windowPage, send } = page();
    await windowPage.letGo();
    windowPage.seen();
    expect(send.mock.calls).toEqual([[WINDOW_WAKE_CHANNEL]]);
    expect(windowPage.isAsleep()).toBe(true);
    windowPage.appDrawn();
    expect(windowPage.isAsleep()).toBe(false);
  });
});

describe('a page that slept, asked something before it has read what it keeps', () => {
  it('is asked on its first word, even when that comes before its first frame', async () => {
    const { windowPage, send } = page();
    await windowPage.letGo();
    windowPage.toApp('sound-chat-ask', { what: 'read' });
    windowPage.arrived();
    expect(send).toHaveBeenLastCalledWith('sound-chat-ask', { what: 'read' });
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('stays, and is asked, when its first word comes as it was being let go again', async () => {
    const { windowPage, capture, loadURL, send } = page();
    await windowPage.letGo();
    windowPage.wake();
    windowPage.appDrawn();
    // Up and unspoken, with something to do. Nothing holds it yet, so its
    // word lets it go in the same breath as it would make it hear.
    windowPage.toApp('taskbar-transport', 'next');
    windowPage.seen();
    const taking = pending<Awaited<ReturnType<typeof capture>>>();
    capture.mockReturnValueOnce(taking.promise);
    const going = windowPage.letGo();
    windowPage.arrived();
    taking.settle({ isEmpty: () => false, toJPEG: () => Buffer.from('x') });
    await going;
    expect(send).toHaveBeenLastCalledWith('taskbar-transport', 'next');
    expect(loadURL).toHaveBeenCalledTimes(1);
    expect(windowPage.isAsleep()).toBe(false);
  });

  it('is told at once when it never slept, whether or not it has ever spoken', () => {
    const { windowPage, send } = page();
    windowPage.toApp('tray-command', 'next');
    expect(send.mock.calls).toEqual([['tray-command', 'next']]);
  });
});

it('says nothing to a page that is gone with its window', async () => {
  const { windowPage, state, send, capture } = page();
  await windowPage.letGo();
  state.isDestroyed = true;
  windowPage.wake();
  windowPage.restReady();
  windowPage.restShown();
  expect(send).not.toHaveBeenCalled();
  expect(capture).toHaveBeenCalledTimes(1);
});
