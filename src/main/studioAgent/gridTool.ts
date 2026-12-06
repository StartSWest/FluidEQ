/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  judgeGrid,
  type IGridCase,
  type IGridCaseReading,
  type IGridCaseVerdict,
  type IGridVerdict,
} from '../../common/sceneGridCheck';
import type { IScenePack } from '../../common/scenePacks';
import { LOOK_SCHEMA, readLookRequest, type ILookRequest } from './lookRequest';
import type { IMcpTool, IMcpToolResult } from './mcpProtocol';

/**
 * `check_grid`: whether a graph scene (`common/sceneGraph.ts`) draws every
 * frequency over the EQ graph's line for it - measured, never judged by eye
 * from a picture (Ivan, 2026-12-06: the graph scenes have to match the
 * grid's frequencies, checked deterministically, AI-made scenes included).
 *
 * The window plays the scene pure tones and reads where it lit
 * (`studio/studioGridCheck.ts`); the judge is the one Publish holds a graph
 * scene to (`common/sceneGridCheck.ts`), so what this calls a pass is what
 * Publish lets through. English, like every tool's words: read by a model.
 */

const GRID_KEYS = ['folder', 'sliders', 'palettes', 'colours', 'wave'];

export const GRID_SCHEMA = {
  ...LOOK_SCHEMA,
  properties: Object.fromEntries(
    Object.entries(LOOK_SCHEMA.properties).filter(([key]) =>
      GRID_KEYS.includes(key),
    ),
  ),
};

/** What check_grid needs of a look that drew. */
export interface IGridDrawn {
  pack: IScenePack;
  image: Uint8Array;
  grid?: IGridCaseReading[];
}

export interface IGridToolDeps<TOutcome> {
  look(request: ILookRequest): Promise<TOutcome>;
  /** A look that drew; undefined when it failed. */
  drawnOf(outcome: TOutcome): IGridDrawn | undefined;
  /** A look that failed, in look_at_scene's words. */
  explain(outcome: TOutcome): IMcpToolResult;
}

const failure = (words: string): IMcpToolResult => ({
  content: [{ type: 'text', text: words }],
  isError: true,
});

/** 27 Hz, 387 Hz, 2.59 kHz, 20 kHz. */
const hzName = (hz: number) =>
  hz >= 1000
    ? `${Number((hz / 1000).toPrecision(3))} kHz`
    : `${Math.round(hz)} Hz`;

const octaves = (value: number) =>
  `${value >= 0 ? '+' : '-'}${Math.abs(value).toFixed(2)} octave`;

const PANEL_NAMES: Record<string, string> = {
  graph: 'the EQ graph',
  'ultra-wide-graph': 'the ultra-wide graph',
  'compact-player': "the Compact player's picture",
  'full-screen': 'full screen',
};

const placeOf = ({ shape, range, closer }: IGridCase) => {
  const span = `${hzName(range[0])}-${hzName(range[1])}`;
  const panel = PANEL_NAMES[shape] ?? shape;
  return closer
    ? `${panel}, looking ${closer.times} times closer about ${hzName(closer.hz)} (${span} across)`
    : `${panel}, ${span} across`;
};

const diagnosisOf = ({
  diagnosis,
  shiftOctaves,
  stretch,
}: IGridCaseVerdict) => {
  switch (diagnosis) {
    case 'dark':
      return 'NOTHING LIT - no tone changed the picture here';
    case 'shifted':
      return `SHIFTED ${Math.abs(shiftOctaves).toFixed(2)} octave towards the ${shiftOctaves > 0 ? 'treble (right)' : 'bass (left)'}`;
    case 'stretched':
      return `STRETCHED - frequencies spaced ${Math.abs(Math.round((stretch - 1) * 100))}% ${stretch > 1 ? 'wider' : 'narrower'} than the grid's`;
    default:
      return 'OFF - some tones on their lines, others not';
  }
};

const caseLine = (verdict: IGridCaseVerdict) => {
  const place = placeOf(verdict.case);
  if (verdict.ok) {
    return `- ${place}: passes.`;
  }
  const misses = verdict.tones
    .filter(({ ok }) => !ok)
    .map(({ hz, litHz, errorOctaves, toleranceOctaves }) =>
      litHz === undefined || errorOctaves === undefined
        ? `${hzName(hz)} lit nothing`
        : `${hzName(hz)} lit where the grid has ${hzName(litHz)} (${octaves(errorOctaves)}, ${toleranceOctaves.toFixed(2)} allowed)`,
    );
  return `- ${place}: ${diagnosisOf(verdict)}. ${misses.join('; ')}.`;
};

