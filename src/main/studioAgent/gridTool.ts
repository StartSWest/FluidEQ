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
  LEAST_EDGE_COVERED,
  type IGridEdgesVerdict,
} from '../../common/sceneGridEdges';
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
 * And whether it carries on past the spectrum to the plot's ends, and lands
 * its tones with the analyser slope on (Ivan, 2026-12-09: "is the agent
 * taking into consideration all freq ranges and slopes?"): an AI-made scene
 * that stopped at 20 Hz, leaving the octave under it empty at the graph's
 * usual span, passed every other part.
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

const placeOf = ({ shape, range, wave, slope }: IGridCase) => {
  const span = `${hzName(range[0])}-${hzName(range[1])}`;
  const panel = PANEL_NAMES[shape] ?? shape;
  const where = `${panel}, ${span} across`;
  const settings = [
    ...(wave ? [waveName(wave)] : []),
    ...(slope === undefined
      ? []
      : [`the analyser slope at ${slope} dB an octave`]),
  ];
  return settings.length > 0
    ? `${where}, with ${settings.join(' and ')}`
    : where;
};

/** "left of the band, 10 Hz-20 Hz", "right of the band, 20 kHz-30 kHz". */
const stripName = (side: 'low' | 'high', fromHz: number, toHz: number) =>
  `${hzName(fromHz)}-${hzName(toHz)} strip ${side === 'low' ? 'left' : 'right'} of the band`;

/** The third part of a place: each strip past the spectrum. */
const edgesOf = ({ strips }: IGridEdgesVerdict) =>
  strips
    .filter(({ ok }) => !ok)
    .map(({ side, fromHz, toHz, covered }) => {
      const edge = side === 'low' ? '20 Hz' : '20 kHz';
      const strip = stripName(side, fromHz, toHz);
      return covered === undefined
        ? `the ${strip} could not be read: nothing rose in the band itself`
        : `STOPS AT ${edge} - only ${percent(covered)} of the ${strip} moves with the music (${percent(LEAST_EDGE_COVERED)} needed)`;
    })
    .join('; ');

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
  const edges =
    verdict.edges && !verdict.edges.ok
      ? ` Edges: ${edgesOf(verdict.edges)}.`
      : '';
  return `- ${place}: Across: ${acrossOf(verdict)}.${heights}${edges}`;
};

/** How the whole spectrum is read, said once to every hint that needs it. */
const READ_FULL =
  'read uSpectrumFull there, the real music from 10 Hz up to where it was measured: at panel x, hz = 20.0 * pow(1000.0, (x - r.x) / (r.y - r.x)) and the reading is texture(uSpectrumFull, vec2(max(log2(hz / 10.0) / 12.0, uSpectrumFullData.x), 0.5)).r; above uSpectrumFullData.y nothing was measured and it reads 0, so the music rests on its floor there while the scenery runs on (THE WHOLE SPECTRUM)';

/** What failing strips past the spectrum say the scene is doing wrong. */
const edgeHints = (verdict: IGridVerdict, pack: IScenePack): string[] => {
  const failing = verdict.cases.flatMap(({ edges }) =>
    edges ? edges.strips.filter(({ ok }) => !ok) : [],
  );
  if (failing.length === 0) {
    return [];
  }
  const sides = new Set(failing.map(({ side }) => side));
  const ends = [
    ...(sides.has('low') ? ['under 20 Hz (r.x)'] : []),
    ...(sides.has('high') ? ['over 20 kHz (r.y)'] : []),
  ].join(' and ');
  const lines = [
    `The scene stops at the band's ends: nothing moves with the music ${ends}, and the graph's View menu draws past both - 10 Hz to 20 kHz by default, 10 Hz to 30 kHz at its widest - so the strip there stands empty. Carry the body, the floor and the line on to the panel's sides, and ${READ_FULL}. Never return the background, discard, or test u < 0.0 / u > 1.0 to stop drawing there (A GRAPH SCENE).`,
  ];
  if (pack.world) {
    lines.push(
      "In a 3D world, carry the row on past the axis's two points to the panel's sides: the copies there read specFull(u), u = log2(hz / 10) / 12, at their own frequency, never nothing and never the end band carried on.",
    );
  }
  return lines;
};

/**
 * What a tone past 20 Hz or 20 kHz lighting nothing, or lighting the wrong
 * place, says: the scene fills those octaves with something other than the
 * music measured there - most often `uSpectrum`'s edge carried on, which
 * holds nothing of a 14 Hz or a 22 kHz tone.
 */
const edgeToneHints = (verdict: IGridVerdict, pack: IScenePack): string[] => {
  const missed = new Set(
    verdict.cases.flatMap(({ tones }) =>
      tones
        .filter(({ hz, ok }) => !ok && (hz < 20 || hz > 20000))
        .map(({ hz }) => hzName(hz)),
    ),
  );
  if (missed.size === 0) {
    return [];
  }
  return [
    `${[...missed].join(' and ')} ${missed.size === 1 ? 'is' : 'are'} played in uSpectrumFull alone, past the band uSpectrum holds, and the scene does not stand ${missed.size === 1 ? 'it' : 'them'} on ${missed.size === 1 ? 'its line' : 'their lines'}: it fills the octaves past 20 Hz and 20 kHz with something other than the music measured there, most often uSpectrum's edge value carried on. ${pack.world ? 'Read specFull(u) for the copies out there' : `Past r.x and r.y, ${READ_FULL}`}.`,
  ];
};

