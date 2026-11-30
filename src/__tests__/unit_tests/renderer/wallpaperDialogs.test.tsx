/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type {
  IWallpaperScreen,
  IWallpaperState,
} from '../../../common/wallpaper';
import WallpaperDialog from '../../../renderer/wallpaper/WallpaperDialog';
import WallpaperManageDialog from '../../../renderer/wallpaper/WallpaperManageDialog';
import { WallpaperStatus } from '../../../renderer/wallpaper/WallpaperControls';
import {
  pauseWallpaper,
  startWallpaper,
  stopWallpaper,
  useWallpaperState,
} from '../../../renderer/wallpaper/wallpaperStore';

jest.mock('../../../renderer/wallpaper/wallpaperStore', () => ({
  useWallpaperState: jest.fn(),
  useWallpaperMutation: () => ({ pending: false }),
  // Main's answer: every monitor asked for now shows the visualizer asked for.
  startWallpaper: jest.fn(
    async (asked: { lookId: string; displayIds: number[] }) => ({
      screens: asked.displayIds.map((displayId) => ({
        displayId,
        lookId: asked.lookId,
        phase: 'running',
      })),
    }),
  ),
  stopWallpaper: jest.fn(async () => ({ screens: [] })),
  pauseWallpaper: jest.fn(async () => ({ screens: [] })),
}));
// Aurora can be pictured; Alpine is a look with no frame anywhere, which
// keeps its maker's colours.
jest.mock('../../../renderer/wallpaper/wallpaperLooks', () => ({
  __esModule: true,
  default: () => (lookId: string) => ({
    name: lookId === 'premium:aurora' ? 'Aurora' : 'Alpine',
    swatch: ['#0b1f2c', '#00e5cf'],
    picture:
      lookId === 'premium:aurora'
        ? { lookId, version: '1' }
        : { lookId, version: '' },
  }),
}));
jest.mock('../../../renderer/graph/lookThumbnails', () => ({
  useLookThumbnail: (ref: { lookId: string; version: string }) =>
    ref.version
      ? { state: 'ready', url: `picture:${ref.lookId}` }
      : { state: 'none' },
}));
jest.mock('../../../renderer/utils/graphOverlaySettings', () => ({
  getWatchedGraphWave: () => ({ height: 0.75, position: 0.1 }),
  MIN_GRAPH_WAVE_HEIGHT: 0.05,
}));
// The Plus visualizer the graph shows, or none while it shows a free look.
let mockGraphLookId: string | undefined = 'premium:alpine';
jest.mock('../../../renderer/utils/graphStyle', () => ({
  useSceneLook: () => (mockGraphLookId ? { lookId: mockGraphLookId } : null),
}));

const displays: IWallpaperState['displays'] = [
  {
    id: 1,
    label: '',
    x: -2560,
    y: 0,
    width: 2560,
    height: 1600,
    primary: false,
  },
  {
    id: 2,
    label: 'Y27qf-30',
    x: 0,
    y: 0,
    width: 2560,
    height: 1440,
    primary: true,
  },
  {
    id: 3,
    label: 'Odyssey G5',
    x: 2560,
    y: 0,
    width: 2560,
    height: 1440,
    primary: false,
  },
];

const showing = (
  displayId: number,
  over: Partial<IWallpaperScreen> = {},
): IWallpaperScreen => ({
  displayId,
  lookId: 'premium:aurora',
  wave: { height: 0.4, position: 0.65 },
  motion: 'calm',
  phase: 'running',
  ...over,
});

const withScreens = (screens: IWallpaperScreen[]) =>
  jest.mocked(useWallpaperState).mockReturnValue({
    supported: true,
    displays,
    screens,
    pauseOnBattery: false,
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockGraphLookId = 'premium:alpine';
});

