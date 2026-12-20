/**
 * @jest-environment jsdom
 *
 * A knob from the Store, as the app draws it (`PackDial`): its ring and
 * marks from the pack's numbers, on the app's own sweep, and its pictures as
 * layers that turn and light with the value.
 */

import '@testing-library/jest-dom';
import { cleanup, render } from '@testing-library/react';
import type { IKnobRecipe } from 'common/controlsPack';
import PackDial, { litLamps } from 'renderer/widgets/PackDial';
import { litLampColour } from 'renderer/widgets/packDialLamps';
import { controlsPack } from '../../utils/controlsPackKit';

const draw = (progress: number, overrides: Record<string, unknown> = {}) => {
  const pack = controlsPack('test-brass', overrides);
  const knob = pack.controls?.knob as IKnobRecipe;
  return render(
    <span className="knob knob--pk-test-brass">
      <PackDial
        pack={pack}
        knob={knob}
        progress={progress}
        arcStart={50}
        arcLength={Math.abs(progress - 50)}
        showsArc
        detents={[0, 50, 100]}
      />
    </span>,
  ).container;
};

afterEach(cleanup);

describe('a Store knob', () => {
  it('draws each of its pictures as a layer, said what it does', () => {
    const container = draw(50);
    const layers = container.querySelectorAll('.knob__layers .ctl-layer');
    expect(layers).toHaveLength(2);
    expect(layers[0]).toHaveClass('ctl-test-brass-k0');
    expect(layers[0]).toHaveAttribute('data-turn', 'still');
    expect(layers[1]).toHaveAttribute('data-turn', 'value');
  });

  it('turns its turning layers by the value from the middle of its travel, on the app’s 270° sweep', () => {
    const turn = (progress: number) =>
      (
        draw(progress).querySelector('.knob__layers') as HTMLElement
      ).style.getPropertyValue('--ctl-turn');
    expect(turn(50)).toBe('0deg');
    expect(turn(100)).toBe('135deg');
    expect(turn(0)).toBe('-135deg');
    cleanup();
    // And lights its lit ones by how far along it is.
    expect(
      (
        draw(25).querySelector('.knob__layers') as HTMLElement
      ).style.getPropertyValue('--ctl-lit'),
    ).toBe('0.25');
  });

  it('strokes its ring in its own colours, the value along the stretch the dial says', () => {
    const container = draw(75);
    const circles = [...container.querySelectorAll('svg circle')];
    // Three marks, the track, the value.
    expect(circles).toHaveLength(5);
    const track = circles[3];
    expect(track.getAttribute('stroke-dasharray')).toBe('75 25');
    expect(track).toHaveStyle({ stroke: 'var(--ctl-t0)' });
    const value = container.querySelector('svg g') as SVGGElement;
    // A quarter of the travel, from the middle.
    expect(value.getAttribute('stroke-dasharray')).toBe('18.75 100');
    expect(value.getAttribute('stroke-dashoffset')).toBe('-37.5');
  });

  it('cuts a lamp ring into lamps along the travel alone, and lights them through the value', () => {
    const container = draw(100, {
      knob: {
        layers: [{ picture: 'body' }],
        ring: {
          r: 30,
          track: [
            { width: 2, colour: 'text-faint', lamps: { count: 3, fill: 0.5 } },
          ],
          value: [
            { width: 2, colour: 'accent', lamps: { count: 3, fill: 0.5 } },
          ],
        },
      },
    });
    const lamps = container.querySelector('svg > circle') as SVGCircleElement;
    // Three lamps at the travel's start, middle and end, a step of 37.5
    // apart, each half a step long; the last gap runs on round the ring.
    expect(lamps.getAttribute('stroke-dasharray')).toBe(
      '18.75 18.75 18.75 18.75 18.75 100',
    );
    // Turned back by half a lamp, so each is centred on its step.
    expect(lamps.getAttribute('transform')).toBe('rotate(101.25 36 36)');
    // The value, from the middle to the end, lights the middle lamp and the
    // last, whole, each a stroke of its own centred on its place.
    const lit = [...container.querySelectorAll('svg > circle')].slice(1);
    expect(lit.map((lamp) => lamp.getAttribute('transform'))).toEqual([
      'rotate(236.25 36 36)',
      'rotate(371.25 36 36)',
    ]);
    expect(lit[0]).toHaveAttribute('stroke-dasharray', '18.75 100');
  });

  it('lights the lamps its stretch reaches, whole, and with no stretch the one it points at', () => {
    // Five lamps, at 0, 25, 50, 75 and 100, each 5 long: 2.5 either side.
    const five = { count: 5, fill: 0.2 };
    expect(litLamps(five, 62, 50, 0, false)).toEqual([2]);
    expect(litLamps(five, 72, 50, 22, true)).toEqual([2]);
    expect(litLamps(five, 73, 50, 23, true)).toEqual([2, 3]);
    expect(litLamps(five, 0, 0, 100, true)).toEqual([0, 1, 2, 3, 4]);
    // A bipolar dial at its middle: the stretch has no length, and the lamp under it lights.
    expect(litLamps(five, 50, 50, 0, true)).toEqual([2]);
  });

  it('runs its lit lamps from their colour to the one the pack says, and lifts the one it points at', () => {
    const container = draw(100, {
      knob: {
        layers: [{ picture: 'body' }],
        ring: {
          r: 30,
          track: [],
          value: [
            {
              width: 2,
              colour: 'accent',
              lamps: { count: 3, fill: 0.5, to: 'second', lift: 0.55 },
            },
          ],
        },
      },
    });
    const lit = [...container.querySelectorAll('svg > circle')].map(
      (lamp) => (lamp as SVGCircleElement).style.stroke,
    );
    expect(lit).toEqual([
      'color-mix(in oklab, var(--ctl-v0), var(--ctl-v0-to) 50%)',
      // The last lamp, where the dial stands: the run's end, lifted.
      'color-mix(in oklab, color-mix(in oklab, var(--ctl-v0), var(--ctl-v0-to) 100%), white 55%)',
    ]);
    // A ring that lifts its head keeps it lit where the stretch has not reached it.
    expect(
      litLamps({ count: 5, fill: 0.2, lift: 0.5 }, 63, 50, 13, true),
    ).toEqual([2, 3]);
    expect(litLamps({ count: 5, fill: 0.2 }, 63, 50, 13, true)).toEqual([2]);
  });

  it('marks a layer whose colour is added like light, for the sheet that blends it', () => {
    const container = draw(50, {
      knob: {
        layers: [
          { picture: 'body' },
          { picture: 'pointer', paint: 'accent', blend: 'add' },
        ],
      },
    });
    const [body, tint] = container.querySelectorAll('.knob__layers .ctl-layer');
    expect(body).not.toHaveAttribute('data-blend');
    expect(tint).toHaveAttribute('data-blend', 'add');
  });

  it('lays the layers that lie under its ring before the ring, and the rest after it', () => {
    const container = draw(50, {
      knob: {
        layers: [
          { picture: 'body', place: 'under' },
          { picture: 'pointer', turn: 'value' },
        ],
        ring: { r: 30, track: [], value: [{ width: 2, colour: 'accent' }] },
      },
    });
    const parts = [...(container.firstElementChild?.children ?? [])];
    expect(parts.map((part) => part.getAttribute('class'))).toEqual([
      'knob__layers knob__layers--under',
      'knob__dial',
      'knob__layers',
    ]);
    // Each keeps its place in the pack's list, which its class says.
    expect(parts[0].querySelector('.ctl-test-brass-k0')).not.toBeNull();
    expect(parts[2].querySelector('.ctl-test-brass-k1')).not.toBeNull();
    expect(parts[2].querySelector('.ctl-test-brass-k0')).toBeNull();
  });

  it('strokes a ring’s stroke at its own radius where it says one, the rest at the ring’s', () => {
    const container = draw(100, {
      knob: {
        layers: [{ picture: 'body' }],
        ring: {
          r: 28.6,
          track: [],
          value: [
            { width: 1.5, colour: 'accent' },
            {
              width: 4,
              colour: 'accent',
              r: 32,
              lamps: { count: 11, fill: 0.08 },
            },
          ],
        },
      },
    });
    const radii = [...container.querySelectorAll('svg circle')].map((circle) =>
      circle.getAttribute('r'),
    );
    expect(radii).toEqual(expect.arrayContaining(['28.6', '32']));
  });

  it('draws a ring’s lamps as the pack’s picture where it brings one: every lamp of the track, the lit ones of the value', () => {
    const shape = { picture: 'pointer', size: 3.6 };
    const container = draw(100, {
      knob: {
        layers: [{ picture: 'body' }],
        ring: {
          r: 30,
          track: [
            {
              width: 2,
              colour: 'text-faint',
              lamps: { count: 3, fill: 0.3, shape },
            },
          ],
          value: [
            {
              width: 2,
              colour: 'accent',
              lamps: { count: 3, fill: 0.3, shape: { ...shape, face: 'up' } },
            },
          ],
        },
      },
    });
    // No stretch of the line is drawn for either.
    expect(container.querySelectorAll('svg circle')).toHaveLength(0);
    const track = [
      ...container.querySelectorAll('.ctl-test-brass-kst0'),
    ] as HTMLElement[];
    expect(track).toHaveLength(3);
    expect(track[0]).toHaveStyle({ width: '5%', height: '5%' });
    // The first lamp stands at the sweep's start, low on the left, its top
    // turned out along the radius; the middle one straight up.
    expect(track[0].style.left).toBe('20.537%');
    expect(track[0].style.top).toBe('79.463%');
    expect(track[0].style.transform).toBe(
      'translate(-50%, -50%) rotate(225deg)',
    );
    expect(track[1].style.transform).toBe(
      'translate(-50%, -50%) rotate(360deg)',
    );
    // The value from the middle to the end lights the middle lamp and the
    // last, standing upright as the pack says.
    const lit = [
      ...container.querySelectorAll('.ctl-test-brass-ksv0'),
    ] as HTMLElement[];
    expect(lit).toHaveLength(2);
    expect(lit[0].style.transform).toBe('translate(-50%, -50%) rotate(0deg)');
  });

  it('colours a lit lamp by its place along the run, and lifts the one the dial points at', () => {
    const lamps = { count: 3, fill: 0.3, lift: 0.5 };
    expect(litLampColour(lamps, 1, '--ctl-v0', false)).toBe(
      'color-mix(in oklab, var(--ctl-v0), var(--ctl-v0-to) 50%)',
    );
    expect(litLampColour(lamps, 2, '--ctl-v0', true)).toBe(
      'color-mix(in oklab, color-mix(in oklab, var(--ctl-v0), var(--ctl-v0-to) 100%), white 50%)',
    );
  });
});