/** What a slope place failing while the flat ones pass says. */
const slopeHints = (verdict: IGridVerdict): string[] => {
  const tipped = verdict.cases.filter(
    ({ case: place }) => place.slope !== undefined,
  );
  const flat = verdict.cases.filter(
    ({ case: place }) => place.slope === undefined,
  );
  const across = (c: IGridCaseVerdict) => c.diagnosis === 'pass';
  if (!tipped.some((c) => !across(c)) || !flat.every(across)) {
    return [];
  }
  const slope = tipped[0]?.case.slope ?? 0;
  return [
    `Right with the analyser slope off and wrong with it on. The slope (the graph's View menu) tips the spectrum the scene hears by ${slope} dB an octave about 1 kHz - at this slope 50 Hz comes in about 19 dB lower than with it off, and the whole spectrum is let down to keep the treble in. A threshold, a floor, a gate or a curve of the scene's own hides the quieter end then: draw every reading as it comes, and never assume the spectrum is flat or that the bass is the loudest part.`,
  ];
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
  // Across first: a lowered wave moves the band, never the frequencies, and
  // the slope's place has a hint of its own.
  const across = (c: IGridCaseVerdict) => c.diagnosis === 'pass';
  const whole = verdict.cases.filter(
    ({ case: place }) => !place.wave && place.slope === undefined,
  );
  if (verdict.cases.every(({ diagnosis }) => diagnosis === 'dark')) {
    lines.push(
      'No tone lit anything anywhere: the scene does not draw the spectrum along the width. A graph scene draws each frequency at mix(r.x, r.y, u) (A GRAPH SCENE).',
    );
  } else if (
    whole.length > 0 &&
    across(whole[0]) &&
    whole.slice(1).some((c) => !across(c))
  ) {
    lines.push(
      "Right on the EQ graph and wrong on other panels or spans: the scene places frequencies by the graph's proportions, or clamps r into 0..1. Place every frequency by r.x and r.y alone, never by fixed fractions of the panel.",
    );
  }
  lines.push(...heightHints(verdict, pack));
  lines.push(...edgeHints(verdict, pack));
  lines.push(...edgeToneHints(verdict, pack));
  lines.push(...slopeHints(verdict));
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
  const edges = verdict.cases.some((c) => (c.edges?.strips.length ?? 0) > 0);
  const slope = verdict.cases.some((c) => c.case.slope !== undefined);
  const passed = [
    'every tone lit on its own line of the grid',
    ...(heights
      ? ['every level stood at its own height on the dB scale beside the graph']
      : []),
    ...(edges
      ? ["the scene carried on past 20 Hz and 20 kHz to the plot's ends"]
      : []),
  ].join(', and ');
  const read = [
    'how far each tone lit from its line on the grid (Across)',
    ...(heights
      ? ['how high each level stood against its line on the dB scale (Heights)']
      : []),
    ...(edges
      ? [
          'how much of the plot past 20 Hz and 20 kHz moved with the music (Edges)',
        ]
      : []),
  ].join(', ');
  const settings = [
    ...(heights ? ['with the wave lowered and lifted'] : []),
    ...(slope ? ['with the analyser slope on'] : []),
  ];
  const head = verdict.ok
    ? `check_grid PASSES: in all ${verdict.cases.length} places - every panel a graph is drawn on, every span of the graph's View menu${settings.length > 0 ? `, ${settings.join(' and ')}` : ''} - ${passed}.`
    : `check_grid FAILS in ${failed} of ${verdict.cases.length} places. Each line is a place the scene was drawn, ${read}. Fix the cause, save, and run check_grid again until it passes: FluidEQ will not publish a graph scene that fails it.`;
  const tail =
    verdict.ok && !pack.graph
      ? [
          'pack.json does not mark this scene "graph": true yet: add it, so FluidEQ fits it to the grid and holds it there.',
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
    "Checks that a graph scene draws every frequency over the EQ graph's grid line for it, every level at its height on the dB scale beside the graph, and carries on past the spectrum's ends (20 Hz, 20 kHz) to the plot's sides - the graph draws 10 Hz to 20 kHz by default and 10 Hz to 30 kHz at its widest. It plays the scene pure tones from 50 Hz to 10 kHz, one at a time, and finds where the scene lights up for each; then the whole spectrum at 0, -15 and -30 dB, and finds how high the scene rises for each and how much of each strip past 20 Hz and 20 kHz moves with it - on every panel a graph is drawn on, at every span of the graph's View menu, and with the wave lowered and lifted; and the tones again with the graph's analyser slope on, which tips the spectrum the scene hears. It says per place how far each tone lit from its line, each level stood from its height and how much of each strip moved, whether the whole layout is shifted, stretched, too low, squashed or stops at 20 Hz, and what that pattern usually means. Run it on a graph scene (\"graph\": true in pack.json) after any change to where or how high the spectrum is drawn, and before you call it done: FluidEQ will not publish a graph scene that fails it. It takes look_at_scene's sliders, palettes, colours and wave, changes nothing, and takes a little while, since the scene is built again for every tone and level.",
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
