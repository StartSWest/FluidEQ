/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IGalleryScene, TPlusCategory } from 'common/plusGallery';

/** As many scenes as the gallery held in December 2026. */
const SCENES = 123;

const CATEGORIES: readonly TPlusCategory[] = [
  'nature',
  'water',
  'cities',
  'space',
  'party',
  'abstract',
  'worlds-3d',
  'fantasy',
];

const colour = (at: number) =>
  `#${((at * 10_368_889) % 0x1000000).toString(16).padStart(6, '0').slice(0, 6)}`;

/** A gallery of made-up scenes, every one with a poster of the real size. */
export const GALLERY: readonly IGalleryScene[] = Array.from(
  { length: SCENES },
  (_, at): IGalleryScene => ({
    official: at % 3 === 0,
    lookId: `member:harness-author-${at % 9}:scene-${at}`,
    authorId: `harness-author-${at % 9}`,
    sceneId: `scene-${at}`,
    authorName: `Maker ${at % 9}`,
    authorHandle: `maker_${at % 9}`,
    version: 1 + (at % 4),
    category: CATEGORIES[at % CATEGORIES.length],
    names: { en: `Invented scene ${at + 1}` },
    swatch: [colour(at), colour(at + 40), colour(at + 80)],
    hasPhoto: true,
    likes: (at * 37) % 211,
    likesWeek: at % 17,
    adds: (at * 53) % 409,
    updatedAt: new Date(1_790_000_000_000 - at * 7_200_000).toISOString(),
    liked: false,
    added: false,
    contract: 8,
  }),
);

const drawPoster = (sceneId: string): Promise<Blob> => {
  const at = Number(sceneId.replace(/\D/g, '')) || 0;
  const canvas = new OffscreenCanvas(960, 540);
  const pen = canvas.getContext('2d');
  if (!pen) {
    throw new Error('No canvas to draw a poster on');
  }
  const ground = pen.createLinearGradient(0, 0, 960, 540);
  ground.addColorStop(0, colour(at));
  ground.addColorStop(1, colour(at + 80));
  pen.fillStyle = ground;
  pen.fillRect(0, 0, 960, 540);
  // Detail enough to weigh what a scene's own frame does, about 130 KB.
  for (let mark = 0; mark < 2600; mark += 1) {
    pen.strokeStyle = colour(at + mark);
    pen.beginPath();
    pen.arc(
      (mark * 97 + at * 13) % 960,
      (mark * 61) % 540,
      4 + (mark % 23),
      0,
      5,
    );
    pen.stroke();
  }
  return canvas.convertToBlob({ type: 'image/webp', quality: 0.8 });
};

const asText = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const addressOf = (sceneId: string) => `/__cost/poster/${sceneId}`;

/** Drawn the first time it is asked for, and kept by the server between runs. */
const drawnOnce = async (sceneId: string): Promise<Blob> => {
  const address = addressOf(sceneId);
  const kept = await fetch(address);
  let bytes = kept.status === 200 ? await kept.blob() : undefined;
  if (!bytes) {
    bytes = await drawPoster(sceneId);
    await fetch(address, { method: 'POST', body: bytes });
  }
  return bytes;
};

/** A picture's bytes written out as a data address. */
export const pictureOf = async (sceneId: string): Promise<string> =>
  asText(await drawnOnce(sceneId));

/**
 * A scene's poster as main answers it: its bytes written out, or, with
 * `?pictures=address`, the address it is served from. Both ways show the very
 * same files.
 */
export const posterOf = async (sceneId: string): Promise<string> => {
  const bytes = await drawnOnce(sceneId);
  return new URLSearchParams(window.location.search).get('pictures') ===
    'address'
    ? addressOf(sceneId)
    : asText(bytes);
};
