/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { normalizeScenePerformance } from '../../../common/scenePerformance';
import type { IWallpaperDisplay } from '../../../common/wallpaper';
import {
  createArrangementStore,
  matchSavedScreens,
  parseArrangement,
  savedMonitorOf,
  type ISavedScreen,
} from '../../../main/wallpaper/arrangement';

const display = (
  id: number,
  x: number,
  label = '',
  width = 2560,
  height = 1440,
): IWallpaperDisplay => ({
  id,
  label,
  x,
  y: 0,
  width,
  height,
  primary: x === 0,
});

const saved = (
  displayId: number,
  monitor: IWallpaperDisplay,
  lookId = 'premium:alpine',
): ISavedScreen => ({
  displayId,
  choice: { lookId, wave: { height: 1, position: 0 }, motion: 'music' },
  claimedAt: 0,
  chosenIn: 'fluideq',
  monitor: savedMonitorOf(monitor),
});

describe('reading back what each monitor was set to show', () => {
  const file = {
    version: 1,
    pauseOnBattery: false,
    screens: [
      {
        displayId: 782843922,
        lookId: 'premium:aurora',
        wave: { height: 0.4, position: 0.65 },
        motion: 'calm',
        monitor: {
          label: 'Odyssey G5',
          x: 2560,
          y: 0,
          width: 2560,
          height: 1440,
        },
      },
    ],
  };

  it('takes the file as this app writes it', () => {
    expect(parseArrangement(file)).toEqual({
      pauseOnBattery: false,
      // A file from before the choice existed means what a fresh install means.
      performance: {
        frameRate: 'display',
        quality: 'auto',
      },
      // Drawn at that every-frame start, which nobody chose: thirty now.
      frameRate: 'thirty',
      cameraControl: {
        key: 'ctrl' as const,
        move: 'drag' as const,
        follow: false,
        orbit: 'off' as const,
      },
      tuning: {},
      // A file from before the dates were kept: each choice of unknown age.
      cleared: [],
      screens: [
        {
          displayId: 782843922,
          choice: {
            lookId: 'premium:aurora',
            wave: { height: 0.4, position: 0.65 },
            motion: 'calm',
          },
          claimedAt: 0,
          chosenIn: 'fluideq',
          monitor: {
            label: 'Odyssey G5',
            x: 2560,
            y: 0,
            width: 2560,
            height: 1440,
          },
        },
      ],
    });
  });

  // The window's way of moving a camera is kept beside the backgrounds; one
  // that is not a choice this app writes - a key it refuses - is the default.
  it('keeps the way a camera is moved, and reads an unknown one as Ctrl and a drag', () => {
    expect(
      parseArrangement({
        ...file,
        cameraControl: {
          key: 'code:KeyQ',
          move: 'move',
          follow: false,
          orbit: 'slow',
        },
      })?.cameraControl,
    ).toEqual({ key: 'code:KeyQ', move: 'move', follow: false, orbit: 'slow' });
    expect(
      parseArrangement({
        ...file,
        cameraControl: { key: 'code:F11', move: 'move' },
      })?.cameraControl,
    ).toEqual({ key: 'ctrl', move: 'move', follow: false, orbit: 'off' });
  });

  // Backgrounds drew at the window's rate until they had their own (Ivan,
  // 2026-11-30, "a todo trapo full fps"). A cap somebody chose there stays;
  // the every-frame start nobody chose becomes thirty, as a new install's.
  it('keeps the backgrounds’ own rate, and starts one from the window’s cap', () => {
    expect(
      parseArrangement({
        ...file,
        performance: { frameRate: 'thirty', quality: 'auto' },
        frameRate: 'display',
      })?.frameRate,
    ).toBe('display');
    const from = (windowRate: string) =>
      parseArrangement({
        ...file,
        performance: { frameRate: windowRate, quality: 'auto' },
      })?.frameRate;
    expect(from('sixty')).toBe('sixty');
    expect(from('thirty')).toBe('thirty');
    expect(from('display')).toBe('thirty');
    expect(from('fifteen')).toBe('thirty');
    // A rate this version does not offer is read as one from before it.
    expect(
      parseArrangement({
        ...file,
        performance: { frameRate: 'sixty', quality: 'auto' },
        frameRate: 'fifteen',
      })?.frameRate,
    ).toBe('sixty');
  });

  // Backgrounds set before waves and motions were kept were drawn with the
  // whole band, following the music, and come back that way.
  it('reads a file from before the wave and the motion as the whole band with the music', () => {
    const [screen] = file.screens;
    const { wave, motion, ...older } = screen;
    expect([wave.height, motion]).toEqual([0.4, 'calm']);
    expect(
      parseArrangement({ ...file, screens: [older] })?.screens[0].choice,
    ).toEqual({
      lookId: 'premium:aurora',
      wave: { height: 1, position: 0 },
      motion: 'music',
    });
  });

  // Every file written before the switch existed has no such field, and its
  // monitors keep what they were given, as they always did.
  it('keeps a monitor following the graph, and one from before as not following', () => {
    const [screen] = file.screens;
    const following = parseArrangement({
      ...file,
      screens: [{ ...screen, followsGraph: true }],
    });
    expect(following?.screens[0].choice.followsGraph).toBe(true);
    const switchedOff = parseArrangement({
      ...file,
      screens: [{ ...screen, followsGraph: false }],
    });
    expect(switchedOff?.screens[0].choice).not.toHaveProperty('followsGraph');
    expect(parseArrangement(file)?.screens[0].choice).not.toHaveProperty(
      'followsGraph',
    );
  });

  // A monitor's own time of day, kept beside its following; a file from
  // before it has none, and its scene plays at its author's hour.
  it('keeps a monitor’s own time of day, and drops one it cannot read', () => {
    const [screen] = file.screens;
    const own = parseArrangement({
      ...file,
      screens: [{ ...screen, daylight: { source: 'clock', daylight: 30 } }],
    });
    expect(own?.screens[0].choice.daylight).toEqual({
      source: 'clock',
      daylight: 30,
    });
    // Not a reason to forget the monitor: only the choice goes.
    const unknown = parseArrangement({
      ...file,
      screens: [{ ...screen, daylight: { source: 'moon', daylight: 30 } }],
    });
    expect(unknown?.screens).toHaveLength(1);
    expect(unknown?.screens[0].choice).not.toHaveProperty('daylight');
    expect(parseArrangement(file)?.screens[0].choice).not.toHaveProperty(
      'daylight',
    );
  });

  // Only "off" is ever written; a file from before the switch, or anything
  // else in its place, is a scene that answers the mouse — never a reason to
  // forget the monitor.
  it('keeps a monitor whose scene does not answer the mouse, and no other word', () => {
    const [screen] = file.screens;
    const off = parseArrangement({
      ...file,
      screens: [{ ...screen, interactive: false }],
    });
    expect(off?.screens[0].choice.interactive).toBe(false);
    ['yes', true, 1].forEach((interactive) => {
      const read = parseArrangement({
        ...file,
        screens: [{ ...screen, interactive }],
      });
      expect(read?.screens).toHaveLength(1);
      expect(read?.screens[0].choice).not.toHaveProperty('interactive');
    });
    expect(parseArrangement(file)?.screens[0].choice).not.toHaveProperty(
      'interactive',
    );
  });

  it('ignores the whole file when any of it is not what this app writes', () => {
    const [screen] = file.screens;
    const broken: unknown[] = [
      { ...file, version: 2 },
      { ...file, pauseOnBattery: 'no' },
      { ...file, screens: [{ ...screen, followsGraph: 'yes' }] },
      { ...file, screens: [{ ...screen, lookId: 'C:/scene.frag' }] },
      { ...file, screens: [{ ...screen, motion: 'loud' }] },
      { ...file, screens: [{ ...screen, wave: { height: 3, position: 0 } }] },
      {
        ...file,
        screens: [{ ...screen, monitor: { ...screen.monitor, width: 0 } }],
      },
      { ...file, screens: [screen, { ...screen, lookId: 'premium:ember' }] },
      {
        ...file,
        screens: Array.from({ length: 17 }, (_, id) => ({
          ...screen,
          displayId: id,
        })),
      },
      [],
      null,
    ];
    broken.forEach((raw) => expect(parseArrangement(raw)).toBeUndefined());
  });
});

