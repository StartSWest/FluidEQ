/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { TPickerPlace } from '../../../graph/lookPickerFilter';
import { LookPickerAt } from '../../../help/live/lookFigures';
import useTourFrames from '../useTourFrames';

/** How long each place stays open before the other. */
const PLACE_SECONDS = 3.6;
const PLACES: readonly TPickerPlace[] = ['everything', 'favorites'];

/**
 * The look picker as the guide draws it (`LookPickerAt`, on made-up scenes
 * and the factory's styles), two scenes and two styles starred: open on
 * Everything, where the starred ones keep their stars lit, then on
 * Favourites, which holds those four alone, and back.
 */
export default function FavouritesLive() {
  const [place, setPlace] = useState<TPickerPlace>(PLACES[0]);
  useTourFrames(
    (seconds) => {
      const next = PLACES[Math.floor(seconds / PLACE_SECONDS) % PLACES.length];
      setPlace((before) => (before === next ? before : next));
    },
    { fps: 4, still: 0 },
  );
  return <LookPickerAt place={place} />;
}
