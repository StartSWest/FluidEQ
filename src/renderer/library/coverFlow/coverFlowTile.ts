/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Library's generated tile (`LibraryCoverArt`), painted on a canvas for
 * the Cover Flow scene: the same hue from the same name and the same
 * initials, for a song or album with no cover, or one that will not decode.
 */
import {
  libraryTileHue,
  libraryTileInitials,
} from '../../../common/library/artwork';
import { coverStops, type ICoverFace } from '../../utils/coverTile';
import readableContext from './coverFlowCanvas';

/** On a theme's panel: what its squares are made of, and its ink on them. */
export interface ICoverFlowSquare {
  face: ICoverFace;
  ink: string;
}

const drawTile = (
  label: string,
  edge: number,
  square?: ICoverFlowSquare,
): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = edge;
  canvas.height = edge;
  const context = readableContext(canvas);
  if (!context) {
    return canvas;
  }
  const hue = libraryTileHue(label);
  // 155 degrees, as the tile's CSS gradient runs.
  const angle = (155 - 90) * (Math.PI / 180);
  const half = edge / 2;
  const dx = Math.cos(angle) * half;
  const dy = Math.sin(angle) * half;
  const gradient = context.createLinearGradient(
    half - dx,
    half - dy,
    half + dx,
    half + dy,
  );
  const [from, to] = square
    ? coverStops(square.face, label)
    : [`hsl(${hue}deg 58% 34%)`, `hsl(${hue}deg 66% 20%)`];
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  context.fillStyle = gradient;
  context.fillRect(0, 0, edge, edge);
  context.fillStyle = square?.ink ?? 'rgba(255, 255, 255, 0.92)';
  context.font = `700 ${edge * 0.3}px -apple-system, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(libraryTileInitials(label), half, half);
  return canvas;
};

export default drawTile;
