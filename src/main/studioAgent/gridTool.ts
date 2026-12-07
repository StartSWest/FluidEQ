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
import {
  LEVEL_TOLERANCE_DB,
  type IGridHeightsVerdict,
} from '../../common/sceneGridHeights';
import type { IScenePack } from '../../common/scenePacks';
import type { ISceneWave } from '../../common/sceneWave';
import { LOOK_SCHEMA, readLookRequest, type ILookRequest } from './lookRequest';
import type { IMcpTool, IMcpToolResult } from './mcpProtocol';

/**
 * `check_grid`: whether a graph scene (`common/sceneGraph.ts`) draws every
 * frequency over the EQ graph's line for it - measured, never judged by eye
 * from a picture (Ivan, 2026-12-06: the graph scenes have to match the
 * grid's frequencies, checked deterministically, AI-made scenes included).
 *
 * And whether it draws every level at the dB scale's height for it (Ivan,
 * 2026-12-07: "wave height 100% to reach 0 db always but if user reduces it
 * we need to scale the graph down too"): the four graph scenes FluidEQ
 * shipped passed the first half with their heights their own.
 *
 * The window plays the scene pure tones and reads where it lit, then the
 * whole band at three levels and reads how high it rose
 * (`studio/studioGridCheck.ts`); the judge is the one Publish holds a graph
 * scene to (`common/sceneGridCheck.ts`, `common/sceneGridHeights.ts`), so
 * what this calls a pass is what Publish lets through. English, like every
 * tool's words: read by a model.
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

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** As the graph's View menu names the two wave sliders. */
const waveName = ({ height, position }: ISceneWave) =>
  `the wave's height at ${percent(height)}${position > 0 ? ` and its position at ${percent(position)}` : ''}`;

const placeOf = ({ shape, range, closer, wave }: IGridCase) => {
  const span = `${hzName(range[0])}-${hzName(range[1])}`;
  const panel = PANEL_NAMES[shape] ?? shape;
  const where = closer
    ? `${panel}, looking ${closer.times} times closer about ${hzName(closer.hz)} (${span} across)`
    : `${panel}, ${span} across`;
  return wave ? `${where}, with ${waveName(wave)}` : where;
};

/** "+3.7 dB", "-1.2 dB", and an unsigned "0.0 dB" for what rounds to none. */
const decibels = (value: number) => {
  const size = Math.abs(value).toFixed(1);
  if (size === '0.0') {
    return `${size} dB`;
  }
  return `${value > 0 ? '+' : '-'}${size} dB`;
};

const heightsDiagnosisOf = ({
  diagnosis,
  offsetDb,
  scale,
}: IGridHeightsVerdict) => {
  switch (diagnosis) {
    case 'flat':
      return 'NOTHING ROSE - no level changed the picture in the band';
    case 'low':
      return `DRAWN LOW - ${Math.abs(offsetDb).toFixed(1)} dB under the dB scale on average`;
    case 'high':
      return `DRAWN HIGH - ${Math.abs(offsetDb).toFixed(1)} dB over the dB scale on average`;
    case 'squashed':
      return `SQUASHED - it rises ${percent(scale)} as far as the dB scale does`;
    case 'stretched':
      return `STRETCHED UP - it rises ${percent(scale)} as far as the dB scale does`;
    default:
      return 'UNEVEN - some levels at their height, others not';
  }
};

