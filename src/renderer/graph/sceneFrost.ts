/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TSceneProbeRect } from './sceneInk';
import { linkPostProgram, type IPostPass } from './scenePostPass';

/**
 * THE GLASS OVER A SCENE, FROSTED BY THE SCENE ITSELF. A pane laid over a
 * picture that is drawn anew on every frame was frosted by the stylesheet
 * (`backdrop-filter`): on each of those frames the compositor copied what was
 * behind the pane at the display's full size, blurred the copy and drew it
 * back, for as long as the scene played. The same frost is drawn here, on the
 * canvas, at the few pixels that survive it: the place behind the pane is
 * halved until its blur is a few pixels wide, blurred there, and laid back
 * over its own place. The page lays the pane's colour over it and nothing
 * else.
 *
 * The picture is the stylesheet's: a Gaussian whose standard deviation is the
 * blur, in the picture's own encoded values, reading only what is inside the
 * pane and mirrored at its edges, and then the filter's `saturate`.
 *
 * NOT UNIT-TESTED beyond `frostPlan`, for the reason `sceneGl.ts` gives:
 * jsdom has no WebGL. Compared in headless Chrome with the filter it stands
 * in for.
 */

/** A pane of frosted glass over the canvas. */
export interface ISceneFrostPane {
  /** Its place, in fractions of the canvas, from its top left. */
  rect: TSceneProbeRect;
  /** The blur, as a share of the canvas's height. */
  blur: number;
  /** The stylesheet's `saturate()`: 1 leaves the colours as they are. */
  saturate: number;
}

/** The narrowest blur, in pixels of the picture it is made in, that is smooth. */
const LEAST_SIGMA = 2.5;
/** Halvings at most: a sixteenth each way holds any blur the app offers. */
const MOST_HALVINGS = 4;
/** Where a Gaussian is cut: past it, a hundredth of its weight. */
const REACH = 2.6;
/** The most taps the shader makes each side of a pixel, two pixels to a tap. */
const TAPS = 12;

export interface IFrostPlan {
  /** The place on the canvas, in its pixels, from its bottom left. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The picture's size after each halving; the last is blurred. */
  sizes: readonly (readonly [number, number])[];
  /** The blur left to do in the last picture's pixels. */
  sigma: number;
}

/**
 * How a pane is frosted on a canvas of `canvasWidth × canvasHeight`, or
 * undefined where there is nothing of it to frost.
 *
 * Halving a picture and stretching it back blur it a little by themselves,
 * and that much is taken off the Gaussian: a box of `scale` pixels has a
 * variance of `(scale² - 1) / 12`, and the tent a linear filter stretches it
 * back with one of `(scale² - 1) / 6`.
 */
export const frostPlan = (
  { rect: [left, top, right, bottom], blur }: ISceneFrostPane,
  canvasWidth: number,
  canvasHeight: number,
): IFrostPlan | undefined => {
  const x = Math.max(0, Math.round(left * canvasWidth));
  const y = Math.max(0, canvasHeight - Math.round(bottom * canvasHeight));
  const width = Math.min(canvasWidth, Math.round(right * canvasWidth)) - x;
  const height =
    Math.min(canvasHeight, canvasHeight - Math.round(top * canvasHeight)) - y;
  const sigma = blur * canvasHeight;
  if (width <= 0 || height <= 0 || !(sigma > 0)) {
    return undefined;
  }
  const halvings = Math.min(
    MOST_HALVINGS,
    Math.max(0, Math.floor(Math.log2(sigma / LEAST_SIGMA))),
  );
  const scale = 2 ** halvings;
  const already = (scale * scale - 1) / 4;
  return {
    x,
    y,
    width,
    height,
    sizes: Array.from({ length: Math.max(1, halvings) }, (_, at) => {
      const by = halvings === 0 ? 1 : 2 ** (at + 1);
      return [
        Math.max(1, Math.round(width / by)),
        Math.max(1, Math.round(height / by)),
      ] as const;
    }),
    sigma: Math.sqrt(Math.max(0.01, sigma * sigma - already)) / scale,
  };
};

