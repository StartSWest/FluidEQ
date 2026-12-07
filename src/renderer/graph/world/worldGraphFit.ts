/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import type { IWorldAxis } from 'common/sceneWorldAxis';
import type { ISceneFrame } from '../sceneGl';
import { FULL_VIEW } from '../sceneView';
import type { IWorldInputs } from './worldInputs';

/**
 * A graph world's lens, fitted to the band each frame: its axis's 20 Hz end
 * under the grid's 20 Hz line and its 20 kHz end under the 20 kHz line,
 * wherever the camera's formulas have put the camera (`sceneWorldAxis.ts`).
 *
 * The camera is first stood upright, facing the axis square: where the
 * author's camera stands, looking level and straight across the line, so
 * the picture's plane holds both the axis and the world's up. In that plane
 * nothing is nearer the camera than anything else, so every frequency along
 * the axis is drawn at its own place between the ends, and a line that rises
 * with the music rises straight up its grid line. Looked down on from above,
 * a raised summit is nearer the camera and was drawn further out, the more
 * the further from the middle: Ridgeline's range, fitted with its camera
 * left tilted, put 10 kHz a third of an octave right of its line and 50 Hz
 * a fifth to the left (grid check, 2026-12-06). And a camera that sways
 * while it watches its target turns a little across the line, drawing one
 * half of it nearer than the other. The author's look down becomes a shift
 * of the lens, the axis kept at the height on screen the author's camera
 * put it at; the author's roll is dropped, as a grid is never rolled.
 *
 * A camera turned further than `MOST_TURNED` from facing the axis is not
 * stood up, as nothing the author framed would be left in the picture; the
 * lens is fitted to it as it is, and the Studio's grid check says where that
 * leaves the frequencies.
 *
 * The fit itself is a magnification and a shift, applied after the
 * projection as a lens would, taken about the axis's own height, which stays
 * where the author put it - the band's height is the level scale, and a line
 * resting at silence belongs where it rests. While the band lies inside the
 * panel, as it does in every view of the whole graph, the whole picture is
 * magnified alike and a sphere stays round. A closer look carries the band
 * past the panel's sides, and then only the width follows it: the
 * frequencies spread under the grid's new lines while the height keeps the
 * magnification the panel's width gives it, as the grid's own level scale
 * does. That is a closer look at the frequencies, not the camera moving in
 * (the plan Ivan chose on 2026-12-06: "the columns widen over the new
 * lines"); magnified alike, Ridgeline five times closer on the low mids
 * showed its cliff face and nothing that moved, its summits and line of
 * light lifted far over the top of the picture. Points are drawn larger by
 * the height's magnification, as three sizes them from the panel and never
 * from the projection.
 *
 * The band is in the panel's measure and the projection in the canvas's,
 * which is larger than the panel under the Backdrop (`sceneView.ts`), so the
 * band's ends are carried onto the canvas first.
 *
 * Left alone - the picture as its camera frames it, not stood up either -
 * when an end is behind the camera, when the two ends meet on screen (an
 * axis pointed at the camera has no width to fit), or when 20 kHz lands left
 * of 20 Hz, which no lens could turn round without turning the picture
 * upside down. The Studio's grid check names each of those to the author.
 */

/** Two ends closer than this on screen, in NDC, give no width to fit. */
const NARROWEST_AXIS = 1e-3;
/**
 * How far the lens may magnify or shrink the picture, by the panel's width.
 * Past it the author's framing is nowhere near the band and the picture
 * would be a smear or a dot; the fit then centres the axis on the band at
 * this magnification. A closer look's spread comes on top of it.
 */
const MOST_MAGNIFIED = 16;
/**
 * The furthest the author's camera may look away from facing the axis, up
 * or down or aside, and still be stood upright facing it: a third of a turn
 * keeps a camera looking down steeply on its line, and stops one looking
 * along the line or straight down on the ground from being swung away from
 * all it framed.
 */
const MOST_TURNED = Math.PI / 3;

const WHOLE_BAND: readonly [number, number, number, number] = [0, 1, 0, 1];
const UP = new Vector3(0, 1, 0);

