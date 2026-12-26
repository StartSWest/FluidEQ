/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import ChannelEnum from 'common/channels';
import { RENDERER_READY_EVENT } from 'common/constants';
import { DEFAULT_LIGHTING_SETTINGS } from 'common/lighting/lightingModel';
import type { IConvolutionCatalogEntry } from 'common/convolution';
import type { IGalleryQuery } from 'common/plusGallery';
import type { TLibraryRequest } from 'common/library/query';
import { INVOKES, REQUESTS } from '../../help-captures/harness/scenario';
import { GALLERY, pictureOf, posterOf } from './gallery';
import { sceneNumber } from './scene';
import type { ICostWatch } from './watch';

/**
 * Main, for a measurement: the captures' own machine (three outputs, the
 * engine on all of them, a ten-band EQ), and over it what a person with a
 * library, a player running elsewhere and, asked for, Plus would have.
 *
 * The Library's questions go to the server beside this page, which answers
 * them with main's real store over an invented library (`library.ts`).
 */

const query = new URLSearchParams(window.location.search);
const hasPlus = query.has('plus');
const isPlaying = query.has('music');

const ask = async (path: string, body?: unknown): Promise<unknown> => {
  const response = await fetch(`/__cost/library/${path}`, {
    method: 'POST',
    body: JSON.stringify(body ?? null),
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
};

/** One visualizer lent, or as many as a measurement goes through. */
const SCENES = Array.from(
  { length: Number(query.get('scenes') ?? 1) },
  (_, at) => sceneNumber(at),
);
const scenesListed = () => ({
  packs: SCENES.map(({ id, version, names, fallbackStyle, swatch }) => ({
    id,
    version,
    names,
    fallbackStyle,
    swatch,
  })),
  locked: [],
});

/** A scene as main hands it over; one of many brings a picture with it. */
const sceneLoaded = async (id: unknown) => {
  const at = SCENES.findIndex((scene) => scene.id === id);
  if (at < 1) {
    return SCENES[at];
  }
  const [, data] = (await pictureOf(`artwork-${at}`)).split(',');
  return {
    ...SCENES[at],
    artwork: { mime: 'image/webp', width: 960, height: 540, data },
  };
};

/** What the Convolution page lists. Without it the page falls over. */
const HEADPHONES = Array.from(
  { length: 60 },
  (_, index): IConvolutionCatalogEntry => ({
    id: `headphone-${index}`,
    name: `Headphone ${index + 1}`,
    provider: 'The Harness',
    sourceId: 'autoeq',
    sourceUrl: 'https://example.com/',
    downloadUrl: 'https://example.com/headphone.wav',
    format: 'wav',
    phase: 'minimum',
    sampleRate: 48000,
  }),
);

/** How many scenes main answers a page of the gallery with. */
const PAGE = 24;

let mode: unknown = query.get('windowMode') ?? 'app';

const watchOf = () =>
  (window as unknown as { windowCost: ICostWatch }).windowCost;

Object.assign(REQUESTS, {
  // Read by `measure.ts` as the moment the window would have been shown.
  [RENDERER_READY_EVENT]: () => {
    watchOf().readyAt = performance.now();
  },
  [ChannelEnum.LOG_ERROR]: (said: unknown[]) => {
    watchOf().errors.push(said.map(String).join(': ').slice(0, 400));
  },
  [ChannelEnum.GET_CONVOLUTION_CATALOG]: ([search]: unknown[]) =>
    HEADPHONES.filter(({ name }) =>
      name.toLowerCase().includes(String(search ?? '').toLowerCase()),
    ),
});

Object.assign(INVOKES, {
  'window-get-state': () => ({ mode, isMaximized: true, isPinned: false }),
  'window-set-mode': ([next]: unknown[]) => {
    mode = next;
    return next;
  },
  'library-summary-get': () => ask('summary'),
  'library-query': ([request]: unknown[]) =>
    ask('query', request as TLibraryRequest),
  'library-playlists-get': () => ({
    playlists: { version: 1, playlists: [] },
    wasReset: false,
  }),
  'library-queue-files': () => [],
  // Another program's song on the bar, as most people have one.
  'system-media-watch': (
    [enabled]: unknown[],
    emit: (channel: string, ...args: unknown[]) => void,
  ) => {
    if (enabled && isPlaying) {
      queueMicrotask(() =>
        emit('system-media-changed', {
          app: 'Spotify.exe',
          title: 'Two bars',
          artist: 'The Harness',
          isPlaying: true,
          positionMs: 12_000,
          durationMs: 240_000,
          canNext: true,
          canPrevious: true,
          canSeek: true,
          playing: [],
          coverId: '',
        }),
      );
    }
  },
  'lighting-state': () => ({
    supported: true,
    searching: false,
    settings: DEFAULT_LIGHTING_SETTINGS,
    devices: [],
    synapse: 'unknown',
    hasRazerDevices: false,
    heldByWindows: [],
    canOpenRazerChroma: false,
  }),
  'plus-public-scenes': ([limit]: unknown[]) =>
    GALLERY.slice(0, Number(limit) || 24).map((scene) => ({
      authorId: scene.authorId,
      sceneId: scene.sceneId,
      version: scene.version,
      names: scene.names,
      hasClip: false,
    })),
  'plus-public-poster': ([, sceneId]: unknown[]) => posterOf(String(sceneId)),
  ...(hasPlus
    ? {
        'account-state': () => ({
          status: 'signed-in',
          identity: { id: 'harness', email: 'member@example.com' },
        }),
        'entitlement-status': () => ({ state: 'active', plan: 'plus' }),
        'scene-packs-list': scenesListed,
        'scene-packs-refresh': scenesListed,
        'scene-packs-load': ([id]: unknown[]) => sceneLoaded(id),
        'plus-gallery-list': ([asked]: unknown[]) => {
          const { offset = 0 } = (asked ?? {}) as Partial<IGalleryQuery>;
          return {
            ok: true,
            scenes: GALLERY.slice(offset, offset + PAGE),
            more: offset + PAGE < GALLERY.length,
          };
        },
        'plus-gallery-picture': ([, sceneId]: unknown[]) =>
          posterOf(String(sceneId)),
      }
    : {}),
});
