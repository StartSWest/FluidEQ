/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IScenePaletteValue } from '../../common/scenePalette';
import type { IScenePack } from '../../common/scenePacks';
import {
  STUDIO_AGENT_MOMENT_KEYS,
  STUDIO_AGENT_SHAPES,
  type IStudioAgentDrawAsk,
  type IStudioAgentMoment,
  type TStudioAgentDrawAnswer,
} from '../../common/studioAgent';
import type { IWorldReport, TWorldNote } from '../../common/worldNotes';
import readGridReadings from './gridAnswer';

/**
 * What goes into a look and what comes back from one, checked here and
 * nowhere else: the sliders a picture is drawn at, and the window's answer,
 * read as a stranger's before any of it reaches the member's AI.
 */

/** Room for a JPEG of the largest shape, and nothing like a payload. */
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_LOG_CHARACTERS = 16 * 1024;

/** A JPEG from both ends: its start-of-image marker, and its end. */
const isJpeg = (bytes: Uint8Array) =>
  bytes.byteLength > 4 &&
  bytes[0] === 0xff &&
  bytes[1] === 0xd8 &&
  bytes[2] === 0xff &&
  bytes[bytes.byteLength - 2] === 0xff &&
  bytes[bytes.byteLength - 1] === 0xd9;

/** A moment of finite numbers, every one of them there; or nothing. */
const readMoment = (raw: unknown): IStudioAgentMoment | undefined => {
  if (typeof raw !== 'object' || raw === null) {
    return undefined;
  }
  const fields = raw as Record<string, unknown>;
  const moment: Partial<IStudioAgentMoment> = {};
  const whole = STUDIO_AGENT_MOMENT_KEYS.every((key) => {
    const value = fields[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return false;
    }
    moment[key] = value;
    return true;
  });
  return whole ? (moment as IStudioAgentMoment) : undefined;
};

/**
 * Text from the window, as the model will read it: bounded, and without
 * control characters — the driver's log ends in a NUL on ANGLE, and one in
 * what the model reads is noise at best. Line breaks and tabs stay.
 */
const cleanText = (text: string, most: number) =>
  text
    .slice(0, most)
    // eslint-disable-next-line no-control-regex -- matching them is the point
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '');

/** Notes past this are the window saying more than any world could. */
const MAX_WORLD_NOTES = 32;
const MAX_MODEL_ID = 64;

const readWorldNote = (raw: unknown): TWorldNote | undefined => {
  if (typeof raw !== 'object' || raw === null) {
    return undefined;
  }
  const { code, detail, log, model } = raw as Record<string, unknown>;
  const text = (value: unknown, most = MAX_LOG_CHARACTERS) =>
    typeof value === 'string' ? cleanText(value, most) : undefined;
  switch (code) {
    case 'engine-missing':
    case 'engine-unsupported':
      return { code };
    case 'engine-failed': {
      const said = text(detail);
      return said === undefined ? undefined : { code, detail: said };
    }
    case 'material': {
      const said = text(log);
      return said === undefined ? undefined : { code, log: said };
    }
    case 'model-refused': {
      const id = text(model, MAX_MODEL_ID);
      return id === undefined ? undefined : { code, model: id };
    }
    case 'model-unreadable': {
      const id = text(model, MAX_MODEL_ID);
      const said = text(detail);
      return id === undefined || said === undefined
        ? undefined
        : { code, model: id, detail: said };
    }
    default:
      return undefined;
  }
};

/**
 * A closer look's plot, low to high in Hz, inside what any graph draws; or
 * nothing. It is said to the AI as numbers, so a window that sent anything
 * else sent nothing.
 */
const readFrequencySpan = (
  raw: unknown,
): readonly [number, number] | undefined => {
  if (!Array.isArray(raw) || raw.length !== 2) {
    return undefined;
  }
  const [low, high] = raw as unknown[];
  return typeof low === 'number' &&
    typeof high === 'number' &&
    low >= 1 &&
    high <= 100000 &&
    low < high
    ? [low, high]
    : undefined;
};

/** A world's report from the window, or nothing when it is not one. */
const readWorldReport = (raw: unknown): IWorldReport | undefined => {
  if (typeof raw !== 'object' || raw === null) {
    return undefined;
  }
  const { drawn, notes } = raw as Record<string, unknown>;
  if (typeof drawn !== 'boolean' || !Array.isArray(notes)) {
    return undefined;
  }
  return {
    drawn,
    notes: notes
      .slice(0, MAX_WORLD_NOTES)
      .map(readWorldNote)
      .filter((note): note is TWorldNote => note !== undefined),
  };
};

/**
 * What the window sent back, checked as a stranger's: the page runs other
 * people's shaders, and whatever it says reaches the member's AI.
 */