/** The second half of a place: each level against its line on the scale. */
const heightsOf = (heights: IGridHeightsVerdict) => {
  if (heights.ok) {
    return 'every level at its height on the dB scale';
  }
  const levels = heights.levels.map(({ db, drawnDb, errorDb, ok }) =>
    drawnDb === undefined || errorDb === undefined
      ? `${db} dB raised nothing`
      : `${db} dB stood at ${decibels(drawnDb)}${ok ? '' : ` (${decibels(errorDb)} off, ${LEVEL_TOLERANCE_DB} allowed)`}`,
  );
  return `${heightsDiagnosisOf(heights)}: ${levels.join('; ')}`;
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

/** The first half of a place: each tone against its line on the grid. */
const acrossOf = (verdict: IGridCaseVerdict) => {
  if (verdict.diagnosis === 'pass') {
    return 'every tone on its line';
  }
  const misses = verdict.tones
    .filter(({ ok }) => !ok)
    .map(({ hz, litHz, errorOctaves, toleranceOctaves }) =>
      litHz === undefined || errorOctaves === undefined
        ? `${hzName(hz)} lit nothing`
        : `${hzName(hz)} lit where the grid has ${hzName(litHz)} (${octaves(errorOctaves)}, ${toleranceOctaves.toFixed(2)} allowed)`,
    );
  return `${diagnosisOf(verdict)}. ${misses.join('; ')}`;
};

const caseLine = (verdict: IGridCaseVerdict) => {
  const place = placeOf(verdict.case);
  if (verdict.ok) {
    return `- ${place}: passes.`;
  }
  const heights = verdict.heights
    ? ` Heights: ${heightsOf(verdict.heights)}.`
    : '';
  return `- ${place}: Across: ${acrossOf(verdict)}.${heights}`;
};

/** What the pattern of height failures says the scene is doing wrong. */
const heightHints = (verdict: IGridVerdict, pack: IScenePack): string[] => {
  const measured = verdict.cases.flatMap(({ case: place, heights }) =>
    heights ? [{ lowered: place.wave !== undefined, heights }] : [],
  );
  if (measured.every(({ heights }) => heights.ok)) {
    return [];
  }
  const lines: string[] = [];
  if (measured.every(({ heights }) => heights.diagnosis === 'flat')) {
    lines.push(
      'No level raised anything in the band: the scene does not draw the music up the band between r.z and r.w, or something drawn over the band hides it.',
    );
  } else {
    lines.push(
      "A level v read from the spectrum (0 at -40 dB, 1 at the peak) stands at y = mix(r.z, r.w, v): the band's floor and ceiling ARE the dB scale beside the graph, and they move and shrink with the wave's height and position on the View menu. Put the top of what stands for the music - a tip, a summit, a bar's top, the line - exactly there, and let nothing that moves with the music stand over it (A GRAPH SCENE).",
    );
    const full = measured.filter(({ lowered }) => !lowered);
    const lowered = measured.filter(({ lowered }) => lowered);
    if (
      full.every(({ heights }) => heights.ok) &&
      lowered.some(({ heights }) => !heights.ok)
    ) {
      lines.push(
        'Right with the wave at full height and wrong when it is lowered: the scene sizes its heights, its glows or its outlines by the panel instead of by the band (r.w - r.z).',
      );
    }
  }
  const { response } = pack;
  if (response && (response.sensitivity !== 1 || response.threshold !== 0)) {
    lines.push(
      `pack.json's response has sensitivity ${response.sensitivity} and threshold ${response.threshold}: the spectrum the scene reads is then no longer on the dB scale. A graph scene's heights need sensitivity 1 and threshold 0; let the beat and the level light the scene instead of lifting it.`,
    );
  }
  if (pack.world) {
    lines.push(
      'In a 3D world a height is solved, never guessed: for a point on the row at (x, z), the height drawn on the line t = 2 * mix(r.z, r.w, v) - 1 comes from uWorldGraphCamera (A 3D WORLD that is a graph).',
    );
  }
  return lines;
};

/** What the pattern of failures says the scene is doing wrong. */
const hints = (verdict: IGridVerdict, pack: IScenePack): string[] => {
  const lines: string[] = [];
  // Across first: a lowered wave moves the band, never the frequencies.
  const across = (c: IGridCaseVerdict) => c.diagnosis === 'pass';
  const whole = verdict.cases.filter(
    ({ case: place }) => !place.closer && !place.wave,
  );
  const closer = verdict.cases.filter(({ case: place }) => place.closer);
  if (verdict.cases.every(({ diagnosis }) => diagnosis === 'dark')) {
    lines.push(
      'No tone lit anything anywhere: the scene does not draw the spectrum along the width. A graph scene draws each frequency at mix(r.x, r.y, u) (A GRAPH SCENE).',
    );
  } else if (whole.every(across) && closer.some((c) => !across(c))) {
    lines.push(
      'It stands on its lines across the whole span and comes off them looking closer: the spectrum is placed by the panel, or r is clamped into 0..1. Place every frequency by r alone.',
    );
  } else if (
    whole.length > 0 &&
    across(whole[0]) &&
    whole.slice(1).some((c) => !across(c))
  ) {
    lines.push(
      "Right on the EQ graph and wrong on other panels: the scene places frequencies by the graph's proportions. Use r.x and r.y, never fixed fractions of the panel.",
    );
  }
  lines.push(...heightHints(verdict, pack));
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
  const heights = verdict.cases.some((c) => c.heights !== undefined);
  const passed = heights
    ? 'every tone lit on its own line of the grid, and every level stood at its own height on the dB scale beside the graph'
    : 'every tone lit on its own line of the grid';
  const read = heights
    ? 'how far each tone lit from its line on the grid (Across) and how high each level stood against its line on the dB scale (Heights)'
    : 'how far each tone lit from its line on the grid';
  const head = verdict.ok
    ? `check_grid PASSES: in all ${verdict.cases.length} places - every panel a graph is drawn on, every span of the graph's View menu, looking closer at the bass, the low mids, the middle and the treble${heights ? ', and with the wave lowered' : ''} - ${passed}.`
    : `check_grid FAILS in ${failed} of ${verdict.cases.length} places. Each line is a place the scene was drawn, ${read}. Fix the cause, save, and run check_grid again until it passes: FluidEQ will not publish a graph scene that fails it.`;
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
    "Checks that a graph scene draws every frequency over the EQ graph's grid line for it, and every level at its height on the dB scale beside the graph. It plays the scene pure tones from 50 Hz to 10 kHz, one at a time, and finds where the scene lights up for each; then the whole spectrum at 0, -15 and -30 dB, and finds how high the scene rises for each - on every panel a graph is drawn on, at every span of the graph's View menu, looking closer at four stretches of frequencies, and with the wave lowered to half. It says per place how far each tone lit from its line and each level stood from its height, whether the whole layout is shifted, stretched, too low or squashed, and what that pattern usually means. Run it on a graph scene (\"graph\": true in pack.json) after any change to where or how high the spectrum is drawn, and before you call it done: FluidEQ will not publish a graph scene that fails it. It takes look_at_scene's sliders, palettes, colours and wave, changes nothing, and takes a little while, since the scene is built again for every tone and level.",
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