describe('choosing how a background moves', () => {
  it('starts on the music, and sets it calm on the chosen monitor with the graph’s wave', async () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    const music = screen.getByRole('radio', { name: /With the music/ });
    const calm = screen.getByRole('radio', { name: /Calm/ });
    expect(music).toBeChecked();
    expect(calm).not.toBeChecked();

    fireEvent.click(calm);
    expect(calm).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith({
      lookId: 'premium:alpine',
      displayIds: [2],
      pauseOnBattery: false,
      // A main that says no rate of its own: the dialog's start, thirty.
      frameRate: 'thirty',
      wave: { height: 0.75, position: 0.1 },
      motion: 'calm',
      followsGraph: true,
    });
    await screen.findByRole('dialog');
  });

  // Ivan, 2026-11-30: "set 30, 60 or display like the wallpapers app".
  it('sets every background at the rate chosen, opening on the one they draw at', () => {
    jest.mocked(useWallpaperState).mockReturnValue({
      supported: true,
      displays,
      screens: [],
      pauseOnBattery: false,
      frameRate: 'display',
    });
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    const rates = screen.getByRole('radiogroup', { name: 'Frame rate' });
    const display = within(rates).getByRole('radio', { name: 'Display' });
    const sixty = within(rates).getByRole('radio', { name: '60 fps' });
    expect(display).toBeChecked();
    expect(within(rates).getAllByRole('radio')).toHaveLength(3);

    fireEvent.click(sixty);
    expect(sixty).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ frameRate: 'sixty' }),
    );
  });

  it('sets it with the wave it was given, when it was given one', () => {
    withScreens([]);
    render(
      <WallpaperDialog
        lookId="premium:alpine"
        wave={{ height: 0.2, position: 0.9 }}
        onClose={jest.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({
        wave: { height: 0.2, position: 0.9 },
        motion: 'music',
      }),
    );
  });

  it('tunes the wave right there: its height and position are what the background is set with', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    const height = screen.getByRole('slider', { name: 'Wave height' });
    const position = screen.getByRole('slider', { name: 'Wave position' });
    // Opening on the graph's wave, as before there were sliders here.
    expect(height).toHaveValue('75');
    expect(position).toHaveValue('10');

    fireEvent.change(height, { target: { value: '40' } });
    fireEvent.change(position, { target: { value: '30' } });
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByText('30%')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ wave: { height: 0.4, position: 0.3 } }),
    );
  });

  it('lands the height on a quarter, a half or three quarters when the hand passes close', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    fireEvent.change(screen.getByRole('slider', { name: 'Wave height' }), {
      target: { value: '52' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ wave: { height: 0.5, position: 0.1 } }),
    );
  });

  it('opens on the wave a monitor already plays this visualizer with', () => {
    withScreens([showing(3)]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(screen.getByRole('slider', { name: 'Wave height' })).toHaveValue(
      '40',
    );
    expect(screen.getByRole('slider', { name: 'Wave position' })).toHaveValue(
      '65',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ wave: { height: 0.4, position: 0.65 } }),
    );
  });

  // The choice used to be made on two colours on a glass; it is made on a
  // frame of the scene, on the monitor it will play on.
  it('shows a frame of the visualizer on the monitor it will play on, and how it will move', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    const dialog = screen.getByRole('dialog');
    const pictures = [
      ...dialog.querySelectorAll('.wallpaper-monitor__picture'),
    ];
    expect(pictures.map((picture) => picture.getAttribute('src'))).toEqual([
      'picture:premium:aurora',
    ]);
    // The mark in its corner says the motion, in place of the silhouette that
    // stands in for a scene with no frame — over a picture it read as stripes.
    expect(dialog.querySelector('.wallpaper-monitor__motion')).toHaveAttribute(
      'data-motion',
      'music',
    );
    expect(
      dialog.querySelectorAll('.wallpaper-monitor__glass--pictured'),
    ).toHaveLength(1);

    fireEvent.click(screen.getByRole('radio', { name: /Calm/ }));
    expect(dialog.querySelector('.wallpaper-monitor__motion')).toHaveAttribute(
      'data-motion',
      'calm',
    );
  });

  it('keeps a visualizer’s colours on the monitor when there is no frame of it', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelectorAll('.wallpaper-monitor__picture')).toHaveLength(
      0,
    );
    expect(dialog.querySelectorAll('.wallpaper-monitor__motion')).toHaveLength(
      0,
    );
    expect(dialog.querySelector('.wallpaper-monitor__glass')).toBeTruthy();
  });

  it('opens on Calm when every monitor showing this visualizer is calm', () => {
    withScreens([showing(3), showing(1)]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(screen.getByRole('radio', { name: /Calm/ })).toBeChecked();
  });

  it('opens on the music when any monitor showing it follows the music', () => {
    withScreens([showing(3), showing(1, { motion: 'music' })]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(screen.getByRole('radio', { name: /With the music/ })).toBeChecked();
  });
});

