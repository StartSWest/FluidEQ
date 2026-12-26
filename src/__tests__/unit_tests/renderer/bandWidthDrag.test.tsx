/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { scaleLinear, scaleLog } from 'd3';
import { useState } from 'react';
import { DSP_DEFAULTS, type IEqSettings } from 'common/dsp/chain';
import { createDeviceDesk } from 'renderer/device/deviceDesk';
import type { IDevicePlace } from 'renderer/device/devicePiece';
import { DeviceDeskProvider } from 'renderer/device/deviceStage';
import DspEqDevice from 'renderer/dsp/DspEqDevice';
import BandWidthGrips from 'renderer/graph/BandWidthGrips';
import type { IEditableChartPoint } from 'renderer/graph/ChartController';
import useWidthInHand, {
  type IWidthPlaces,
} from 'renderer/graph/useWidthInHand';

/** What Blueprint says of its grips. */
const GRIP: IDevicePlace = {
  kind: 'drag',
  x: -5,
  y: -5,
  w: 10,
  h: 10,
  least: 21,
};
const WIDTH = 1100;

/** jsdom has no pointer events of its own: a mouse's, by a pointer's name. */
beforeAll(() => {
  Object.defineProperty(window, 'PointerEvent', {
    configurable: true,
    value: MouseEvent,
  });
});
afterAll(() => {
  Reflect.deleteProperty(window, 'PointerEvent');
});
const pointer = (
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  clientX: number,
  shiftKey = false,
) =>
  fireEvent(target, new MouseEvent(type, { bubbles: true, clientX, shiftKey }));
const PLOT = {
  xScale: scaleLog().domain([10, 20_000]).range([0, WIDTH]),
  yScale: scaleLinear().domain([-20, 20]).range([400, 0]),
  width: WIDTH,
  height: 400,
  left: 0,
  top: 0,
  plotLeft: 0,
  plotWidth: WIDTH,
  plotHeight: 400,
};

const mainGraph = ({
  places = { grip: GRIP },
  factor = 1,
  neighbour,
  ...over
}: Partial<IEditableChartPoint> & {
  places?: IWidthPlaces | null;
  factor?: number;
  /** Another band, at this many hertz and on the same level. */
  neighbour?: number;
} = {}) => {
  const asked: number[] = [];
  const spies = {
    onCommit: jest.fn(),
    onQualityWheel: jest.fn(),
    onHome: jest.fn(),
    onNeighbour: jest.fn(),
    onNeighbourPress: jest.fn(),
  };
  const Graph = () => {
    const [quality, setQuality] = useState(1.41);
    const point: IEditableChartPoint = {
      id: 'band',
      name: 'Peak',
      color: 'blue',
      mutedColor: 'grey',
      data: { x: 1000, y: 6 },
      parameters: { frequency: 1000, gain: 6, quality },
      selected: true,
      hovered: false,
      isEnabled: true,
      isLocked: false,
      onSelect: jest.fn(),
      onHover: jest.fn(),
      onChange: jest.fn(),
      onGainStep: jest.fn(),
      onCommit: spies.onCommit,
      onQualityWheel: spies.onQualityWheel,
      width: {
        factor,
        onHome: spies.onHome,
        onChange: (next) => {
          asked.push(next);
          setQuality(next);
        },
      },
      ...over,
    };
    const beside: IEditableChartPoint = {
      ...point,
      id: 'beside',
      data: { x: neighbour ?? 0, y: 6 },
      selected: false,
      onSelect: spies.onNeighbour,
      onCommit: jest.fn(),
    };
    const points = neighbour === undefined ? [point] : [point, beside];
    const width = useWidthInHand(points, places ?? undefined, PLOT);
    return (
      <svg>
        <g
          className="graph-edit-point"
          data-filter-id="beside"
          onPointerDown={({ clientX, clientY }) =>
            spies.onNeighbourPress(clientX, clientY)
          }
        />
        {width && <BandWidthGrips width={width} />}
      </svg>
    );
  };
  const { container } = render(<Graph />);
  const grip = (side: 'low' | 'high') => {
    const found = container.querySelector<SVGRectElement>(
      `[data-side="${side}"]`,
    );
    if (!found) {
      throw new Error(`no ${side} grip`);
    }
    found.setPointerCapture = jest.fn();
    found.releasePointerCapture = jest.fn();
    found.hasPointerCapture = jest.fn(() => true);
    return found;
  };
  /** The middle of a grip's far side, which its own size never moves. */
  const placeOf = (side: 'low' | 'high') => {
    const found = grip(side);
    const x = Number(found.getAttribute('x'));
    return side === 'low' ? x : x + Number(found.getAttribute('width'));
  };
  return { asked, grip, placeOf, container, ...spies };
};

