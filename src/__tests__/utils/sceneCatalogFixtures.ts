/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Rows of the gallery's catalog as the site serves them (fluideq-premium
 * 0136, `scene_catalog()`): `gallery_scenes`' columns without the asker's.
 */

export const CATALOG_AUTHOR = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';

export const catalogRow = (
  sceneId: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  author_id: CATALOG_AUTHOR,
  author_name: 'A Maker',
  author_handle: 'maker',
  scene_id: sceneId,
  version: 2,
  category: 'nature',
  category2: null,
  names: { en: sceneId },
  swatch: ['#112233', '#445566'],
  has_photo: false,
  likes: 3,
  likes_week: 1,
  adds: 2,
  updated_at: '2026-11-29T10:00:00+00:00',
  official: false,
  fluideq_helper: false,
  kind: 'fluideq',
  first_version: 1,
  first_published_at: '2026-11-01T10:00:00+00:00',
  version_note: null,
  version_notes: null,
  clip: null,
  ...extra,
});

export const catalogDocument = (scenes: unknown[], version = 7) =>
  JSON.stringify({ format: 1, version, scenes });
