/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

jest.mock('electron', () => ({ ipcMain: { handle: jest.fn() } }));

/* eslint-disable import/first -- the electron mock must be installed first */
import type { IScenePack } from '../../../common/scenePacks';
import {
  STUDIO_AGENT_SHAPES,
  type TStudioAgentShape,
} from '../../../common/studioAgent';
import { readDrawAnswer } from '../../../main/studioAgent/drawAnswer';
import { readLookRequest } from '../../../main/studioAgent/lookRequest';
import {
  createStudioTools,
  type TLookOutcome,
} from '../../../main/studioAgent/studioTools';
import { createViewsTool } from '../../../main/studioAgent/viewsTool';

/**
 * A closer look for the member's AI (Ivan, 2026-12-06: graphs "with real
 * frequencies that zoom with the graph"): look_at_scene's `closer` draws the
 * scene as a listener sees it after Ctrl and the wheel, with the grid laid
 * over it, so the AI can see bars split and peaks stay on their lines - what
 * the grid check measures, as a picture.
 */

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);

const MOMENT = {
  beatPhase: 0.02,
  barPhase: 0.5,
  tempo: 118,
  confidence: 1,
  kick: 0.95,
  snare: 0,
  hat: 0.8,
  intensity: 0.85,
  build: 0,
  drop: 0,
  drops: 1,
  balance: 0.1,
  width: 0.4,
  level: 0.6,
  beat: 0.9,
  accent: 0,
  voiceOpen: 0,
  voicePitch: 0,
  voiceSure: 0,
};

const drawn = (shape: TStudioAgentShape, extra: Record<string, unknown>) => ({
  ok: true,
  image: JPEG,
  ...STUDIO_AGENT_SHAPES[shape],
  drawMs: 4,
  renderWidth: 1920,
  renderHeight: 817,
  spectrumRect: [-1.2, 2.8, 0.27, 0.49],
  moment: MOMENT,
  ...extra,
});

describe('asking for a closer look', () => {
  test('is a look at the graph, whatever view the stage shows', () => {
    expect(
      readLookRequest({ closer: { hz: 1000, times: 4 } }, 'compact-player'),
    ).toEqual({
      shape: 'graph',
      sound: 'music',
      sliders: {},
      closer: { hz: 1000, times: 4 },
    });
  });

  test.each(['graph', 'ultra-wide-graph', 'full-screen'])(
    'may be asked of %s, which a listener can look closer at',
    (shape) => {
      expect(
        readLookRequest({ shape, closer: { hz: 70, times: 2.5 } }),
      ).toMatchObject({ shape, closer: { hz: 70, times: 2.5 } });
    },
  );

  test.each(['compact-player', 'compact-player-column', 'ultra-wide-window'])(
    'is refused on %s, which has no grid to look closer at',
    (shape) => {
      expect(
        readLookRequest({ shape, closer: { hz: 1000, times: 4 } }),
      ).toMatch(/^closer is a look at the graph/);
    },
  );

  test.each([
    [{ hz: 10, times: 4 }],
    [{ hz: 30000, times: 4 }],
    [{ hz: 1000, times: 0.5 }],
    [{ hz: 1000, times: 11 }],
    [{ hz: 1000 }],
    [{ times: 4 }],
    [{ hz: 1000, times: 4, at: 'bass' }],
    [{ hz: '1 kHz', times: 4 }],
    [[1000, 4]],
    ['1 kHz'],
  ])('%j is refused with the range it takes', (closer) => {
    expect(readLookRequest({ closer })).toBe(
      'closer must be { "hz": 20 to 20000, "times": 1 to 10 }.',
    );
  });

  test('look_at_views refuses one, and says where to ask', async () => {
    const asked: unknown[] = [];
    const views = createViewsTool({
      look: async (request) => {
        asked.push(request);
        return { ok: true };
      },
      describe: () => undefined,
      explain: () => ({ content: [], isError: true }),
    });
    const result = await views.call({ closer: { hz: 1000, times: 4 } });
    expect(asked).toEqual([]);
    expect(result.isError).toBe(true);
    const [words] = result.content;
    expect(words.type === 'text' && words.text).toMatch(
      /takes no closer: .* use look_at_scene/,
    );
    expect(
      Object.keys(
        (views.inputSchema as { properties: Record<string, unknown> })
          .properties,
      ),
    ).not.toContain('closer');
  });
});

describe('the window’s answer to a closer look', () => {
  const ask = { shape: 'graph' as const, closer: { hz: 1000, times: 4 } };

  test('carries the frequencies the plot ran over', () => {
    const answer = drawn('graph', { closerSpan: [387.3, 2585.6] });
    expect(readDrawAnswer(answer, ask)).toEqual(answer);
  });

  test.each([
    ['no span', undefined],
    ['a span the wrong way round', [2585.6, 387.3]],
    ['a span past what anyone hears', [0.5, 2585.6]],
    ['a span of one number', [387.3]],
    ['a span that is not numbers', ['387 Hz', '2.6 kHz']],
    ['a span with no number in it', [NaN, 2585.6]],
  ])('with %s is nothing the AI is shown', (_label, closerSpan) => {
    expect(readDrawAnswer(drawn('graph', { closerSpan }), ask)).toEqual({
      ok: false,
      reason: 'unavailable',
    });
  });

  test('to a look that was not closer, passes no span on', () => {
    const answer = drawn('graph', { closerSpan: [387.3, 2585.6] });
    const read = readDrawAnswer(answer, { shape: 'graph' });
    expect(read.ok).toBe(true);
    expect(read).not.toHaveProperty('closerSpan');
  });
});

describe('what the AI is told about a closer look', () => {
  const pack = {
    schema: 1,
    id: 'studio-line',
    version: 1,
    contract: 9,
    names: { en: 'Studio line' },
    fallbackStyle: 'bars',
    swatch: ['#000000', '#ffffff'],
    source: 'vec4 sceneColour(vec2 uv) { return vec4(uv, 0.0, 1.0); }',
    params: [],
    graph: true,
  } as unknown as IScenePack;

  const call = async (args: Record<string, unknown>) => {
    const outcome: TLookOutcome = {
      ok: true,
      pack,
      wave: { height: 1, position: 0 },
      camera: { yaw: 0, pitch: 0, zoom: 1 },
      answer: {
        ...drawn('graph', {}),
        spectrumRect: [-1.2, 2.8, 0.27, 0.49],
        ...(args.closer ? { closerSpan: [387.3, 2585.6] as const } : {}),
      } as Extract<TLookOutcome, { ok: true }>['answer'],
    };
    const [look] = createStudioTools({
      look: async () => outcome,
      hear: async () => 'no-window',
    });
    const result = await look.call(args);
    const [words] = result.content;
    return words.type === 'text' ? words.text : '';
  };

  test('how much closer, about what, and which frequencies the plot runs over', async () => {
    const said = await call({ closer: { hz: 1000, times: 4 } });
    expect(said).toMatch(
      /Looked 4 times closer about 1 kHz, .* the plot runs from 387 Hz to 2.59 kHz/,
    );
    // So the AI does not take the grid's lines for something it drew.
    expect(said).toMatch(/drawn over the picture by FluidEQ, not by the scene/);
  });

  test('says nothing of it for a look at the whole graph', async () => {
    expect(await call({})).not.toMatch(/times closer/);
  });
});
