/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The page tells main when somebody can see it, so that its process is raised
 * over the work of other programs: each time it starts being seen, after a
 * frame of it is drawn, and never while it is hidden.
 */

import { WINDOW_SEEN_CHANNEL } from 'common/windowMode';
import watchWindowSeen from 'renderer/shell/windowSeen';

let isHidden = false;
let frames: FrameRequestCallback[] = [];
const sendMessage = jest.fn();

const drawFrame = async () => {
  const due = frames;
  frames = [];
  due.forEach((frame) => frame(0));
  await Promise.resolve();
  await Promise.resolve();
};
const turn = (hidden: boolean) => {
  isHidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('the page that is seen', () => {
  let stop: () => void;

  beforeEach(() => {
    isHidden = false;
    frames = [];
    sendMessage.mockClear();
    jest.spyOn(document, 'hidden', 'get').mockImplementation(() => isHidden);
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
      frames.push(frame);
      return frames.length;
    });
    Object.assign(window, { electron: { ipcRenderer: { sendMessage } } });
  });

  afterEach(() => {
    stop();
    jest.restoreAllMocks();
  });

  it('says so at launch, once a frame of it is drawn', async () => {
    stop = watchWindowSeen();
    await drawFrame();
    expect(sendMessage).not.toHaveBeenCalled();
    await drawFrame();
    expect(sendMessage.mock.calls).toEqual([[WINDOW_SEEN_CHANNEL, []]]);
  });

  it('says nothing while hidden, and says it again when it is back', async () => {
    isHidden = true;
    stop = watchWindowSeen();
    await drawFrame();
    await drawFrame();
    expect(sendMessage).not.toHaveBeenCalled();
    turn(false);
    await drawFrame();
    await drawFrame();
    turn(true);
    await drawFrame();
    await drawFrame();
    turn(false);
    await drawFrame();
    await drawFrame();
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });
});
