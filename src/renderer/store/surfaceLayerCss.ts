/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  IRadialLayer,
  ISurface,
  TLayerFit,
  TSurfaceLayer,
} from '../../common/lookPack';
import { lookColourCss } from '../../common/lookPackColour';

/**
 * One layer of a pack's surface as CSS, the same for a window's surface, a
 * rail of its frame, a slider's face and a plate.
 */

export const px = (value: number) => `${Math.round(value * 100) / 100}px`;

/** A picture is quoted as the app writes it: its own address for data the parser let through. */
export const url = (data: string) => `url("${data}")`;

const stopsCss = (stops: [Parameters<typeof lookColourCss>[0], number][]) =>
  stops.map(([colour, at]) => `${lookColourCss(colour)} ${at}%`).join(', ');

export const radialCss = ({ radial }: IRadialLayer): string => {
  const [x, y] = radial.at;
  return `radial-gradient(circle at ${x}% ${y}%, ${stopsCss(radial.stops)})`;
};

/** A picture's size where it takes its surface's. */
const FIT_SIZE: Record<TLayerFit, string> = {
  cover: 'cover',
  width: '100% auto',
  height: 'auto 100%',
};

export const surfaceLayerCss = (
  layer: TSurfaceLayer,
  pictures: Record<string, string>,
): string | undefined => {
  if ('picture' in layer) {
    const data = pictures[layer.picture];
    if (data === undefined) {
      return undefined;
    }
    const [x, y] = layer.at ?? [0, 0];
    const size = layer.fit
      ? FIT_SIZE[layer.fit]
      : `${px(layer.width)} ${px(layer.height)}`;
    return `${url(data)} ${x}% ${y}% / ${size} ${layer.repeat ?? 'repeat'}`;
  }
  if ('gradient' in layer) {
    return `linear-gradient(${layer.gradient.angle}deg, ${stopsCss(layer.gradient.stops)})`;
  }
  return radialCss(layer);
};

/** A surface's layers that can be drawn, top first, each with its blend. */
export const drawnLayers = (
  surface: ISurface | undefined,
  pictures: Record<string, string>,
): { css: string; blend: string }[] =>
  (surface?.layers ?? []).flatMap((layer) => {
    const css = surfaceLayerCss(layer, pictures);
    return css === undefined ? [] : [{ css, blend: layer.blend ?? 'normal' }];
  });
