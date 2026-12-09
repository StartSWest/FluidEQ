/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { SPECTRUM_FULL_TEXELS } from 'common/sceneSpectrumFull';
import type { ISceneFrame } from './sceneGl';
import { createSlowSpectrum, frameStepMs } from './sceneSignals';
import { createSpectrumFullOfFrame } from './sceneSpectrumFullFrame';

/**
 * Contract 11's whole spectrum on the shader path (`sceneGl.ts`): two R8 rows
 * `SPECTRUM_FULL_TEXELS` wide - the spectrum now and eased - filtered and
 * clamped as the other spectra are, and the vec2 saying which of their
 * texels hold measured sound.
 *
 * Made only for a program that reads it. A uniform no line of the scene uses
 * is optimised out, its location is null, and then nothing is created, eased
 * or uploaded for it: every scene written before contract 11 costs exactly
 * what it did.
 *
 * NOT UNIT-TESTED, like `sceneGl.ts` and for its reason: what it uploads is
 * worked out in `sceneSpectrumFullFrame.ts` and `sceneSignals.ts`, which are.
 */

/**
 * Their texture units: after the contract's four (0-3), the two palettes
 * (4-5) and the units FluidEQ's own looks take (4-10,
 * `engineLooks/lookGl.ts`), so they share a unit with nothing whichever
 * program reads them. WebGL2 guarantees sixteen.
 */
const SPECTRUM_FULL_UNIT = 11;
const SPECTRUM_FULL_SLOW_UNIT = 12;

export interface ISpectrumFullGl {
  /** Upload this frame's whole spectrum and bind it, before the draw. */
  upload(frame: ISceneFrame): void;
  /** Whether the eased one has arrived where it is going. */
  settled(): boolean;
  dispose(): void;
}

const createRow = (gl: WebGL2RenderingContext, unit: number) => {
  const texture = gl.createTexture();
  if (!texture) {
    return null;
  }
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    SPECTRUM_FULL_TEXELS,
    1,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    new Uint8Array(SPECTRUM_FULL_TEXELS),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
};

const uploadRow = (
  gl: WebGL2RenderingContext,
  unit: number,
  texture: WebGLTexture,
  at: WebGLUniformLocation | null,
  texels: Uint8Array,
) => {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texSubImage2D(
    gl.TEXTURE_2D,
    0,
    0,
    0,
    SPECTRUM_FULL_TEXELS,
    1,
    gl.RED,
    gl.UNSIGNED_BYTE,
    texels,
  );
  gl.uniform1i(at, unit);
};

/**
 * The whole spectrum for `program`, or undefined when it reads none of it;
 * null when it reads it and a texture could not be made.
 */
export const createSpectrumFullGl = (
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
): ISpectrumFullGl | undefined | null => {
  const nowAt = gl.getUniformLocation(program, 'uSpectrumFull');
  const slowAt = gl.getUniformLocation(program, 'uSpectrumFullSlow');
  const dataAt = gl.getUniformLocation(program, 'uSpectrumFullData');
  if (!nowAt && !slowAt && !dataAt) {
    return undefined;
  }
  const now = nowAt ? createRow(gl, SPECTRUM_FULL_UNIT) : null;
  const slowRow = slowAt ? createRow(gl, SPECTRUM_FULL_SLOW_UNIT) : null;
  if ((nowAt && !now) || (slowAt && !slowRow)) {
    gl.deleteTexture(now);
    gl.deleteTexture(slowRow);
    return null;
  }
  const fullOf = createSpectrumFullOfFrame();
  const slow = createSlowSpectrum(SPECTRUM_FULL_TEXELS);
  let previousTime: number | undefined;
  return {
    upload: (frame) => {
      const full = fullOf(frame);
      if (now) {
        uploadRow(gl, SPECTRUM_FULL_UNIT, now, nowAt, full.texels);
      }
      if (slowRow) {
        slow.ease(full.texels, frameStepMs(frame, previousTime));
        previousTime = frame.timeSeconds;
        uploadRow(gl, SPECTRUM_FULL_SLOW_UNIT, slowRow, slowAt, slow.bytes);
      }
      gl.uniform2f(dataAt, full.data[0], full.data[1]);
    },
    settled: () => !slowRow || slow.settled(),
    dispose: () => {
      gl.deleteTexture(now);
      gl.deleteTexture(slowRow);
    },
  };
};
