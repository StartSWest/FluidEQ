/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createShareChannel } from '../../../main/desktopShare/shareChannel';
import { fakeLink, type IFakeLink } from '../../utils/desktopShareFakes';

// FluidEQ opens desktop sharing's pipe only while FluidWallpapers is
// installed, asked at four moments and never on a clock (FluidWallpapers'
// one-engine design, §5.2.4, §8.1).

const quiet = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

const setup = (installedAtFirst: boolean) => {
  let installed = installedAtFirst;
  const made: IFakeLink[] = [];
  const asked = jest.fn(() => installed);
  const channel = createShareChannel({
    installed: asked,
    makeLink: () => {
      const link = fakeLink();
      made.push(link);
      return link;
    },
    logger: quiet,
  });
  return {
    channel,
    made,
    asked,
    install: (next: boolean) => {
      installed = next;
    },
  };
};

describe("desktop sharing's channel", () => {
  it('opens nothing at launch without FluidWallpapers', () => {
    const { channel, made, asked } = setup(false);
    channel.start();
    expect(made).toEqual([]);
    expect(channel.link()).toBeUndefined();
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it('starts the link at launch with FluidWallpapers, and tells its listeners first', () => {
    const { channel, made } = setup(true);
    const heard: boolean[] = [];
    channel.onLink((link) => heard.push((link as IFakeLink).started));
    channel.start();
    expect(made).toHaveLength(1);
    expect(made[0].started).toBe(true);
    // Listeners hear of the link before it starts, so they miss nothing.
    expect(heard).toEqual([false]);
  });

  it('finds FluidWallpapers installed since launch at the next placement', () => {
    const { channel, made, install } = setup(false);
    channel.start();
    install(true);
    channel.trigger();
    expect(made).toHaveLength(1);
    expect(channel.link()).toBe(made[0]);
  });

  it('asks a link with no peer to listen or connect again at a placement', () => {
    const { channel, made } = setup(true);
    channel.start();
    channel.trigger();
    expect(made[0].retries).toBe(1);
    made[0].connect(['show']);
    channel.trigger();
    expect(made[0].retries).toBe(1);
  });

  it('hangs up on a FluidWallpapers that is no longer installed, at its handshake', () => {
    const { channel, made, install } = setup(true);
    channel.start();
    install(false);
    made[0].connect(['show']);
    expect(made[0].closedWith).toEqual(['other']);
    expect(channel.link()).toBeUndefined();
  });

  it('closes when the pipe breaks after FluidWallpapers was uninstalled, until a later yes', () => {
    const { channel, made, install } = setup(true);
    channel.start();
    made[0].connect(['show']);
    install(false);
    made[0].breakPipe();
    expect(made[0].closedWith).toEqual(['other']);
    expect(channel.link()).toBeUndefined();
    channel.trigger();
    expect(made).toHaveLength(1);
    install(true);
    channel.trigger();
    expect(made).toHaveLength(2);
  });

  it('keeps the link when the pipe breaks with FluidWallpapers still installed', () => {
    const { channel, made } = setup(true);
    channel.start();
    made[0].connect(['show']);
    made[0].breakPipe({ bye: 'quit' });
    expect(made[0].closedWith).toEqual([]);
    expect(channel.link()).toBe(made[0]);
  });

  it('does nothing before launch', () => {
    const { channel, made, asked } = setup(true);
    channel.trigger();
    expect(made).toEqual([]);
    expect(asked).not.toHaveBeenCalled();
  });
});