/** The fit's step for each frame, or a step that does nothing without an axis. */
const createWorldGraphFit = (
  axis: IWorldAxis | undefined,
  camera: PerspectiveCamera,
  inputs: Pick<IWorldInputs, 'uniforms'>,
): ((frame: ISceneFrame) => void) => {
  if (!axis) {
    return () => undefined;
  }
  // Set to the panel's by every frame's inputs (`worldInputs.ts`).
  const pointScale = inputs.uniforms.uWorldPointScale;
  const low = new Vector3(...axis.from);
  const high = new Vector3(...axis.to);
  // Level and square to the axis, the way for which 20 Hz is on the left.
  // An axis standing straight up has no such way: never stood up.
  const facing = new Vector3(high.z - low.z, 0, low.x - high.x);
  const canStand = facing.lengthSq() > 1e-12;
  facing.normalize();

  const eye = new Vector3();
  const looking = new Vector3();
  const ahead = new Vector3();
  const seen = new Vector3();
  const stood = new Matrix4();
  const stoodView = new Matrix4();
  const turn = new Quaternion();
  const parentTurn = new Quaternion();
  const lens = new Matrix4();

  /** The end in the canvas's NDC through `view`, or nothing behind it. */
  const project = (end: Vector3, view: Matrix4) => {
    seen.copy(end).applyMatrix4(view);
    if (seen.z >= -camera.near) {
      return undefined;
    }
    seen.applyMatrix4(camera.projectionMatrix);
    return { x: seen.x, y: seen.y };
  };

  /** The camera looking along `stood`, where it stands. */
  const standUp = () => {
    turn.setFromRotationMatrix(stood);
    if (camera.parent) {
      camera.parent.getWorldQuaternion(parentTurn);
      turn.premultiply(parentTurn.invert());
    }
    camera.quaternion.copy(turn);
    camera.updateMatrixWorld(true);
  };

  return (frame) => {
    camera.updateMatrixWorld(true);
    camera.getWorldPosition(eye);
    camera.getWorldDirection(looking);
    const framedLow = project(low, camera.matrixWorldInverse);
    const framedHigh = project(high, camera.matrixWorldInverse);
    const stands =
      canStand &&
      looking.angleTo(facing) <= MOST_TURNED &&
      framedLow !== undefined &&
      framedHigh !== undefined;
    let view = camera.matrixWorldInverse;
    if (stands) {
      stood.lookAt(eye, ahead.copy(eye).add(facing), UP);
      stood.setPosition(eye);
      stoodView.copy(stood).invert();
      view = stoodView;
    }
    const a = project(low, view);
    const b = project(high, view);
    const width = a && b ? b.x - a.x : 0;
    if (!a || !b || width < NARROWEST_AXIS) {
      return;
    }
    const band = frame.spectrumRect ?? WHOLE_BAND;
    const panel = frame.view ?? FULL_VIEW;
    const across = (u: number) => 2 * (panel[0] + u * panel[2]) - 1;
    const from = across(band[0]);
    const to = across(band[1]);
    // The span the picture is magnified by: the band's, until a closer
    // look carries it past the panel's width.
    const framing = Math.min(to - from, 2 * panel[2]);
    const scale = Math.min(
      MOST_MAGNIFIED,
      Math.max(1 / MOST_MAGNIFIED, framing / width),
    );
    // Across, the frequencies follow the band the rest of the way: 1 for
    // every view of the whole graph.
    const spread = framing > 0 ? (scale * (to - from)) / framing : scale;
    // Centred on the band's middle: both ends exact while the scale is
    // inside its limits, and the axis in the middle of the band past them.
    const shift = (from + to) / 2 - (spread * (a.x + b.x)) / 2;
    // The axis's height on screen as drawn now, and where the author's own
    // camera had it: the same point unless the camera was stood up.
    const rest = (a.y + b.y) / 2;
    const framedRest =
      stands && framedLow && framedHigh
        ? (framedLow.y + framedHigh.y) / 2
        : rest;
    if (stands) {
      standUp();
    }
    // Row by row, as `set` takes it: x' = p x + t w and
    // y' = s y + (h - s r) w, which after the divide magnifies about the
    // axis, spreads it across by p, and carries its height r to the
    // author's h.
    lens.set(
      spread,
      0,
      0,
      shift,
      0,
      scale,
      0,
      framedRest - scale * rest,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
    );
    camera.projectionMatrix.premultiply(lens);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const panelScale: unknown = pointScale.value;
    if (typeof panelScale === 'number') {
      pointScale.value = panelScale * scale;
    }
  };
};

export default createWorldGraphFit;