// Pairs of pixels in one linear tap each, at the point between them their two
// weights put it.
const BLUR_SOURCE = `#version 300 es
precision highp float;
uniform sampler2D uInput;
uniform vec2 uAlong;
uniform float uSigma;
out vec4 fragColor;
float weight(float at) {
  return exp(-0.5 * at * at / (uSigma * uSigma));
}
void main() {
  vec2 size = vec2(textureSize(uInput, 0));
  vec2 here = gl_FragCoord.xy / size;
  vec2 step = uAlong / size;
  vec4 sum = texture(uInput, here);
  float all = 1.0;
  float reach = uSigma * ${REACH.toFixed(1)};
  for (int tap = 0; tap < ${TAPS}; tap += 1) {
    float near = float(tap) * 2.0 + 1.0;
    if (near > reach) {
      break;
    }
    float a = weight(near);
    float b = weight(near + 1.0);
    float both = a + b;
    vec2 off = step * (near + b / both);
    sum += (texture(uInput, here + off) + texture(uInput, here - off)) * both;
    all += both * 2.0;
  }
  fragColor = sum / all;
}
`;

const LAY_SOURCE = `#version 300 es
precision highp float;
uniform sampler2D uInput;
uniform vec4 uPlace;
uniform float uSaturate;
out vec4 fragColor;
void main() {
  vec4 colour = texture(uInput, (gl_FragCoord.xy - uPlace.xy) / uPlace.zw);
  // The filter specification's own matrix. Alike for a premultiplied colour,
  // which it only scales, and held inside its alpha as the filter holds it.
  float grey = dot(colour.rgb, vec3(0.213, 0.715, 0.072));
  fragColor = vec4(
    clamp(mix(vec3(grey), colour.rgb, uSaturate), 0.0, colour.a), colour.a);
}
`;

interface ITarget {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
}

interface ISceneFrost {
  /** Frosts every pane of one frame, on the canvas's own framebuffer. */
  frame(panes: readonly (IFrostPlan & { saturate: number })[]): void;
  /** Frees the pictures between the passes, which the next frame makes again. */
  shed(): void;
  dispose(): void;
}