// The graph's desktop button and the player's open this dialog, not the
// Manage one: the switch was only in Manage, where Ivan never looked for it.
describe('following the graph from the dialog the graph opens', () => {
  // On for the graph's own visualizer when no monitor shows it yet (Ivan,
  // 2026-09-29: "desktop same, all on: follow graph and pause on battery").
  it('sets the chosen monitors to follow the graph, and marks each on its tile', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    // The app's switch is a checkbox underneath, named by its label.
    const follow = screen.getByRole('checkbox', { name: 'Follow graph' });
    expect(follow).toBeChecked();
    // The chosen monitor says it will follow; the others do not.
    expect(
      screen.getByRole('checkbox', { name: /Y27qf-30/ }),
    ).toHaveAccessibleName(/Follow graph/);
    expect(
      screen.getByRole('checkbox', { name: /Odyssey G5/ }),
    ).not.toHaveAccessibleName(/Follow graph/);
    expect(
      screen.getByRole('dialog').querySelectorAll('.wallpaper-monitor__follow'),
    ).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ displayIds: [2], followsGraph: true }),
    );
  });

  // Main moves a follower onto the graph's visualizer the moment it is set,
  // so another one set to follow never reached the desktop (Ivan,
  // 2026-09-30: "put on desktop needs to put on desktop that scene not the
  // current one in graph and disable the follow graph").
  it('starts off for a visualizer the graph is not showing, and sets that one', () => {
    mockGraphLookId = 'premium:aurora';
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    expect(
      screen.getByRole('checkbox', { name: 'Follow graph' }),
    ).not.toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: /Y27qf-30/ }),
    ).not.toHaveAccessibleName(/Follow graph/);
    expect(
      screen.getByRole('dialog').querySelectorAll('.wallpaper-monitor__follow'),
    ).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({
        lookId: 'premium:alpine',
        displayIds: [2],
        followsGraph: false,
      }),
    );
  });

  it('starts off while the graph shows no Plus visualizer at all', () => {
    mockGraphLookId = undefined;
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    expect(
      screen.getByRole('checkbox', { name: 'Follow graph' }),
    ).not.toBeChecked();
  });

  // Picked by hand, it is sent as picked: the default decides only where the
  // switch starts.
  it('follows the graph when turned on for another visualizer', () => {
    mockGraphLookId = 'premium:aurora';
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Follow graph' }));
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ displayIds: [2], followsGraph: true }),
    );
  });

  it('sends the switch turned off as off, and marks no tile', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Follow graph' }));
    expect(
      screen.getByRole('checkbox', { name: /Y27qf-30/ }),
    ).not.toHaveAccessibleName(/Follow graph/);
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ displayIds: [2], followsGraph: false }),
    );
  });

  // Ivan, 2026-09-29: "always select by default the primary monitor" — even
  // where FluidEQ's own window stands, which the dialog used to pass over.
  it('chooses the primary monitor for a visualizer no monitor shows, even under FluidEQ', () => {
    jest.mocked(useWallpaperState).mockReturnValue({
      supported: true,
      displays: displays.map((display) =>
        display.primary ? { ...display, holdsWindow: true } : display,
      ),
      screens: [],
      pauseOnBattery: true,
    });
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    expect(screen.getByRole('checkbox', { name: /Y27qf-30/ })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ displayIds: [2], pauseOnBattery: true }),
    );
  });

  // Whatever the graph shows now: the dialog never changes a monitor's
  // following unseen.
  it('opens on when every monitor showing the visualizer already follows', () => {
    withScreens([
      showing(3, { followsGraph: true }),
      showing(1, { followsGraph: true }),
    ]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(
      screen.getByRole('checkbox', { name: 'Follow graph' }),
    ).toBeChecked();
  });

  // Positive control for the case above: one of them not following is off,
  // and what the switch shows is what setting it sends.
  it('opens off when any of them does not, and sends what it shows', () => {
    withScreens([showing(3, { followsGraph: true }), showing(1)]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(
      screen.getByRole('checkbox', { name: 'Follow graph' }),
    ).not.toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Set on 2 monitors' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ displayIds: [1, 3], followsGraph: false }),
    );
  });
});

