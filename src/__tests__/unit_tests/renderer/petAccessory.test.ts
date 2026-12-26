/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A hat sits on her head (Ivan, 2026-12-20, of the first pictures: "el
 * sombrero no está muy alineado"). It was a picture laid over her; it is
 * painted in her own frame, so its pin is on the same point of her in every
 * pose and at every size.
 */

import { drawFurPet, furPalette, type IFurFrame } from 'renderer/pet/furPaint';
import {
  accessorySpot,
  type IPaintedAccessory,
} from 'renderer/pet/petAccessory';
import { REST_POSE, type IPetPose } from 'renderer/pet/petPose';

type TMatrix = [number, number, number, number, number, number];

/** A canvas that keeps where it is, as a canvas does, and draws nothing. */
const canvas = () => {
  let now: TMatrix = [1, 0, 0, 1, 0, 0];
  const kept: TMatrix[] = [];
  const by = (m: TMatrix) => {
    const [a, b, c, d, e, f] = now;
    now = [
      a * m[0] + c * m[1],
      b * m[0] + d * m[1],
      a * m[2] + c * m[3],
      b * m[2] + d * m[3],
      a * m[4] + c * m[5] + e,
      b * m[4] + d * m[5] + f,
    ];
  };
  const drawn: { pin: [number, number]; width: number }[] = [];
  const own = {
    save: () => kept.push(now),
    restore: () => {
      now = kept.pop() ?? now;
    },
    translate: (x: number, y: number) => by([1, 0, 0, 1, x, y]),
    rotate: (r: number) =>
      by([Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]),
    scale: (x: number, y: number) => by([x, 0, 0, y, 0, 0]),
    drawImage: (
      _image: unknown,
      x: number,
      y: number,
      width: number,
      height: number,
    ) => {
      const [a, b, c, d, e, f] = now;
      const px = x + width * 0.48;
      const py = y + height * 0.8;
      drawn.push({ pin: [a * px + c * py + e, b * px + d * py + f], width });
    },
  };
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy(own, {
    get: (target, name) =>
      name in target ? target[name as keyof typeof own] : () => gradient,
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { context, drawn };
};

const HAT: IPaintedAccessory = {
  image: { width: 240, height: 200 } as HTMLCanvasElement,
  picture: 'hat',
  spot: 'crown',
  width: 0.9,
  pin: [48, 80],
  turn: -9,
};

const paint = (
  pose: Partial<IPetPose>,
  art: number,
  accessory?: IPaintedAccessory,
) => {
  const { context, drawn } = canvas();
  const frame: IFurFrame = {
    art,
    pad: 0,
    ratio: 1,
    palette: furPalette([74, 211, 220], [126, 245, 232]),
    pose: { ...REST_POSE, ...pose },
    joy: 0,
    waveTravel: 0,
    star: 0,
    starScale: 1,
    starTurn: 0,
    press: 0,
    accessory,
  };
  drawFurPet(context, frame);
  return drawn;
};

const RADIUS = 30;

it('paints nothing on her with no theme, and one hat with one', () => {
  expect(paint({}, 100)).toHaveLength(0);
  expect(paint({}, 100, HAT)).toHaveLength(1);
});

it('puts the pin on the middle of her head, standing still', () => {
  const [{ pin }] = paint({}, 100, HAT);
  expect(pin[0]).toBeCloseTo(50);
  // Her body's middle is 0.98 of her radius over her feet, the brim 0.62 more.
  expect(pin[1]).toBeCloseTo(50 + 34.5 - 1.6 * RADIUS);
});

it.each<[string, Partial<IPetPose>]>([
  ['hops', { hop: 0.5 }],
  ['leans', { lean: -0.26, swayX: -0.2 }],
  ['is squashed', { scaleX: 1.12, scaleY: 0.86 }],
  ['is turned round', { scaleX: -1, lean: 0.2 }],
])('keeps it on the same point of her when she %s', (_what, change) => {
  const pose = { ...REST_POSE, ...change };
  const [{ pin }] = paint(change, 100, HAT);
  // The same point of her, moved as her body is: feet, lean, then squash.
  const y = -1.6 * RADIUS * pose.scaleY;
  expect(pin[0]).toBeCloseTo(
    50 + pose.swayX * RADIUS - Math.sin(pose.lean) * y,
  );
  expect(pin[1]).toBeCloseTo(
    84.5 - pose.hop * RADIUS + Math.cos(pose.lean) * y,
  );
  // Control: she did move, so a hat left where it was would be off her.
  const [{ pin: still }] = paint({}, 100, HAT);
  expect(Math.hypot(pin[0] - still[0], pin[1] - still[1])).toBeGreaterThan(2);
});

it('is as large on her at every one of her sizes', () => {
  [52, 72, 126].forEach((art) => {
    const [{ width }] = paint({}, art, HAT);
    expect(width / art).toBeCloseTo(0.9 * 0.6);
  });
});

it('turns glasses with her face, and not a hat', () => {
  const looking = { faceX: 1, faceY: 0 };
  const ahead = { faceX: 0, faceY: 0 };
  const moved = (spot: 'brow' | 'crown') =>
    accessorySpot({ spot }, looking, 0, RADIUS)[0] -
    accessorySpot({ spot }, ahead, 0, RADIUS)[0];
  expect(moved('brow')).toBeGreaterThan(5);
  expect(moved('crown')).toBe(0);
});
