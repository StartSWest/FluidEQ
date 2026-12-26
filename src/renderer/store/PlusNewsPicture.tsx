/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties } from 'react';
import type { ILookListing } from '../../common/lookStore';
import { WALL_THEMES } from '../components/featureTour/plusWallPieces';
import { LookPicture } from './LookParts';
import useShownPreviews from './lookPictureSide';

/** As many looks as the card's side has room for. */
const SLICES = 3;

/**
 * The part of each still a slice shows, as `inset(top right bottom left)`:
 * a slice is 142 pixels wide, and a whole window in it is a smudge. Each is
 * the piece of its graph that says which theme it is.
 */
const STILL_PART: Readonly<Record<string, string>> = {
  synthwave: 'inset(7% 7% 52% 63%)',
  'jade-temple': 'inset(16% 65% 43% 5%)',
  cathedral: 'inset(22% 55% 37% 15%)',
  'walnut-study': 'inset(28% 38% 31% 32%)',
  'card-table': 'inset(14% 64% 45% 6%)',
  honeycomb: 'inset(18% 60% 41% 10%)',
  bauhaus: 'inset(10% 64% 49% 6%)',
  washi: 'inset(8% 4% 51% 66%)',
};

/** The graph, in a Store picture of the whole window. */
const PREVIEW_PART = 'inset(16% 40% 55% 14%)';

const stillOf = (look: ILookListing): string | undefined =>
  look.kind === 'theme'
    ? WALL_THEMES.find(({ id }) => id === look.id)?.picture
    : undefined;

/** A Store picture, for a look the app ships no still of. */
function StorePicture({ look }: { look: ILookListing }) {
  const [preview] = useShownPreviews(look);
  return <LookPicture pack={look.id} preview={preview} fill />;
}

/**
 * What joined Plus, as one picture cut on the slant: up to three looks, one
 * over another. Those the app ships a still of come first, so the card is
 * whole from its first frame and offline; the others bring theirs from the
 * Store into a slice that already has its size.
 */
export default function PlusNewsPicture({
  looks,
}: {
  looks: readonly ILookListing[];
}) {
  const shown = [
    ...looks.filter((look) => stillOf(look) !== undefined),
    ...looks.filter((look) => stillOf(look) === undefined),
  ].slice(0, SLICES);
  return (
    <span
      className="plus-news-notice__picture"
      style={{ '--slices': shown.length } as CSSProperties}
    >
      {shown.map((look, index) => {
        const still = stillOf(look);
        return (
          <span
            key={look.id}
            className="plus-news-notice__slice"
            style={
              {
                '--slice': index,
                '--part': still
                  ? (STILL_PART[look.id] ?? 'none')
                  : PREVIEW_PART,
              } as CSSProperties
            }
          >
            {still ? (
              <img src={still} alt="" draggable={false} />
            ) : (
              <StorePicture look={look} />
            )}
          </span>
        );
      })}
    </span>
  );
}
