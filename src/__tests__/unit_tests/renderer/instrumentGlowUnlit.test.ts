/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A worn wave's or meter's glow lights the figure, never what stands unlit
 * (2026-12-16): the glow was a shadow set round the whole drawing, so the
 * empty grid of Segments, Waterfall or Dots glowed with it and laid a pale
 * veil over the preset's name and the level read over the wave, and a
 * meter's unlit lamps glowed as brightly as its lit ones.
 */

import { WAVEFORM_STYLES } from 'common/waveformStyles';
import { METER_STYLES } from 'common/meterStyles';
import paintFlatMeter from 'renderer/waveformFlatPaint';
import { BODY_TINT, type IFlatMeterInput } from 'renderer/waveformFlatKit';
import {
  advanceFlatMeter,
  createFlatMeterState,
} from 'renderer/waveformFlatState';
import { drawChannel } from 'renderer/graph/meter/meterDraw';
import { createPen, type IMeterInks } from 'renderer/graph/meter/meterPaint';

const UNLIT = '#123456';

interface IDrawn {
  /** The paint it was drawn in, as the context held it. */
  paint: string;
  /** The shadow's blur it was drawn under. */
  blur: number;
}

/**
 * A 2D context that keeps its drawing state the way a canvas does - set,
 * saved and restored - and records every fill and stroke with the paint and
 * the shadow it was made under. Anything else a painter calls is a no-op.
 */
const recordingContext = () => {
  const drawn: IDrawn[] = [];
  let state: Record<string, unknown> = {
    fillStyle: '',
    strokeStyle: '',
    shadowBlur: 0,
    shadowColor: 'transparent',
    globalAlpha: 1,
    lineWidth: 1,
  };
  const saved: Record<string, unknown>[] = [];
  const paintOf = (value: unknown) =>
    typeof value === 'string' ? value : 'GRADIENT';
  const methods: Record<string, (...args: unknown[]) => unknown> = {
    save: () => {
      saved.push({ ...state });
    },
    restore: () => {
      state = saved.pop() ?? state;
    },
    fill: () => {
      drawn.push({
        paint: paintOf(state.fillStyle),
        blur: state.shadowBlur as number,
      });
    },
    fillRect: () => {
      drawn.push({
        paint: paintOf(state.fillStyle),
        blur: state.shadowBlur as number,
      });
    },
    stroke: () => {
      drawn.push({
        paint: paintOf(state.strokeStyle),
        blur: state.shadowBlur as number,
      });
    },
    strokeRect: () => {
      drawn.push({
        paint: paintOf(state.strokeStyle),
        blur: state.shadowBlur as number,
      });
    },
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    createRadialGradient: () => ({ addColorStop: () => undefined }),
    measureText: () => ({ width: 10 }),
  };
  const context = new Proxy(
    {},
    {
      get: (_target, key: string) =>
        key in methods ? methods[key] : (state[key] ?? (() => undefined)),
      set: (_target, key: string, value: unknown) => {
        state[key] = value;
        return true;
      },
    },
  ) as unknown as CanvasRenderingContext2D;
  return { context, drawn };
};

class RecordingPath2D {
  moveTo() {
    return this;
  }

  lineTo() {
    return this;
  }

  arc() {
    return this;
  }

  rect() {
    return this;
  }

  roundRect() {
    return this;
  }

  closePath() {
    return this;
  }

  bezierCurveTo() {
    return this;
  }
}

const isUnlit = ({ paint }: IDrawn) => paint.includes(UNLIT);

describe('a worn wave’s glow', () => {
  beforeEach(() => {
    Object.assign(globalThis, { Path2D: RecordingPath2D });
  });
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'Path2D');
  });

  const paint = (style: IFlatMeterInput['style'], glow: number) => {
    const state = createFlatMeterState();
    const bands = Array.from({ length: 64 }, (_, index) => (index % 7) / 6);
    // Twenty moments, so the styles that keep a past have one to draw.
    for (let frame = 0; frame < 20; frame += 1) {
      advanceFlatMeter(state, bands, [0.6, 0.4], 80, { value: 0 });
    }
    const { context, drawn } = recordingContext();
    paintFlatMeter(context, {
      style,
      box: { x: 0, y: 0, width: 400, height: 40 },
      ratio: 2,
      wave: Array.from({ length: 96 }, (_, index) => Math.sin(index / 5)),
      bands,
      state,
      ink: 'INK',
      light: 'LIGHT',
      unlit: UNLIT,
      body: BODY_TINT,
      meterTop: 12,
      glow,
    });
    return { context, drawn };
  };

  const FLAT_STYLES = WAVEFORM_STYLES.filter(
    (style): style is IFlatMeterInput['style'] => style !== 'recorder',
  );

  it.each(FLAT_STYLES)(
    '%s glows round its figure and nowhere unlit',
    (style) => {
      const { drawn } = paint(style, 8);
      expect(drawn.filter(isUnlit).every(({ blur }) => blur === 0)).toBe(true);
      // The control: the figure itself does glow.
      expect(drawn.some((each) => !isUnlit(each) && each.blur === 8)).toBe(
        true,
      );
    },
  );

  it.each(['segments', 'dots', 'heat', 'waterfall', 'level', 'beads'] as const)(
    '%s has an unlit grid or track to keep dark (the test is not empty)',
    (style) => {
      expect(paint(style, 8).drawn.some(isUnlit)).toBe(true);
    },
  );

  it('leaves the context without a shadow when it is done', () => {
    const { context } = paint('segments', 8);
    expect(context.shadowBlur).toBe(0);
  });

  it('draws nothing with a shadow when the pack has no glow', () => {
    const { drawn } = paint('segments', 0);
    expect(drawn.every(({ blur }) => blur === 0)).toBe(true);
  });
});

describe('a worn meter’s glow', () => {
  const inks: IMeterInks = {
    lit: (colour) => colour,
    zones: { hot: '#ffaa00', over: '#ff5500', clip: '#ff0000' },
    safe: '#00ffcc',
  };
  const own = {
    inks: {
      safe: '#00ffcc',
      hot: '#ffaa00',
      over: '#ff5500',
      clip: '#ff0000',
      well: '#101010',
      unlit: UNLIT,
    },
    glow: 4,
  };

  const draw = (style: (typeof METER_STYLES)[number]) => {
    const { context, drawn } = recordingContext();
    const pen = createPen(context, 2, 1000, inks);
    drawChannel(
      pen,
      { x: 0, y: 0, width: 14, height: 300 },
      { level: 0.5, peak: 0.6, zone: 'safe', peakZone: 'safe' },
      style,
      false,
      UNLIT,
      own,
    );
    return drawn;
  };

  it.each(METER_STYLES)(
    '%s glows round its reading and no unlit lamp',
    (style) => {
      const drawn = draw(style);
      expect(drawn.filter(isUnlit).every(({ blur }) => blur === 0)).toBe(true);
      expect(drawn.some((each) => !isUnlit(each) && each.blur > 0)).toBe(true);
    },
  );

  it.each(['segments', 'leds', 'stack', 'mercury', 'pulse'] as const)(
    '%s has unlit lamps to keep dark (the test is not empty)',
    (style) => {
      expect(draw(style).some(isUnlit)).toBe(true);
    },
  );
});
