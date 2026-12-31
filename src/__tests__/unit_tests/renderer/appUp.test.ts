/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * When the app says it is up (`shell/appUp.ts`): two frames after it was
 * asked to draw, as at every launch; or, with nobody to see it and so no
 * frame to wait for, once React has put it in place. A page woken behind a
 * window that stays put away used to wait on those frames for good.
 */

import watchAppUp from 'renderer/shell/appUp';

let frames: FrameRequestCallback[] = [];
let isHidden = false;

/** One frame drawn: whatever waited for it runs. */
const frame = () => {
  const due = frames;
  frames = [];
  due.forEach((each) => each(0));
};
const sight = (hidden: boolean) => {
  isHidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
};
const turns = async () => {
  for (let turn = 0; turn < 6; turn += 1) {
    await Promise.resolve();
  }
};
/** The app watched, with whether it has said it is up and painted. */
const watched = () => {
  const said = { up: false, painted: false };
  const { up, painted, committed } = watchAppUp();
  up.then(() => {
    said.up = true;
    return undefined;
  }).catch(() => undefined);
  painted
    .then(() => {
      said.painted = true;
      return undefined;
    })
    .catch(() => undefined);
  return { said, committed };
};

beforeEach(() => {
  frames = [];
  isHidden = false;
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => isHidden,
  });
  jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
});

afterEach(() => {
  jest.restoreAllMocks();
  Reflect.deleteProperty(document, 'hidden');
});

describe('in sight', () => {
  it('is up two frames after it was asked to draw, and not one sooner', async () => {
    const { said, committed } = watched();
    committed();
    await turns();
    // In place is not enough where there is a frame to show.
    expect(said.up).toBe(false);
    frame();
    await turns();
    expect(said.up).toBe(false);
    frame();
    await turns();
    expect(said).toEqual({ up: true, painted: true });
  });

  it('does not wait for the app to be in place: a window whose app never comes is still shown', async () => {
    const { said } = watched();
    frame();
    frame();
    await turns();
    expect(said.up).toBe(true);
  });
});

describe('out of sight, where no frame is drawn', () => {
  it('is up once the app is in place, with no frame at all', async () => {
    isHidden = true;
    const { said, committed } = watched();
    await turns();
    // Not before: whatever listens to main in the app is not there yet.
    expect(said.up).toBe(false);
    committed();
    await turns();
    expect(said).toEqual({ up: true, painted: false });
  });

  it('is up once in place when it was put away before its first frames', async () => {
    const { said, committed } = watched();
    sight(true);
    await turns();
    expect(said.up).toBe(false);
    committed();
    await turns();
    expect(said).toEqual({ up: true, painted: false });
  });

  it('is painted only when the frames come, however long after it is up', async () => {
    isHidden = true;
    const { said, committed } = watched();
    committed();
    await turns();
    expect(said).toEqual({ up: true, painted: false });
    // The window is opened: now there is something drawn to stand on.
    sight(false);
    frame();
    frame();
    await turns();
    expect(said.painted).toBe(true);
  });

  it('stops watching the page once it is up', async () => {
    const stop = jest.spyOn(AbortController.prototype, 'abort');
    const { said } = watched();
    frame();
    frame();
    await turns();
    expect(said.up).toBe(true);
    expect(stop).toHaveBeenCalledTimes(1);
  });
});