describe('what each monitor shows', () => {
  it('switches a playing monitor between calm and the music, keeping its wave', () => {
    withScreens([
      showing(3),
      showing(2, { lookId: 'premium:alpine', motion: 'music' }),
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const rows = screen.getAllByRole('listitem');
    const odyssey = rows.find((row) => within(row).queryByText('Odyssey G5'));
    const middle = rows.find((row) => within(row).queryByText('Y27qf-30'));
    if (!odyssey || !middle) {
      throw new Error('each monitor should have its row');
    }
    const calmOnOdyssey = within(odyssey).getByRole('button', { name: 'Calm' });
    expect(calmOnOdyssey).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(middle).getByRole('button', { name: 'Calm' }),
    ).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(calmOnOdyssey);
    expect(startWallpaper).toHaveBeenCalledWith({
      lookId: 'premium:aurora',
      displayIds: [3],
      pauseOnBattery: false,
      wave: { height: 0.4, position: 0.65 },
      motion: 'music',
      followsGraph: false,
    });
  });

  // One monitor can follow the graph while the others keep what they were
  // given, so the switch is each row's own and changes nothing else about it.
  it('lets each monitor follow the graph on its own, keeping how it moves', () => {
    withScreens([
      showing(3),
      showing(2, {
        lookId: 'premium:alpine',
        motion: 'music',
        followsGraph: true,
      }),
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const rows = screen.getAllByRole('listitem');
    const odyssey = rows.find((row) => within(row).queryByText('Odyssey G5'));
    const middle = rows.find((row) => within(row).queryByText('Y27qf-30'));
    if (!odyssey || !middle) {
      throw new Error('each monitor should have its row');
    }
    const followOnOdyssey = within(odyssey).getByRole('button', {
      name: 'Follow graph',
    });
    const followOnMiddle = within(middle).getByRole('button', {
      name: 'Follow graph',
    });
    expect(followOnOdyssey).toHaveAttribute('aria-pressed', 'false');
    expect(followOnMiddle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(followOnOdyssey);
    expect(startWallpaper).toHaveBeenLastCalledWith({
      lookId: 'premium:aurora',
      displayIds: [3],
      pauseOnBattery: false,
      wave: { height: 0.4, position: 0.65 },
      motion: 'calm',
      followsGraph: true,
    });

    fireEvent.click(followOnMiddle);
    expect(startWallpaper).toHaveBeenLastCalledWith({
      lookId: 'premium:alpine',
      displayIds: [2],
      pauseOnBattery: false,
      wave: { height: 0.4, position: 0.65 },
      motion: 'music',
      followsGraph: false,
    });
  });

  it('offers a stopped monitor a retry that keeps how it moved, not a Calm switch', () => {
    withScreens([
      showing(3, { phase: 'error', error: 'host', followsGraph: true }),
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    expect(
      screen.queryByRole('button', { name: 'Calm' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Follow graph' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({
        displayIds: [3],
        motion: 'calm',
        followsGraph: true,
      }),
    );
  });

  // Nothing on disk remembers the failure any more, so another try is a real
  // attempt rather than meeting a refusal: the button has to be there.
  it('tells a monitor whose visualizer failed why, and offers another try', () => {
    withScreens([showing(3, { phase: 'error', error: 'refused' })]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const row = screen
      .getByText(/failed on this computer's graphics/)
      .closest('li');
    expect(row).not.toBeNull();
    expect(
      within(row as HTMLElement).getByRole('button', { name: 'Stop' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(startWallpaper).toHaveBeenCalledWith(
      expect.objectContaining({ displayIds: [3] }),
    );
  });

  it('carries each visualizer’s frame beside its line as well as on its monitor', () => {
    withScreens([showing(3), showing(2, { lookId: 'premium:alpine' })]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const dialog = screen.getByRole('dialog');
    const swatches = [...dialog.querySelectorAll('.wallpaper-screen__swatch')];
    expect(swatches).toHaveLength(2);
    // Aurora's line carries its frame; Alpine, with none, keeps its colours.
    expect(
      swatches.filter((swatch) => swatch.querySelector('img')),
    ).toHaveLength(1);
    expect(dialog.querySelectorAll('.wallpaper-monitor__picture')).toHaveLength(
      1,
    );
  });

  it('says Calm on the tile of a monitor playing calm', () => {
    withScreens([showing(3)]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    expect(
      screen.getByRole('img', { name: /Odyssey G5, Aurora/ }),
    ).toHaveTextContent('Calm');
  });
});

describe('the line beside the Visualizers title', () => {
  // Unplugged is waiting, not broken: its background comes back with it.
  it('does not raise an alarm for a monitor that is only unplugged', () => {
    withScreens([
      showing(2, { motion: 'music' }),
      showing(7, { phase: 'error', error: 'missing-display' }),
    ]);
    render(<WallpaperStatus />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Desktop background is playing',
    );
  });

  it('alarms for a monitor that stopped for a reason', () => {
    withScreens([showing(2, { phase: 'error', error: 'renderer' })]);
    render(<WallpaperStatus />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  // The line is cut short on screen, so the whole reason is on hover too.
  it('says a visualizer that failed here can be set again', () => {
    withScreens([showing(2, { phase: 'error', error: 'refused' })]);
    render(<WallpaperStatus />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Set it again to try it once more',
    );
    expect(
      screen.getByTitle(/failed on this computer's graphics/),
    ).toBeInTheDocument();
  });
});

/**
 * A monitor's own time of day, for while it does not follow the graph
 * (Ivan, 2026-11-08): Off with a Daylight set by hand, Brightness or Clock.
 */
describe('choosing a monitor’s time of day', () => {
  it('sets the chosen monitors on the clock, and sends none left untouched', () => {
    mockGraphLookId = undefined;
    withScreens([]);
    const { unmount } = render(
      <WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(jest.mocked(startWallpaper).mock.calls[0][0]).not.toHaveProperty(
      'daylight',
    );
    unmount();

    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    const clock = screen.getByRole('radio', { name: 'Clock' });
    fireEvent.click(clock);
    expect(clock).toHaveAttribute('aria-checked', 'true');
    // Given its time of day by the clock, the Daylight slider does not move.
    expect(screen.getByRole('slider', { name: 'Daylight' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenLastCalledWith(
      expect.objectContaining({
        displayIds: [2],
        followsGraph: false,
        daylight: expect.objectContaining({ source: 'clock' }),
      }),
    );
  });

  it('opens on the time of day the chosen monitor already has', () => {
    withScreens([showing(2, { daylight: { source: 'own', daylight: 35 } })]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(screen.getByRole('radio', { name: 'Off' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('slider', { name: 'Daylight' })).toHaveValue('35');
  });

  it('stands aside while the monitors follow the graph, and says why', () => {
    withScreens([]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    expect(
      screen.getByRole('checkbox', { name: 'Follow graph' }),
    ).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Clock' })).toBeDisabled();
    expect(screen.getByRole('slider', { name: 'Daylight' })).toBeDisabled();
    expect(
      screen.getByText(
        /follows the graph, so it takes the graph’s time of day/,
      ),
    ).toBeInTheDocument();
  });

  it('changes one monitor’s in place from its row, on letting go of the slider', () => {
    withScreens([showing(3, { daylight: { source: 'own', daylight: 20 } })]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const slider = screen.getByRole('slider', { name: 'Daylight' });
    fireEvent.change(slider, { target: { value: '50' } });
    fireEvent.change(slider, { target: { value: '60' } });
    // Nothing is sent while the slider is held: each step would be a whole
    // background set again.
    expect(startWallpaper).not.toHaveBeenCalled();
    fireEvent.pointerUp(slider);
    expect(startWallpaper).toHaveBeenCalledTimes(1);
    expect(startWallpaper).toHaveBeenLastCalledWith({
      lookId: 'premium:aurora',
      displayIds: [3],
      pauseOnBattery: false,
      wave: { height: 0.4, position: 0.65 },
      motion: 'calm',
      followsGraph: false,
      daylight: { source: 'own', daylight: 60 },
    });

    fireEvent.click(screen.getByRole('radio', { name: 'Brightness' }));
    expect(startWallpaper).toHaveBeenLastCalledWith(
      expect.objectContaining({
        displayIds: [3],
        daylight: expect.objectContaining({ source: 'brightness' }),
      }),
    );
  });
});

/**
 * Whether the chosen monitors' scenes answer the mouse over the bare desktop
 * (Ivan, 2026-11-09: "user can toogle if they want desktop iteration or not
 * ... right there at the destkop modal").
 */
describe('choosing whether a background answers the mouse', () => {
  it('starts on, sends none left untouched, and sends off when turned off', () => {
    withScreens([]);
    const { unmount } = render(
      <WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />,
    );
    const mouse = screen.getByRole('checkbox', { name: 'Interactive' });
    expect(mouse).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(jest.mocked(startWallpaper).mock.calls[0][0]).not.toHaveProperty(
      'interactive',
    );
    unmount();

    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Interactive' }));
    expect(
      screen.getByRole('checkbox', { name: 'Interactive' }),
    ).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(startWallpaper).toHaveBeenLastCalledWith(
      expect.objectContaining({ displayIds: [2], interactive: false }),
    );
  });

  it('opens off where the chosen monitor already has it off', () => {
    withScreens([showing(2, { interactive: false })]);
    render(<WallpaperDialog lookId="premium:aurora" onClose={jest.fn()} />);
    expect(
      screen.getByRole('checkbox', { name: 'Interactive' }),
    ).toHaveAttribute('aria-checked', 'false');
  });
});

/**
 * A Set main answers without the visualizer on the monitor asked for — a
 * request it could not take — stays open and says so. It used to close, and
 * the desktop stayed as it was with nothing said.
 */
describe('a set that does not take', () => {
  it('keeps the dialog open and says the monitor was not set', async () => {
    withScreens([]);
    jest
      .mocked(startWallpaper)
      .mockResolvedValueOnce({ screens: [] } as unknown as IWallpaperState);
    const onClose = jest.fn();
    render(<WallpaperDialog lookId="premium:aurora" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    expect(
      await screen.findByText(/could not be reached|couldn.t be reached/i),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  // The control: a set main answers with the monitor showing it closes.
  it('closes once main says the monitor shows it', async () => {
    withScreens([]);
    const onClose = jest.fn();
    render(<WallpaperDialog lookId="premium:aurora" onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Set background' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});

/**
 * A monitor another app plays is shown like FluidEQ's own (FluidWallpapers'
 * one-engine design, §6.2): its row and its tile, with no word for which app
 * plays it. FluidEQ's own controls stay off it until they reach that app.
 */
describe('a monitor the other app plays', () => {
  const theirs = showing(3, {
    lookId: 'studio:their-project',
    peer: { name: 'Velvet Bloom' },
  });

  it('is listed with the others, and none of our controls act on it', () => {
    withScreens([theirs, showing(2)]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    const odyssey = rows.find((row) => within(row).queryByText('Odyssey G5'));
    const middle = rows.find((row) => within(row).queryByText('Y27qf-30'));
    if (!odyssey || !middle) {
      throw new Error('each monitor should have its row');
    }
    expect(within(odyssey).queryAllByRole('button')).toEqual([]);
    expect(within(middle).getByRole('button', { name: 'Stop' })).toBeVisible();
    // Stop all would reach our one monitor only: it is that row's Stop.
    expect(screen.queryByRole('button', { name: 'Stop all' })).toBeNull();
  });

  it('counts in the line beside the title, and leaves Stop to our own', () => {
    withScreens([theirs, showing(2)]);
    render(<WallpaperStatus />);
    expect(screen.getByText('Playing on 2 monitors')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeVisible();
    withScreens([theirs]);
    render(<WallpaperStatus />);
    expect(screen.getByText('Desktop background is playing')).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Stop' })).toHaveLength(1);
  });
});

/**
 * Pause per monitor, and Pause all beside Stop all (FluidWallpapers'
 * one-engine design, §6.2, and its mockup's FluidEQ board): new in FluidEQ,
 * the same on its own monitors and on the ones another app plays.
 */
describe("pausing a monitor's background", () => {
  const rowOf = (label: string) => {
    const row = screen
      .getAllByRole('listitem')
      .find((each) => within(each).queryByText(label));
    if (!row) {
      throw new Error(`no row for ${label}`);
    }
    return row;
  };

  it('pauses one monitor from its row, and offers Resume, loud, once it is paused', () => {
    withScreens([
      showing(3),
      showing(2, { phase: 'paused', pauseReason: 'user', paused: true }),
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    fireEvent.click(
      within(rowOf('Odyssey G5')).getByRole('button', { name: 'Pause' }),
    );
    expect(pauseWallpaper).toHaveBeenCalledWith({
      displayIds: [3],
      paused: true,
    });
    const resume = within(rowOf('Y27qf-30')).getByRole('button', {
      name: 'Resume',
    });
    expect(resume).toHaveClass('button', 'small');
    expect(resume).not.toHaveClass('subtle');
    expect(within(rowOf('Y27qf-30')).getByText('Paused')).toBeVisible();
    fireEvent.click(resume);
    expect(pauseWallpaper).toHaveBeenLastCalledWith({
      displayIds: [2],
      paused: false,
    });
  });

  it('pauses every monitor at once, and resumes them all once all are paused', () => {
    withScreens([showing(3), showing(2)]);
    const { unmount } = render(<WallpaperManageDialog onClose={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause all' }));
    expect(pauseWallpaper).toHaveBeenLastCalledWith({ paused: true });
    unmount();
    withScreens([
      showing(3, { phase: 'paused', pauseReason: 'user', paused: true }),
      showing(2, { phase: 'paused', pauseReason: 'user', paused: true }),
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Resume all' }));
    expect(pauseWallpaper).toHaveBeenLastCalledWith({ paused: false });
  });

  it("pauses and stops a monitor the other app plays, when that app takes FluidEQ's word", () => {
    withScreens([
      showing(3, {
        lookId: 'studio:their-project',
        peer: { name: 'Velvet Bloom', reached: true },
        phase: 'paused',
      }),
      showing(2),
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const theirs = rowOf('Odyssey G5');
    fireEvent.click(within(theirs).getByRole('button', { name: 'Resume' }));
    expect(pauseWallpaper).toHaveBeenLastCalledWith({
      displayIds: [3],
      paused: false,
    });
    fireEvent.click(within(theirs).getByRole('button', { name: 'Stop' }));
    expect(stopWallpaper).toHaveBeenLastCalledWith([3]);
    // Both count toward the "all" buttons.
    expect(screen.getByRole('button', { name: 'Stop all' })).toBeVisible();
  });
});
