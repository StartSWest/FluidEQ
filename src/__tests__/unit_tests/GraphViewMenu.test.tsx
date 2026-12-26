import '@testing-library/jest-dom';
import type { ComponentProps } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import GraphLookChoices from 'renderer/graph/GraphLookChoices';
import GraphViewMenu from 'renderer/graph/GraphViewMenu';
import KaraokeSceneAppearanceControls from 'renderer/karaoke/KaraokeSceneAppearanceControls';
import {
  setKaraokeSceneBlur,
  setKaraokeSceneOpacity,
} from 'renderer/karaoke/karaokeSceneAppearance';
import { claimLookBarEditor } from 'renderer/graph/lookBar';
import type { TGraphCurve } from 'renderer/utils/graphStyle';
import {
  setWaveOrientation,
  useWaveOrientation,
} from 'renderer/utils/graphWaveOrientation';
import {
  readScenePerformance,
  resetScenePerformanceForTesting,
} from 'renderer/utils/scenePerformanceStore';

const renderMenuForSizing = (
  overrides: Partial<ComponentProps<typeof GraphViewMenu>> = {},
) =>
  render(
    <GraphViewMenu
      view="normal"
      onChangeView={jest.fn()}
      onCycleLook={jest.fn()}
      isWaveHidden={false}
      onToggleWave={jest.fn()}
      curveToggles={[]}
      hiddenCurves={[]}
      onToggleCurve={jest.fn()}
      isGridHidden={false}
      onToggleGrid={jest.fn()}
      waveHeight={1}
      onChangeWaveHeight={jest.fn()}
      wavePosition={0}
      onChangeWavePosition={jest.fn()}
      waveOrientation="up"
      overlayOpacity={1}
      onChangeOverlayOpacity={jest.fn()}
      overlayBlur={0}
      onChangeOverlayBlur={jest.fn()}
      minOverlayOpacity={0}
      maxOverlayBlur={40}
      // eslint-disable-next-line react/jsx-props-no-spreading -- a test's overrides of a thirty-prop component
      {...overrides}
    />,
  );