/** What the pattern of failures says the scene is doing wrong. */
const hints = (verdict: IGridVerdict, pack: IScenePack): string[] => {
  const lines: string[] = [];
  const whole = verdict.cases.filter(({ case: place }) => !place.closer);
  const closer = verdict.cases.filter(({ case: place }) => place.closer);
  if (verdict.cases.every(({ diagnosis }) => diagnosis === 'dark')) {
    lines.push(
      'No tone lit anything anywhere: the scene does not draw the spectrum along the width. A graph scene draws each frequency at mix(r.x, r.y, u) (A GRAPH SCENE).',
    );
  } else if (whole.every(({ ok }) => ok) && closer.some(({ ok }) => !ok)) {
    lines.push(
      'It stands on its lines across the whole span and comes off them looking closer: the spectrum is placed by the panel, or r is clamped into 0..1. Place every frequency by r alone.',
    );
  } else if (whole[0]?.ok && whole.slice(1).some(({ ok }) => !ok)) {
    lines.push(
      "Right on the EQ graph and wrong on other panels: the scene places frequencies by the graph's proportions. Use r.x and r.y, never fixed fractions of the panel.",
    );
  }
  if (pack.world && !pack.world.axis) {
    lines.push(
      'This is a 3D world with no "axis" in world.json: without it FluidEQ cannot fit the lens to the band, and the row stands wherever the camera puts it. Name the two points where 20 Hz and 20 kHz stand on the row (A GRAPH SCENE).',
    );
  }
  if (!pack.graph) {
    lines.push(
      'pack.json does not mark this scene "graph": true. If it is not a graph, check_grid does not apply to it; if it is, fix it and add the mark.',
    );
  }
  return lines;
};

/** What the model is told of the check. */
export const gridText = (verdict: IGridVerdict, pack: IScenePack): string => {
  const failed = verdict.cases.filter(({ ok }) => !ok).length;
  const head = verdict.ok
    ? `check_grid PASSES: in all ${verdict.cases.length} places - every panel a graph is drawn on, every span of the graph's View menu, and looking closer at the bass, the low mids, the middle and the treble - every tone lit on its own line of the grid.`
    : `check_grid FAILS in ${failed} of ${verdict.cases.length} places. Each line is a place the scene was drawn and how far each tone lit from its line on the grid. Fix the cause, save, and run check_grid again until it passes: FluidEQ will not publish a graph scene that fails it.`;
  const tail =
    verdict.ok && !pack.graph
      ? [
          'pack.json does not mark this scene "graph": true yet: add it, so the listener can look closer and the scene follows the grid.',
        ]
      : [];
  return [
    head,
    ...verdict.cases.map(caseLine),
    ...(verdict.ok ? tail : hints(verdict, pack)),
  ].join('\n');
};

export const createGridTool = <TOutcome>({
  look,
  drawnOf,
  explain,
}: IGridToolDeps<TOutcome>): IMcpTool => ({
  name: 'check_grid',
  title: 'Check the scene against the grid',
  description:
    "Checks that a graph scene draws every frequency over the EQ graph's grid line for it. It plays the scene pure tones from 50 Hz to 10 kHz, one at a time, finds where the scene lights up for each - on every panel a graph is drawn on, at every span of the graph's View menu, and looking closer at four stretches of frequencies - and says per place and per tone how far it lit from its line, whether the whole layout is shifted or stretched, and what that pattern usually means. Run it on a graph scene (\"graph\": true in pack.json) after any change to where the spectrum is drawn, and before you call it done: FluidEQ will not publish a graph scene that fails it. It takes look_at_scene's sliders, palettes, colours and wave, changes nothing, and takes a few seconds, since the scene is built again for every tone.",
  inputSchema: GRID_SCHEMA,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  call: async (args) => {
    const extra = Object.keys(args).find((key) => !GRID_KEYS.includes(key));
    if (extra !== undefined) {
      return failure(
        `check_grid takes ${GRID_KEYS.join(', ')} and nothing else: there is no argument called ${JSON.stringify(extra.slice(0, 40))} here.`,
      );
    }
    const request = readLookRequest(args, 'graph');
    if (typeof request === 'string') {
      return failure(request);
    }
    const outcome = await look({
      ...request,
      shape: 'graph',
      sound: 'music',
      grid: true,
    });
    const drawn = drawnOf(outcome);
    if (!drawn) {
      return explain(outcome);
    }
    if (!drawn.grid) {
      return failure(
        'FluidEQ drew the scene but could not measure it against the grid on this computer. Ask the member to restart FluidEQ, then run check_grid again.',
      );
    }
    const verdict = judgeGrid(drawn.grid);
    return {
      content: [
        { type: 'text', text: gridText(verdict, drawn.pack) },
        {
          type: 'text',
          text: 'The scene on the EQ graph under the test music, as it plays:',
        },
        {
          type: 'image',
          data: Buffer.from(drawn.image).toString('base64'),
          mimeType: 'image/jpeg',
        },
      ],
    };
  },
});
