/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A SHAPE FOR A WHITE WINDOW, WHERE IT CAN ONLY DARKEN. It was the
 * stylesheet's work: the whole layer turned to greys, inverted and multiplied
 * into the window, three passes over every pixel of it on every frame. What
 * they came to over a page `b`, for a shape of alpha `a` and grey `g`, is
 * `b * (1 - a) + a * b * (1 - g)`, which is `b * (1 - a * g)`: black laid
 * plainly over the page at `a * g`. So the shape is made that black once,
 * and laid down as any other picture is.
 */

/** `filter: grayscale(1)`'s own weights. */
const RED = 0.2126;
const GREEN = 0.7152;
const BLUE = 0.0722;

/** `pixels`, RGBA, as the black that darkens what is under it by as much. */
export const shadePixels = (pixels: Uint8ClampedArray): void => {
  for (let at = 0; at < pixels.length; at += 4) {
    const grey =
      (RED * pixels[at] + GREEN * pixels[at + 1] + BLUE * pixels[at + 2]) / 255;
    pixels[at] = 0;
    pixels[at + 1] = 0;
    pixels[at + 2] = 0;
    pixels[at + 3] *= grey;
  }
};

const shades = new WeakMap<OffscreenCanvas, OffscreenCanvas>();

/** The shade of a shape's picture, made the first time it is asked for. */
export const shadeOf = (image: OffscreenCanvas): OffscreenCanvas => {
  const made = shades.get(image);
  if (made) {
    return made;
  }
  const { width, height } = image;
  const shade = new OffscreenCanvas(width, height);
  const context = shade.getContext('2d');
  if (!context) {
    return image;
  }
  context.drawImage(image, 0, 0);
  const read = context.getImageData(0, 0, width, height);
  shadePixels(read.data);
  context.putImageData(read, 0, 0);
  shades.set(image, shade);
  return shade;
};