describe('what the View menu says of the keyboard, and what it has no switch for', () => {
  const keysOf = (name: string) =>
    [
      ...(screen
        .getByText(name)
        .closest('.graph-view-menu__slider')
        ?.querySelectorAll('kbd') ?? []),
    ].map((key) => key.textContent);

  it('has each row’s keys beside its name, and the direction’s only where there is one', () => {
    const { unmount } = renderMenuForSizing();
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(keysOf('Wave')).toEqual(['Ctrl+W', 'Ctrl+S']);
    expect(keysOf('Grid')).toEqual(['Ctrl+G']);
    expect(keysOf('Wave direction')).toEqual(['Ctrl+I']);
    // Read by its name alone.
    expect(screen.getByRole('checkbox', { name: 'Grid' })).toBeTruthy();
    unmount();
    renderMenuForSizing({ sceneLookId: 'premium:aurora' });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    expect(screen.queryByText('Wave direction')).toBeNull();
  });

  it('has the colourings and the automatic change, and no switch for the level meter', () => {
    renderMenuForSizing({
      lookChoices: <GraphLookChoices palette="level" isColouringOffered />,
    });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    const colouring = screen.getByRole('radiogroup', { name: 'Colouring' });
    expect(
      within(colouring).getByRole('radio', { name: 'Level' }),
    ).toHaveAttribute('aria-checked', 'true');
    const auto = screen.getByRole('radiogroup', {
      name: 'Automatic scene switching',
    });
    fireEvent.click(within(auto).getByRole('radio', { name: '30s' }));
    expect(within(auto).getByRole('radio', { name: '30s' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.queryByText('Level meter')).toBeNull();
  });
});

describe('GraphViewMenu curve toggles', () => {
  it('offers independent Karaoke appearance controls in normal View without editing the graph', () => {
    act(() => {
      setKaraokeSceneOpacity(1);
      setKaraokeSceneBlur(0);
    });
    const graphOpacity = jest.fn();
    const graphBlur = jest.fn();
    renderMenuForSizing({
      view: 'normal',
      sceneLookId: 'premium:aurora',
      hasPlaybackBackdrop: true,
      backdropControls: <KaraokeSceneAppearanceControls />,
      onChangeOverlayOpacity: graphOpacity,
      onChangeOverlayBlur: graphBlur,
    });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.change(screen.getByRole('slider', { name: 'See through' }), {
      target: { value: '75' },
    });
    fireEvent.change(screen.getByRole('slider', { name: 'Blur' }), {
      target: { value: '12' },
    });
    expect(window.localStorage.getItem('fluideq-karaoke-scene-opacity')).toBe(
      '0.25',
    );
    expect(window.localStorage.getItem('fluideq-karaoke-scene-blur')).toBe(
      '12',
    );
    expect(graphOpacity).not.toHaveBeenCalled();
    expect(graphBlur).not.toHaveBeenCalled();
  });
  it('offers see-through and blur for a Plus graph over Karaoke', () => {
    const opacity = jest.fn();
    const blur = jest.fn();
    renderMenuForSizing({
      view: 'fullscreen',
      sceneLookId: 'premium:aurora',
      hasPlaybackBackdrop: true,
      onChangeOverlayOpacity: opacity,
      onChangeOverlayBlur: blur,
    });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.change(screen.getByRole('slider', { name: 'See through' }), {
      target: { value: '75' },
    });
    fireEvent.change(screen.getByRole('slider', { name: 'Blur' }), {
      target: { value: '12' },
    });
    expect(opacity).toHaveBeenCalledWith(0.25);
    expect(blur).toHaveBeenCalledWith(12);
  });
  it('offers drawing controls for a Standard visualizer and saves them separately from Plus', () => {
    window.localStorage.removeItem('fluideq.standardPerformance');
    resetScenePerformanceForTesting();
    const plus = readScenePerformance('plus');
    const { unmount } = renderMenuForSizing();
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    // Two rows: the frame rate and the quality, nothing else to manage.
    expect(
      screen.getByRole('menuitem', { name: 'Frame rate Display rate' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Quality Auto' }));
    expect(
      screen.getByRole('menuitem', { name: 'Quality Balanced' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('menuitem', {
        name: /Resolution|Scaler|Smooth edges|Graphics card/,
      }),
    ).toBeNull();
    expect(readScenePerformance('standard').quality).toBe('balanced');
    expect(readScenePerformance('plus')).toEqual(plus);
    unmount();
    window.localStorage.removeItem('fluideq.standardPerformance');
    resetScenePerformanceForTesting();
  });

  it('shows every active curve in APO application order', () => {
    const onToggleCurve = jest.fn();
    const curveToggles: { curve: TGraphCurve; label: string }[] = [
      { curve: 'convolution', label: 'Headset convolution' },
      { curve: 'driver', label: 'Driver' },
      { curve: 'headphone', label: 'Headphone' },
      { curve: 'eq', label: 'EQ response' },
      { curve: 'voicing', label: 'Preset' },
      { curve: 'smart', label: 'Smart EQ' },
      { curve: 'custom', label: 'Custom FX' },
      { curve: 'total', label: 'Final output' },
    ];

    render(
      <GraphViewMenu
        view="normal"
        onChangeView={jest.fn()}
        onCycleLook={jest.fn()}
        isWaveHidden={false}
        onToggleWave={jest.fn()}
        curveToggles={curveToggles}
        hiddenCurves={['driver']}
        onToggleCurve={onToggleCurve}
        isGridHidden={false}
        onToggleGrid={jest.fn()}
        waveHeight={1}
        onChangeWaveHeight={jest.fn()}
        wavePosition={0}
        onChangeWavePosition={jest.fn()}
        waveOrientation="up"
        overlayOpacity={1}
        onChangeOverlayOpacity={jest.fn()}
        overlayBlur={0}
        onChangeOverlayBlur={jest.fn()}
        minOverlayOpacity={0}
        maxOverlayBlur={40}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    const menu = screen.getByRole('menu');
    // Every drawing is a named switch since 2026-11-16, its state on the
    // switch rather than a "Hide …"/"Show …" label; the top wave has none,
    // as it always shows.
    const switches = within(menu).getAllByRole('checkbox');
    const name = (row: HTMLElement) => row.getAttribute('aria-label');
    expect(switches.slice(0, curveToggles.length + 4).map(name)).toEqual([
      'Headset convolution',
      'Driver',
      'Headphone',
      'EQ response',
      'Preset',
      'Smart EQ',
      'Custom FX',
      'Final output',
      'EQ labels',
      'Legend',
      'Wave',
      'Grid',
    ]);
    expect(
      switches
        .slice(0, curveToggles.length)
        .map((row) => (row as HTMLInputElement).checked),
    ).toEqual(curveToggles.map(({ curve }) => curve !== 'driver'));
    expect(within(menu).queryByRole('checkbox', { name: /top wave/i })).toBe(
      null,
    );

    fireEvent.click(within(menu).getByRole('checkbox', { name: 'Driver' }));
    expect(onToggleCurve).toHaveBeenCalledWith('driver');
    expect(onToggleCurve).toHaveBeenCalledTimes(1);
  });

  // The wave's direction is four named choices, one of them chosen (Ivan,
  // 2026-12-17: "the mirror one is confusing ... a radio group"); it was one
  // row stepping through them and naming the next.
  it("names the wave's four directions and picks one by name", () => {
    act(() => setWaveOrientation('up'));
    const Probe = () => <output>{useWaveOrientation()}</output>;
    renderMenuForSizing();
    render(<Probe />);
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    const row = screen.getByRole('radiogroup', { name: 'Wave direction' });
    const choices = within(row).getAllByRole('radio');
    expect(choices.map((choice) => choice.textContent)).toEqual([
      'Up',
      'Down',
      'Both',
      'Centre',
    ]);
    // The control: the one in force is the one marked, before the press.
    expect(within(row).getByRole('radio', { name: 'Up' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText('up', { selector: 'output' })).toBeInTheDocument();
    fireEvent.click(within(row).getByRole('radio', { name: 'Centre' }));
    expect(
      screen.getByText('centred', { selector: 'output' }),
    ).toBeInTheDocument();
    act(() => setWaveOrientation('up'));
  });

  // View and Edit look unroll from the same side of the graph's bar: one
  // taking it shuts the other.
  it("shuts when Edit look takes the bar's side", () => {
    renderMenuForSizing();
    const trigger = screen.getByRole('button', { name: 'View' });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    act(() => claimLookBarEditor('style'));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('GraphViewMenu wave sliders', () => {
  it('keeps the pane a measurement: no wave sliders without a Plus scene', () => {
    renderMenuForSizing({ view: 'normal' });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));

    expect(screen.queryByLabelText('Wave height')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Wave position')).not.toBeInTheDocument();
  });

  it('offers both sliders in the pane while a Plus scene is on the plot', () => {
    const onChangeWaveHeight = jest.fn();
    const onChangeWavePosition = jest.fn();
    renderMenuForSizing({
      view: 'normal',
      sceneLookId: 'premium:aurora',
      onChangeWaveHeight,
      onChangeWavePosition,
    });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));

    const height = screen.getByLabelText('Wave height');
    const position = screen.getByLabelText('Wave position');
    expect(height).toBeEnabled();
    expect(position).toBeEnabled();

    fireEvent.change(height, { target: { value: '50' } });
    fireEvent.change(position, { target: { value: '40' } });
    expect(onChangeWaveHeight).toHaveBeenCalledWith(0.5);
    expect(onChangeWavePosition).toHaveBeenCalledWith(0.4);
  });
});

// The listening bands left the graph on 2026-11-16 (01afe84f6): no shaded
// columns over the plot, and no switch for them in this menu.
describe('GraphViewMenu listening bands', () => {
  it('offers no switch for them any more', () => {
    renderMenuForSizing();
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    // The menu is open and has its switches, so the absence below is the
    // row's and not a menu that never opened.
    expect(screen.getByRole('checkbox', { name: 'Grid' })).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: /listening bands/i }),
    ).toBeNull();
    expect(screen.queryByText(/listening bands/i)).toBeNull();
  });
});

// Where "Desktop background…" stood: desktop backgrounds are FluidWallpapers'
// (Ivan, 2026-12-04), so a scene on the graph points there, in one press.
describe('GraphViewMenu and FluidWallpapers', () => {
  const ask = /^Want a scene on your desktop\?\s*Get FluidWallpapers$/;

  it('points a Plus scene on the graph to FluidWallpapers, and closes on the press', () => {
    const open = jest.fn(() => Promise.resolve());
    window.electron = {
      ipcRenderer: { openFluidWallpapers: open },
    } as unknown as typeof window.electron;
    renderMenuForSizing({ sceneLookId: 'premium:aurora' });
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    fireEvent.click(screen.getByRole('menuitem', { name: ask }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menuitem', { name: ask })).toBeNull();
  });

  it('says nothing of it without a scene, where there is nothing to put there', () => {
    renderMenuForSizing();
    fireEvent.click(screen.getByRole('button', { name: 'View' }));
    // The control: the menu is open.
    expect(screen.getByRole('checkbox', { name: 'Grid' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: ask })).toBeNull();
    expect(screen.queryByText(/FluidWallpapers/)).toBeNull();
  });
});
