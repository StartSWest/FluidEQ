/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  IDEA_MATERIALS,
  type IStudioIdeaCard,
  type TIdeaForm,
} from 'common/studioIdeas';
import { IDEA_VERTEX, ideaShader } from './ideaShaders';
import { IDEA_LEVELS, IDEA_ROWS } from './ideaSound';

/**
 * Draws ideas, all of them on one WebGL context: each picture is drawn on it
 * and copied to the picture's own canvas. A context a picture would take one
 * of the sixteen a window may hold from the scenes, and a chat can hold any
 * number of ideas. It is made by the first picture shown and let go with the
 * last.
 */

type TPaint = (
  canvas: HTMLCanvasElement,
  card: IStudioIdeaCard,
  sound: Uint8Array,
  seconds: number,
) => boolean;

interface IProgram {
  program: WebGLProgram;
  at: (name: string) => WebGLUniformLocation | null;
}

type TRgb = readonly [number, number, number];

const rgbOf = (hex: string): TRgb => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

/** Two to four colours as the four stops the shaders run between. */
export const colourStops = (colours: readonly string[]): number[] =>
  [0, 1, 2, 3].flatMap((stop) => {
    const place = (stop / 3) * (colours.length - 1);
    const low = rgbOf(colours[Math.floor(place)]);
    const high = rgbOf(colours[Math.ceil(place)]);
    const k = place - Math.floor(place);
    return low.map((value, at) => value * (1 - k) + high[at] * k);
  });

/** Whether a ground is a light one, as the eye weighs its colours. */
export const isLightGround = (hex: string) => {
  const [r, g, b] = rgbOf(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45;
};

const createPainter = () => {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl', {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) {
    return undefined;
  }
  let lost = false;
  surface.addEventListener('webglcontextlost', () => {
    lost = true;
  });
  const programs = new Map<TIdeaForm, IProgram | undefined>();

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) {
      return undefined;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };

  const build = (form: TIdeaForm): IProgram | undefined => {
    const program = gl.createProgram();
    const vertex = compile(gl.VERTEX_SHADER, IDEA_VERTEX);
    const fragment = compile(gl.FRAGMENT_SHADER, ideaShader(form));
    if (!program || !vertex || !fragment) {
      return undefined;
    }
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(
        `The idea "${form}" could not be drawn: ${gl.getShaderInfoLog(fragment) ?? ''}`,
      );
      return undefined;
    }
    return { program, at: (name) => gl.getUniformLocation(program, name) };
  };

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  // Between levels it runs smoothly; between moments it never mixes, which
  // the shaders ensure by reading each row at its middle.
  (
    [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const
  ).forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));

  const paint: TPaint = (canvas, card, sound, seconds) => {
    const context = canvas.getContext('2d');
    const { width, height } = canvas;
    if (lost || !context || width < 1 || height < 1) {
      return false;
    }
    if (!programs.has(card.form)) {
      programs.set(card.form, build(card.form));
    }
    const drawn = programs.get(card.form);
    if (!drawn) {
      return false;
    }
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.useProgram(drawn.program);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.LUMINANCE,
      IDEA_LEVELS,
      IDEA_ROWS,
      0,
      gl.LUMINANCE,
      gl.UNSIGNED_BYTE,
      sound,
    );
    gl.uniform2f(drawn.at('R'), width, height);
    gl.uniform1f(drawn.at('T'), seconds);
    gl.uniform3fv(drawn.at('uC'), colourStops(card.colours));
    gl.uniform3fv(drawn.at('uG'), [...rgbOf(card.ground)]);
    gl.uniform1f(drawn.at('uM'), IDEA_MATERIALS.indexOf(card.material));
    gl.uniform1f(drawn.at('uUp'), card.paint === 'up' ? 1 : 0);
    gl.uniform1f(drawn.at('uDay'), isLightGround(card.ground) ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (gl.isContextLost()) {
      return false;
    }
    context.drawImage(surface, 0, 0);
    return true;
  };

  return {
    paint,
    isLost: () => lost,
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
};

let painter: ReturnType<typeof createPainter>;
let pictures = 0;

/** A picture is on screen: what it draws with is kept until it goes. */
export const holdIdeaPainter = () => {
  pictures += 1;
  return () => {
    pictures -= 1;
    if (pictures === 0) {
      painter?.dispose();
      painter = undefined;
    }
  };
};

/** Draws an idea on its own canvas; false when this computer could not. */
export const paintIdea: TPaint = (canvas, card, sound, seconds) => {
  // A context the graphics driver took back is made again.
  if (painter?.isLost()) {
    painter = undefined;
  }
  painter ??= createPainter();
  return painter?.paint(canvas, card, sound, seconds) ?? false;
};