/** The passes on `gl`, or undefined where the context will not make them. */
const createSceneFrost = (
  gl: WebGL2RenderingContext,
): ISceneFrost | undefined => {
  const blur = linkPostProgram(gl, BLUR_SOURCE, ['uInput', 'uAlong', 'uSigma']);
  const lay = linkPostProgram(gl, LAY_SOURCE, [
    'uInput',
    'uPlace',
    'uSaturate',
  ]);
  if (!blur || !lay) {
    blur?.dispose();
    lay?.dispose();
    return undefined;
  }
  /** By their size, which a pane keeps from one frame to the next. */
  const targets = new Map<string, ITarget>();
  const taken = new Set<string>();

  const release = (target: ITarget) => {
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.framebuffer);
  };

  /** `role` keeps apart two pictures of one size that are in use at once. */
  const targetFor = (
    role: string,
    width: number,
    height: number,
  ): ITarget | undefined => {
    const key = `${role} ${width}x${height}`;
    taken.add(key);
    const kept = targets.get(key);
    if (kept) {
      return kept;
    }
    const texture = gl.createTexture();
    const framebuffer = gl.createFramebuffer();
    if (!texture || !framebuffer) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(framebuffer);
      return undefined;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // What lies past the pane's edge is its own picture mirrored, as the
    // filter reads it.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    const made = { texture, framebuffer, width, height };
    targets.set(key, made);
    return made;
  };

  const pass = (
    program: IPostPass,
    from: ITarget,
    to: ITarget | null,
    uniforms: () => void,
  ) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.framebuffer ?? null);
    program.use(from.texture);
    uniforms();
    program.draw();
  };

  /**
   * What lies behind a pane, halved by linear blits: from the canvas's own
   * picture, and each time from the last.
   */
  const shrunk = ({ x, y, width, height, sizes }: IFrostPlan) =>
    sizes.reduce<ITarget | null | undefined>((from, [w, h], at) => {
      const to = from === undefined ? from : targetFor(`half ${at}`, w, h);
      if (!to) {
        return undefined;
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from?.framebuffer ?? null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.framebuffer);
      const box: [number, number, number, number] = from
        ? [0, 0, from.width, from.height]
        : [x, y, x + width, y + height];
      gl.blitFramebuffer(...box, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      return to;
    }, null);

  return {
    frame: (panes) => {
      // The clip is the canvas's: the small pictures are written whole, and
      // only what is laid back on the canvas honours it.
      const clipped = gl.isEnabled(gl.SCISSOR_TEST);
      taken.clear();
      panes.forEach((pane) => {
        gl.disable(gl.SCISSOR_TEST);
        const small = shrunk(pane);
        const across = small && targetFor('across', small.width, small.height);
        if (!small || !across) {
          return;
        }
        gl.viewport(0, 0, small.width, small.height);
        pass(blur, small, across, () => {
          gl.uniform2f(blur.where.uAlong, 1, 0);
          gl.uniform1f(blur.where.uSigma, pane.sigma);
        });
        pass(blur, across, small, () => {
          gl.uniform2f(blur.where.uAlong, 0, 1);
          gl.uniform1f(blur.where.uSigma, pane.sigma);
        });
        if (clipped) {
          gl.enable(gl.SCISSOR_TEST);
        }
        gl.viewport(pane.x, pane.y, pane.width, pane.height);
        pass(lay, small, null, () => {
          gl.uniform4f(
            lay.where.uPlace,
            pane.x,
            pane.y,
            pane.width,
            pane.height,
          );
          gl.uniform1f(lay.where.uSaturate, pane.saturate);
        });
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (clipped) {
        gl.enable(gl.SCISSOR_TEST);
      }
      // A pane that changed size or went leaves its last pictures behind.
      [...targets].forEach(([key, target]) => {
        if (!taken.has(key)) {
          release(target);
          targets.delete(key);
        }
      });
    },
    shed: () => {
      targets.forEach(release);
      targets.clear();
    },
    dispose: () => {
      targets.forEach(release);
      targets.clear();
      blur.dispose();
      lay.dispose();
    },
  };
};

/**
 * The scene worker's side of it: the panes the page last named, and the passes
 * on the worker's current context. Asked after every drawn frame, as the
 * probe is (`createSceneProbing`), and after it, so that what reads how
 * bright the picture is reads the picture.
 */
export const createSceneFrosting = () => {
  let asked: readonly ISceneFrostPane[] = [];
  let frost: ISceneFrost | null | undefined;
  return {
    /** The glass over the canvas from now on; none leaves the picture bare. */
    ask: (panes: readonly ISceneFrostPane[]) => {
      asked = panes;
      if (panes.length === 0) {
        frost?.shed();
      }
    },
    /** A frame of `width × height` has just been drawn on the canvas. */
    drew: (gl: WebGL2RenderingContext, width: number, height: number) => {
      if (asked.length === 0) {
        return;
      }
      // Made once per context; null once the context has refused it.
      frost ??= createSceneFrost(gl) ?? null;
      frost?.frame(
        asked.flatMap((pane) => {
          const plan = frostPlan(pane, width, height);
          return plan ? [{ ...plan, saturate: pane.saturate }] : [];
        }),
      );
    },
    /** What the next frame makes again, while nobody can see the canvas. */
    shed: () => frost?.shed(),
    /** The context went, and its objects with it. */
    lost: () => {
      frost = undefined;
    },
    dispose: () => {
      frost?.dispose();
      frost = undefined;
    },
  };
};