describe('the two grips of a band on the main graph', () => {
  it('set its Q as they are pulled, stay under the hand, and are one edit', () => {
    const { asked, grip, placeOf, onCommit } = mainGraph();
    const from = { low: placeOf('low'), high: placeOf('high') };
    // The control: a hand that has taken hold of nothing moves nothing.
    pointer(grip('high'), 'pointermove', 900);
    expect(asked).toEqual([]);

    pointer(grip('high'), 'pointerdown', 600);
    expect(asked).toEqual([]);
    [610, 625, 650].forEach((clientX) =>
      pointer(grip('high'), 'pointermove', clientX),
    );
    expect(asked).toHaveLength(3);
    expect(asked[2]).toBeLessThan(asked[1]);
    expect(asked[0]).toBeLessThan(1.41);
    expect(onCommit).not.toHaveBeenCalled();
    // Within what a Q of two decimals can say.
    expect(placeOf('high') - from.high).toBeCloseTo(50, 0);
    expect(from.low - placeOf('low')).toBeCloseTo(50, 0);

    pointer(grip('high'), 'pointerup', 650);
    expect(onCommit).toHaveBeenCalledTimes(1);
    pointer(grip('high'), 'pointermove', 700);
    expect(asked).toHaveLength(3);
  });

  it('go four times finer with Shift', () => {
    const travelled = (shiftKey: boolean) => {
      const { grip, placeOf } = mainGraph();
      const from = placeOf('low');
      pointer(grip('low'), 'pointerdown', 500);
      pointer(grip('low'), 'pointermove', 460, shiftKey);
      return from - placeOf('low');
    };
    expect(travelled(false)).toBeCloseTo(40, 0);
    expect(travelled(true)).toBeCloseTo(10, 0);
  });

  it('set the band’s own Q where Band Q has it play another', () => {
    const narrowed = mainGraph({ factor: 1.5 });
    const plain = mainGraph();
    expect(narrowed.placeOf('high')).toBeLessThan(plain.placeOf('high'));
    const from = narrowed.placeOf('high');
    pointer(narrowed.grip('high'), 'pointerdown', 0);
    pointer(narrowed.grip('high'), 'pointermove', 30);
    expect(narrowed.placeOf('high') - from).toBeCloseTo(30, 0);
  });

  it('are one slider for the keyboard and a screen reader', () => {
    const { asked, onHome, onQualityWheel, grip } = mainGraph();
    const slider = screen.getByRole('slider', { name: 'Quality (Q)' });
    expect(slider).toHaveAttribute('tabindex', '0');
    expect(slider).toHaveAttribute('aria-valuenow', '1.41');
    // A theme may draw no figure: there the tooltip names it.
    expect(slider).toHaveAttribute('data-tooltip', 'Quality (Q)');
    expect(fireEvent.keyDown(slider, { key: 'ArrowRight' })).toBe(false);
    fireEvent.keyDown(slider, { key: 'ArrowDown', shiftKey: true });
    expect(asked).toEqual([1.51, 1.5]);
    expect(slider).toHaveAttribute('aria-valuetext', 'Q 1.5');
    expect(fireEvent.keyDown(slider, { key: 'Tab' })).toBe(true);
    fireEvent.doubleClick(grip('low'));
    expect(onHome).toHaveBeenCalledTimes(1);
    fireEvent.wheel(slider, { deltaY: -100, ctrlKey: true });
    fireEvent.wheel(slider, { deltaY: -100 });
    expect(onQualityWheel.mock.calls).toEqual([[1]]);
  });

  it.each([{ isEnabled: false }, { isLocked: true }])(
    'rest with a band that is out of the sound: %j',
    (state) => {
      const { asked, onCommit, onHome, grip } = mainGraph(state);
      const slider = screen.getByRole('slider');
      expect(slider).toHaveAttribute('aria-disabled', 'true');
      expect(slider).toHaveAttribute('tabindex', '-1');
      pointer(grip('high'), 'pointerdown', 600);
      pointer(grip('high'), 'pointermove', 650);
      pointer(grip('high'), 'pointerup', 650);
      fireEvent.keyDown(slider, { key: 'ArrowUp' });
      fireEvent.doubleClick(grip('high'));
      expect(asked).toEqual([]);
      expect(onCommit).not.toHaveBeenCalled();
      expect(onHome).not.toHaveBeenCalled();
    },
  );

  describe('upon the next band’s own node', () => {
    // Where a Q of 1.41 ends its width, half an octave up.
    const upon = 1000 * Math.SQRT2;
    const press = (hz: number, [x, y]: readonly [number, number]) => {
      const graph = mainGraph({ neighbour: hz });
      const move = (type: 'pointerdown' | 'pointermove' | 'pointerup') => {
        const [dx, dy] = type === 'pointerdown' ? [0, 0] : [x, y];
        fireEvent(
          graph.grip('high'),
          new MouseEvent(type, {
            bubbles: true,
            clientX: 650 + dx,
            clientY: 140 + dy,
          }),
        );
      };
      move('pointerdown');
      move('pointermove');
      return { ...graph, letGo: () => move('pointerup') };
    };

    it('pull the width when the hand goes sideways', () => {
      const { asked, onNeighbour, onNeighbourPress, letGo, onCommit } = press(
        upon,
        [20, 3],
      );
      expect(asked).toHaveLength(1);
      letGo();
      expect(onCommit).toHaveBeenCalledTimes(1);
      expect(onNeighbour).not.toHaveBeenCalled();
      expect(onNeighbourPress).not.toHaveBeenCalled();
    });

    it('hand the press on to that band when it goes up or down', () => {
      const { asked, onNeighbourPress, onCommit } = press(upon, [3, -20]);
      expect(onNeighbourPress.mock.calls).toEqual([[650, 140]]);
      expect(asked).toEqual([]);
      expect(onCommit).not.toHaveBeenCalled();
    });

    it('pick that band when it goes nowhere', () => {
      const { asked, onNeighbour, letGo } = press(upon, [1, 1]);
      letGo();
      expect(onNeighbour).toHaveBeenCalledTimes(1);
      expect(asked).toEqual([]);
    });

    // The control: a band further off has no say in the same three moves.
    it('are only a grip where no band is', () => {
      const { asked, onNeighbour, onNeighbourPress, letGo } = press(
        upon * 2,
        [3, -20],
      );
      letGo();
      expect(asked).toHaveLength(1);
      expect(onNeighbour).not.toHaveBeenCalled();
      expect(onNeighbourPress).not.toHaveBeenCalled();
    });
  });

  it('are drawn by the graph itself where no theme draws them', () => {
    const { container, placeOf } = mainGraph({ places: {} });
    expect(container.querySelector('.graph-width__mark')).toHaveTextContent(
      'Q 1.41',
    );
    expect(placeOf('high')).toBeGreaterThan(0);
  });

  it('are left to a theme that draws them, and wait to know whether it does', () => {
    expect(
      mainGraph().container.querySelector('.graph-width__mark'),
    ).toBeNull();
    const waiting = mainGraph({ places: null });
    expect(waiting.container.querySelector('.graph-width')).toBeNull();
  });
});