describe('the file on disk', () => {
  let folder: string;
  const warn = jest.fn();
  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-wallpaper-'));
    warn.mockClear();
  });
  afterEach(() => fs.rmSync(folder, { recursive: true, force: true }));

  it('is nothing to bring back before a background was ever set, and says nothing about it', () => {
    expect(createArrangementStore(folder, { warn }).read()).toEqual({
      pauseOnBattery: true,
      performance: {
        frameRate: 'display',
        quality: 'auto',
      },
      // A new install's backgrounds draw thirty a second, as FluidWallpapers'.
      frameRate: 'thirty',
      cameraControl: {
        key: 'ctrl' as const,
        move: 'drag' as const,
        follow: false,
        orbit: 'off' as const,
      },
      tuning: {},
      screens: [],
      cleared: [],
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('gives back what was written, with each choice beside its monitor', () => {
    const store = createArrangementStore(folder, { warn });
    const right = display(782843922, 2560, 'Odyssey G5');
    const written = {
      pauseOnBattery: false,
      performance: {
        frameRate: 'sixty' as const,
        quality: 'full' as const,
      },
      // Not the window's rate: the backgrounds keep their own.
      frameRate: 'display' as const,
      cameraControl: {
        key: 'ctrl' as const,
        move: 'drag' as const,
        follow: false,
        orbit: 'off' as const,
      },
      tuning: {
        'premium:aurora': {
          params: { glow: 0.4 },
          response: { attack: 120 },
          wave: { height: 0.35, position: 0.6 },
        },
      },
      cleared: [],
      screens: [
        {
          ...saved(right.id, right),
          choice: {
            lookId: 'premium:aurora',
            wave: { height: 0.35, position: 0.6 },
            motion: 'calm' as const,
          },
        },
      ],
    };
    store.write(written);
    expect(store.read()).toEqual(written);
    const onDisk = JSON.parse(
      fs.readFileSync(path.join(folder, 'desktop-backgrounds.json'), 'utf8'),
    );
    expect(onDisk.screens[0]).toEqual({
      displayId: right.id,
      lookId: 'premium:aurora',
      wave: { height: 0.35, position: 0.6 },
      motion: 'calm',
      claimedAt: 0,
      chosenIn: 'fluideq',
      monitor: {
        label: 'Odyssey G5',
        x: 2560,
        y: 0,
        width: 2560,
        height: 1440,
      },
    });
  });

  it('gives back a monitor’s own time of day as it was written', () => {
    const store = createArrangementStore(folder, { warn });
    const right = display(782843922, 2560, 'Odyssey G5');
    const written = {
      pauseOnBattery: true,
      performance: normalizeScenePerformance(undefined),
      frameRate: 'thirty' as const,
      cameraControl: {
        key: 'ctrl' as const,
        move: 'drag' as const,
        follow: false,
        orbit: 'off' as const,
      },
      tuning: {},
      cleared: [],
      screens: [
        {
          ...saved(right.id, right),
          choice: {
            lookId: 'premium:aurora',
            wave: { height: 1, position: 0 },
            motion: 'music' as const,
            daylight: { source: 'brightness' as const, daylight: 45 },
          },
        },
      ],
    };
    store.write(written);
    expect(store.read().screens[0].choice.daylight).toEqual({
      source: 'brightness',
      daylight: 45,
    });
  });

  it('starts empty from a damaged file, and says why', () => {
    fs.writeFileSync(path.join(folder, 'desktop-backgrounds.json'), '{"vers');
    expect(createArrangementStore(folder, { warn }).read().screens).toEqual([]);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('finding each remembered monitor again', () => {
  const left = display(545559594, -2560, '', 2560, 1600);
  const middle = display(543719851, 0, 'Y27qf-30');
  const right = display(782843922, 2560, 'Odyssey G5');

  it('finds a monitor under the id it had', () => {
    const { matches, missing } = matchSavedScreens(
      [saved(right.id, right), saved(left.id, left, 'premium:aurora')],
      [left, middle, right],
    );
    expect(
      matches.map((match) => [match.saved.choice.lookId, match.display.id]),
    ).toEqual([
      ['premium:alpine', right.id],
      ['premium:aurora', left.id],
    ]);
    expect(missing).toEqual([]);
  });

  // A driver update, or a cable moved to another port, renumbers the outputs.
  it('finds a renumbered monitor by its name and resolution, nearest to where it stood', () => {
    const renumbered = { ...right, id: 1 };
    const twin = display(9, -5120, 'Odyssey G5');
    const { matches } = matchSavedScreens(
      [saved(right.id, right)],
      [twin, middle, renumbered],
    );
    expect(matches.map((match) => match.display.id)).toEqual([1]);
  });

  it('finds a nameless monitor only where it stood, at the same resolution', () => {
    const moved = { ...left, id: 12, x: -5120 };
    expect(
      matchSavedScreens([saved(left.id, left)], [moved]).missing,
    ).toHaveLength(1);
    const same = { ...left, id: 12 };
    expect(
      matchSavedScreens([saved(left.id, left)], [same]).matches,
    ).toHaveLength(1);
  });

  it('never puts two remembered backgrounds on one monitor', () => {
    const first = saved(100, right, 'premium:alpine');
    const second = saved(101, right, 'premium:aurora');
    const { matches, missing } = matchSavedScreens(
      [first, second],
      [{ ...right, id: 5 }],
    );
    expect(matches).toHaveLength(1);
    expect(missing).toHaveLength(1);
  });
});
