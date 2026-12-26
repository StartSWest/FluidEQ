/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A graph style with a drawing of its own (Ivan, 2026-12-21: graph styles
 * "más poderosos", and a window theme wears no other kind). The styles before
 * it are one of the app's forms in other colours (`graphPack.ts`), so forty
 * of them were a handful of figures over and over; this one brings its
 * picture as a scene does, a fragment shader and the settings it offers,
 * and is played by the scene engine in the place the graph draws its wave.
 *
 * It is a graph and not a scene, and the difference is what is left out: a
 * drawing lies over the window's own ground, stands on the grid, and has no
 * way to bring a world, elements round the window, a camera or colours for
 * the window. Those parts are not refused here, they are never read.
 *
 * Read structurally, and with no import, because the server holds a pack to
 * the same rules before it signs it (`put-up-look-pack` has a copy of this
 * file). What its settings mean is the scene pack's own reader's to say
 * (`normalizeScenePack`), where the app builds the scene it plays.
 */

/** As much source as a scene may have (`MAX_SHADER_BYTES`). */
export const MAX_DRAWING_SOURCE = 256 * 1024;
/** Its sliders, choices, colours and palettes together: 8, 4 and 2. */
const MAX_DRAWING_CONTROLS = 14;
const MAX_CONTROLS_CHARS = 64 * 1024;
/** A dozen numbers with their names, many times over. */
const MAX_RESPONSE_CHARS = 16 * 1024;
const MAX_CONTRACT = 1000;
/** The one thing the source must provide, as a scene's must. */
const ENTRY_POINT = /\bvec4\s+sceneColour\s*\(\s*vec2\s+\w+\s*\)/;
/** GLSL is ASCII: anything else is a comment nobody needs or a mistake. */
const isPlainText = (text: string): boolean =>
  [...text].every((letter) => {
    const code = letter.charCodeAt(0);
    return (
      code === 9 || code === 10 || code === 13 || (code > 31 && code < 127)
    );
  });

export interface IGraphDrawing {
  /** The uniform contract the shader was written against. */
  contract: number;
  /** GLSL ES 3.00 giving `vec4 sceneColour(vec2 uv)`, premultiplied. */
  source: string;
  /** Its settings, as a scene pack declares them. */
  params: Record<string, unknown>[];
  /** How it answers the music, as its maker tuned it (`sceneResponse.ts`). */
  response?: Record<string, unknown>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Whether a part of the pack is written in no more than `most` characters. One
 * nested deeper than it can be written at all is not: it threw out of the
 * reader, and one such file left the account without any of its looks.
 */
const isWithin = (value: unknown, most: number): boolean => {
  try {
    return JSON.stringify(value).length <= most;
  } catch {
    return false;
  }
};

/** A pack's drawing, or undefined for one that could not be played. */
export const readGraphDrawing = (value: unknown): IGraphDrawing | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { contract, source, params, response } = value;
  if (
    typeof contract !== 'number' ||
    !Number.isInteger(contract) ||
    contract < 1 ||
    contract > MAX_CONTRACT ||
    typeof source !== 'string' ||
    source.length > MAX_DRAWING_SOURCE ||
    !ENTRY_POINT.test(source) ||
    !isPlainText(source)
  ) {
    return undefined;
  }
  const controls = params === undefined ? [] : params;
  if (
    !Array.isArray(controls) ||
    controls.length > MAX_DRAWING_CONTROLS ||
    !controls.every(isRecord) ||
    !isWithin(controls, MAX_CONTROLS_CHARS)
  ) {
    return undefined;
  }
  return {
    contract,
    source,
    params: controls,
    ...(isRecord(response) && isWithin(response, MAX_RESPONSE_CHARS)
      ? { response }
      : {}),
  };
};