export const readDrawAnswer = (
  raw: unknown,
  ask: Pick<IStudioAgentDrawAsk, 'shape' | 'grid' | 'closer'>,
): TStudioAgentDrawAnswer => {
  const unavailable: TStudioAgentDrawAnswer = {
    ok: false,
    reason: 'unavailable',
  };
  if (typeof raw !== 'object' || raw === null) {
    return unavailable;
  }
  const answer = raw as Record<string, unknown>;
  if (answer.ok === true) {
    const { width, height } = STUDIO_AGENT_SHAPES[ask.shape];
    const { image, drawMs, renderWidth, renderHeight, spectrumRect } = answer;
    const moment = readMoment(answer.moment);
    const whole = (value: unknown): value is number =>
      typeof value === 'number' && Number.isInteger(value) && value > 0;
    if (
      !(image instanceof Uint8Array) ||
      image.byteLength > MAX_IMAGE_BYTES ||
      !isJpeg(image) ||
      answer.width !== width ||
      answer.height !== height ||
      typeof drawMs !== 'number' ||
      !Number.isFinite(drawMs) ||
      drawMs < 0 ||
      !whole(renderWidth) ||
      !whole(renderHeight) ||
      !Array.isArray(spectrumRect) ||
      spectrumRect.length !== 4 ||
      !spectrumRect.every(
        (edge) => typeof edge === 'number' && Number.isFinite(edge),
      ) ||
      !moment
    ) {
      return unavailable;
    }
    const world = readWorldReport(answer.world);
    // Asked for and not there is a window from before check_grid, or one
    // that could not measure: either way nothing the AI can judge.
    const grid = ask.grid ? readGridReadings(answer.grid) : undefined;
    if (ask.grid && !grid) {
      return unavailable;
    }
    const closerSpan = ask.closer
      ? readFrequencySpan(answer.closerSpan)
      : undefined;
    if (ask.closer && !closerSpan) {
      return unavailable;
    }
    return {
      ok: true,
      image,
      width,
      height,
      drawMs,
      renderWidth,
      renderHeight,
      spectrumRect: [
        spectrumRect[0],
        spectrumRect[1],
        spectrumRect[2],
        spectrumRect[3],
      ],
      moment,
      ...(world ? { world } : {}),
      ...(grid ? { grid } : {}),
      ...(closerSpan ? { closerSpan } : {}),
    };
  }
  switch (answer.reason) {
    case 'compile':
      return typeof answer.log === 'string'
        ? {
            ok: false,
            reason: 'compile',
            log: cleanText(answer.log, MAX_LOG_CHARACTERS),
          }
        : unavailable;
    case 'gpu-reset':
    case 'context-lost':
    case 'too-heavy':
      return { ok: false, reason: answer.reason };
    default:
      return unavailable;
  }
};

/**
 * `pack` with the single colours the caller chose for this one picture
 * (contract 9); the id of the first one the scene does not have.
 */
export const withColours = (
  pack: IScenePack,
  colours: Readonly<Record<string, string>> | undefined,
): IScenePack | { unknown: string } => {
  if (!colours) {
    return pack;
  }
  const wanted = Object.keys(colours).find(
    (id) => !(pack.colours ?? []).some((colour) => colour.id === id),
  );
  if (wanted !== undefined) {
    return { unknown: wanted };
  }
  return {
    ...pack,
    colours: (pack.colours ?? []).map((colour) =>
      Object.prototype.hasOwnProperty.call(colours, colour.id)
        ? { ...colour, value: colours[colour.id] }
        : colour,
    ),
  };
};

/**
 * `pack` with the palettes' colours the caller chose for this one picture
 * (contract 9); the id of the first one the scene does not have.
 */
export const withPalettes = (
  pack: IScenePack,
  palettes: Readonly<Record<string, IScenePaletteValue>> | undefined,
): IScenePack | { unknown: string } => {
  if (!palettes) {
    return pack;
  }
  const wanted = Object.keys(palettes).find(
    (id) => !(pack.palettes ?? []).some((palette) => palette.id === id),
  );
  if (wanted !== undefined) {
    return { unknown: wanted };
  }
  return {
    ...pack,
    palettes: (pack.palettes ?? []).map((palette) =>
      Object.prototype.hasOwnProperty.call(palettes, palette.id)
        ? { id: palette.id, names: palette.names, ...palettes[palette.id] }
        : palette,
    ),
  };
};

/**
 * `pack` with the sliders the caller chose for this one picture, each kept
 * inside its own range; the name of the first one the scene does not have.
 */
export const withSliders = (
  pack: IScenePack,
  sliders: Readonly<Record<string, number>>,
): IScenePack | { unknown: string } => {
  const wanted = Object.keys(sliders).find(
    (id) => !pack.params.some((param) => param.id === id),
  );
  if (wanted !== undefined) {
    return { unknown: wanted };
  }
  return {
    ...pack,
    params: pack.params.map((param) => {
      // Own keys only: a slider may be called `constructor`, and reading it
      // through the object's prototype handed it a function, which came out
      // as NaN.
      if (!Object.prototype.hasOwnProperty.call(sliders, param.id)) {
        return param;
      }
      const value = sliders[param.id];
      return {
        ...param,
        value: Math.min(param.max, Math.max(param.min, value)),
      };
    }),
  };
};