describe('the same grips on a theme’s Equaliser', () => {
  const BAND = 7;
  const LAYER = document.createElement('div');

  const equaliser = (hasGrips: boolean) => {
    const desk = createDeviceDesk();
    document.body.append(LAYER);
    desk.setLayer(LAYER);
    desk.setPlan({
      width: 948,
      height: 735,
      places: hasGrips
        ? {
            'curve.width': {
              kind: 'drag',
              x: 72,
              y: 110,
              w: 808,
              h: 244,
              least: 21,
            },
          }
        : {},
    });
    const patches: number[] = [];
    const onCommit = jest.fn();
    const Page = () => {
      const [eq, setEq] = useState<IEqSettings>(DSP_DEFAULTS.eq);
      return (
        <DeviceDeskProvider value={desk}>
          <DspEqDevice
            eq={eq}
            sampleRate={48_000}
            matched
            active={BAND}
            shown={BAND}
            onSelect={jest.fn()}
            onPatch={(at, next) => {
              patches.push(next.quality ?? NaN);
              setEq((was) => ({
                ...was,
                bands: was.bands.map((band, index) =>
                  index === at ? { ...band, ...next } : band,
                ),
              }));
            }}
            onCommit={onCommit}
          />
        </DeviceDeskProvider>
      );
    };
    render(<Page />);
    const edges = () => desk.controls.get('band.edges')?.value as number[];
    return { desk, patches, onCommit, edges };
  };

  it('are pulled by hertz, and stand where they were pulled to', () => {
    const { desk, patches, onCommit, edges } = equaliser(true);
    const [low, high] = edges();
    const { frequency, quality } = DSP_DEFAULTS.eq.bands[BAND];
    expect(low).toBeLessThan(frequency);
    expect(high).toBeGreaterThan(frequency);
    const drag = () => {
      const now = desk.drags.get('curve');
      if (!now) {
        throw new Error('no curve');
      }
      return now;
    };
    const part = { id: 'width.high' };
    // The control: with nothing taken hold of, a place means nothing.
    drag().onDrag({ hz: high * 1.5 }, part, false);
    expect(patches).toEqual([]);

    act(() => drag().onTake?.(part));
    act(() => drag().onDrag({ hz: high * 1.2 }, part, false));
    expect(patches).toHaveLength(1);
    expect(patches[0]).toBeLessThan(quality);
    expect(edges()[1] / high).toBeCloseTo(1.2, 1);
    expect(low / edges()[0]).toBeCloseTo(1.2, 1);
    expect(onCommit).not.toHaveBeenCalled();
    act(() => drag().onEnd(part));
    expect(onCommit).toHaveBeenCalledTimes(1);

    act(() => drag().onDouble?.(part));
    expect(patches[1]).toBe(quality);
    act(() => {
      expect(drag().onNotch?.('width.low', 1)).toBe(true);
      expect(drag().onNotch?.('band.2', 1)).toBe(false);
    });
    const slider = screen.getByRole('slider', { name: 'Quality (Q)' });
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(patches).toHaveLength(4);
    expect(patches[3]).toBeGreaterThan(patches[2]);
  });

  it('say nothing and hold nothing in the other themes', () => {
    const { desk, edges, patches } = equaliser(false);
    expect(edges()).toBeUndefined();
    expect(screen.queryByRole('slider')).toBeNull();
    expect(desk.drags.get('curve')?.onNotch?.(`band.${BAND}`, 1)).toBe(false);
    expect(patches).toEqual([]);
  });
});
