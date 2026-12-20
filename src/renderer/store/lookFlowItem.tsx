/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  previewsForSide,
  type ILookListing,
  type TLookListingKind,
  type TPreviewSide,
} from '../../common/lookStore';
import type { ICoverFlowItem } from './CoverFlow';
import { LookPicture } from './LookParts';

/**
 * Kinds whose Store picture is the piece alone on a clear ground (a knob, a
 * handle, a meter's column, a wave's strip, a graph's lines): shown whole in
 * the card, where filling it would cut them. A theme's or a skin's picture is
 * a window and fills it.
 */
const WHOLE: ReadonlySet<TLookListingKind> = new Set([
  'knob',
  'slider',
  'meter',
  'wave',
  'graph',
]);

/**
 * A look as a card in a cover flow (Featured's parade, a shelf's): its Store
 * picture taken on a window of the same Brightness as this one, since the
 * flow stands on the window's own card, and its name.
 */
const lookFlowItem = (
  look: ILookListing,
  name: string,
  side: TPreviewSide,
  kind?: string,
): ICoverFlowItem => ({
  id: look.id,
  name,
  ...(kind === undefined ? {} : { kind }),
  picture: (
    <LookPicture
      pack={look.id}
      preview={previewsForSide(look.previews, side)[0]}
      className={WHOLE.has(look.kind) ? 'look-picture--whole' : undefined}
      fill
    />
  ),
});

export default lookFlowItem;
