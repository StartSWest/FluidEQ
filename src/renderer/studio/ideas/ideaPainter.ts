/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { checkMemberSceneSource } from 'common/memberSceneRules';
import { ideaPack } from 'common/studioIdeaTrial';
import {
  compileScene,
  createSceneContext,
  type ISceneFrame,
  type ISceneProgram,
} from '../../graph/sceneGl';

/**
 * Draws ideas with the scene engine's own program (`sceneGl.ts`), all of
 * them on one WebGL2 context: each picture is drawn on it and copied to the
 * picture's own canvas. A context a picture would take one of the sixteen a
 * window may hold from the scenes, and a chat can hold any number of ideas.
 * It is made by the first picture shown and let go with the last.
 *
 * An idea's source comes from a model or a saved chat. main held it to the
 * scene rules and tried it in the scene engine before the member saw it
 * (`ideaTools.ts`), but a chat's file can be edited since: it is held to
 * the rules again here, and one that breaks them is never built.
 */

interface IPainter {
  /** Builds the idea's program once: whether it could be. */
  build(source: string): Promise<boolean>;
  /** False when it is not built, or this computer could not draw it. */
  paint(canvas: HTMLCanvasElement, source: string, frame: ISceneFrame): boolean;
  isLost(): boolean;
  dispose(): void;
}

const createPainter = (): IPainter | undefined => {
  const surface = document.createElement('canvas');
  const gl = createSceneContext(surface);
  if (!gl) {
    return undefined;
  }
  let lost = false;
  surface.addEventListener('webglcontextlost', () => {
    lost = true;
  });
  const building = new Map<string, Promise<boolean>>();
  const programs = new Map<string, ISceneProgram>();

  const make = async (source: string) => {
    if (checkMemberSceneSource(source).length > 0) {
      return false;
    }
    try {
      const result = await compileScene(gl, ideaPack(source));
      if (!result.ok) {
        console.error(`An idea's picture could not be built: ${result.log}`);
        return false;
      }
      programs.set(source, result.program);
      return true;
    } catch (error) {
      // No nonblocking compile on this GPU: the card keeps its colours. A
      // build called off because the page went away is no fault to report.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        console.error("An idea's picture could not be built:", error);
      }
      return false;
    }
  };

  return {
    build: (source) => {
      const known = building.get(source);
      if (known) {
        return known;
      }
      const made = make(source);
      building.set(source, made);
      return made;
    },
    paint: (canvas, source, frame) => {
      const context = canvas.getContext('2d');
      const program = programs.get(source);
      const { width, height } = canvas;
      if (lost || !context || !program || width < 1 || height < 1) {
        return false;
      }
      if (surface.width !== width || surface.height !== height) {
        surface.width = width;
        surface.height = height;
      }
      program.draw(frame, width, height);
      if (gl.isContextLost()) {
        return false;
      }
      context.drawImage(surface, 0, 0);
      return true;
    },
    isLost: () => lost,
    dispose: () => {
      programs.forEach((program) => program.dispose());
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
};

let painter: IPainter | undefined;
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

const painterNow = () => {
  // A context the graphics driver took back is made again.
  if (painter?.isLost()) {
    painter = undefined;
  }
  painter ??= createPainter();
  return painter;
};

/** Builds an idea's picture on this window's painter: whether it could be. */
export const buildIdea = (source: string): Promise<boolean> =>
  painterNow()?.build(source) ?? Promise.resolve(false);

/** Draws `frame` of a built idea on its own canvas; false when it could not. */
export const paintIdea = (
  canvas: HTMLCanvasElement,
  source: string,
  frame: ISceneFrame,
): boolean => painterNow()?.paint(canvas, source, frame) ?? false;
