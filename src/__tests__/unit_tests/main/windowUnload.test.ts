/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A window put away lets its page go only when nothing holds it: not the
 * page, which has to have spoken first, and not main (`windowUnload.ts`).
 * Every "kept" case stands beside the one change that then lets it go, so a
 * controller that never unloads fails as surely as one that always does.
 */
import { createWindowUnload } from '../../../main/windowUnload';

const controller = () => {
  const unload = jest.fn();
  const log = jest.fn();
  return { unload, log, windowUnload: createWindowUnload({ unload, log }) };
};

describe('letting the page of a window put away go', () => {
  it('lets it go once put away with a page that holds nothing', () => {
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid([]);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.putAway(true);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('waits for the page to speak: a page still loading is not idle', () => {
    const { unload, windowUnload } = controller();
    windowUnload.putAway(true);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.pageSaid([]);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('keeps it while the page holds it, and lets go when it stops', () => {
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid(['player']);
    windowUnload.putAway(true);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.pageSaid(['player', 'maker']);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.pageSaid([]);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('keeps it while main holds it, for as long as any one does', () => {
    const { unload, windowUnload } = controller();
    windowUnload.hold('sound-agent', true);
    windowUnload.hold('studio-agent', true);
    windowUnload.pageSaid([]);
    windowUnload.putAway(true);
    windowUnload.hold('sound-agent', false);
    expect(unload).not.toHaveBeenCalled();
    // Said again as it stands: still held.
    windowUnload.hold('studio-agent', true);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.hold('studio-agent', false);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('never lets the page of a window on screen go', () => {
    const { unload, windowUnload } = controller();
    windowUnload.putAway(true);
    windowUnload.putAway(false);
    windowUnload.pageSaid([]);
    expect(unload).not.toHaveBeenCalled();
    // POSITIVE CONTROL: the same page, put away again.
    windowUnload.putAway(true);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('counts a page that left as one loading until the next speaks', () => {
    // A crash or a reload behind the tray: the old page's "nothing" says
    // nothing about the page coming up in its place.
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid([]);
    windowUnload.pageLeft();
    windowUnload.putAway(true);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.hold('sound-agent', false);
    expect(unload).not.toHaveBeenCalled();
    windowUnload.pageSaid([]);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('asks nothing more of a page that is gone', () => {
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid([]);
    windowUnload.putAway(true);
    expect(unload).toHaveBeenCalledTimes(1);
    // It went: what is loaded in its place has said nothing.
    windowUnload.pageLeft();
    windowUnload.hold('studio-agent', true);
    windowUnload.hold('studio-agent', false);
    windowUnload.putAway(true);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('lets go again of a page brought back behind a window still away', () => {
    // Loaded for something asked of it from the tray, with the window never
    // opened: once it holds nothing it goes as the one before it did.
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid([]);
    windowUnload.putAway(true);
    windowUnload.pageLeft();
    windowUnload.pageSaid(['chat']);
    expect(unload).toHaveBeenCalledTimes(1);
    windowUnload.pageSaid([]);
    expect(unload).toHaveBeenCalledTimes(2);
  });

  it('keeps the page of a window that was opened again', () => {
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid([]);
    windowUnload.putAway(true);
    windowUnload.putAway(false);
    windowUnload.pageSaid([]);
    expect(unload).toHaveBeenCalledTimes(1);
  });

  it('lets go of a page that stayed because the window came back as it was asked to go', () => {
    // Opened again while its picture was being taken: the page never left,
    // and what it said still stands the next time the window is put away.
    const { unload, windowUnload } = controller();
    windowUnload.pageSaid([]);
    windowUnload.putAway(true);
    windowUnload.putAway(false);
    windowUnload.putAway(true);
    expect(unload).toHaveBeenCalledTimes(2);
  });

  it('says what keeps the page of a window put away, once each time', () => {
    const { log, windowUnload } = controller();
    windowUnload.pageSaid(['maker']);
    windowUnload.hold('sound-agent', true);
    windowUnload.putAway(true);
    expect(log).toHaveBeenCalledWith(
      'The window is put away and keeps its page for: maker, sound-agent.',
    );
    log.mockClear();
    windowUnload.hold('studio-agent', true);
    // Said again as it stands: nothing new was put away.
    windowUnload.putAway(true);
    expect(log).not.toHaveBeenCalled();
  });
});
