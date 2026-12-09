/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * Sharing FluidEQ on the social networks, from the maker's note.
 *
 * Kept out of the component and free of the DOM so the awkward parts — what
 * each network will and will not accept in a URL, and the post each one gets
 * — can be tested without rendering anything.
 */

import { PRODUCT_NAME } from './branding';
import type { Translate } from './i18n';

export type ShareNetwork = 'x' | 'linkedin' | 'facebook';

export interface IShareNetwork {
  id: ShareNetwork;
  /** Shown on the button. A brand name, so never translated. */
  label: string;
}

/**
 * The networks offered, in the order they are shown.
 *
 * Three, deliberately. A row of a dozen icons is a decision to make rather
 * than an invitation to share, and anyone who wants somewhere else has the
 * copy button.
 */
export const SHARE_NETWORKS: IShareNetwork[] = [
  { id: 'x', label: 'X' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'facebook', label: 'Facebook' },
];

/**
 * Who the post is being written for.
 *
 * `copy` is the clipboard button, which has no limit and no house style — it is
 * pasted wherever the reader is already writing.
 */
export type ShareAudience = ShareNetwork | 'copy';

/**
 * What gets posted, for sharing FluidEQ itself: the maker's note offers it
 * to whoever cannot give money (Ivan, 2026-12-08: "those who cannot donate
 * can still share fluideq on the social networks").
 *
 * The reader is somebody who has never opened FluidEQ, so each post says what
 * it is and what it does. One version per destination, because the three do
 * not read the same: X counts characters and shows the words in the post
 * itself, and counts a Chinese, Japanese or Korean character twice (its
 * version is written to that budget in every language, `shareScore.test.ts`);
 * LinkedIn is read at work and strips prefilled text, so its version exists
 * for the copy button beside it; Facebook is neither.
 *
 * NO EM DASHES, in any of them: the most recognisable tell of text a machine
 * wrote. And the address is NOT written into the words: every path appends
 * the URL after them, and a site named in the sentence came out as
 * "fluideq.com https://fluideq.com" in the composer.
 */
export const buildAppShareText = (
  t: Translate,
  audience: ShareAudience = 'copy',
): string => {
  const keys: Record<ShareAudience, Parameters<Translate>[0]> = {
    x: 'share.post.x',
    linkedin: 'share.post.linkedin',
    facebook: 'share.post.facebook',
    copy: 'share.post.copy',
  };
  return t(keys[audience], { name: PRODUCT_NAME });
};

/**
 * Where the share button sends them.
 *
 * None of these can carry the image. Every one of the three strips anything
 * but a link and its own preview, so the card has to be saved and attached by
 * hand — which is what the note beside the buttons says. What a URL CAN do is
 * open the composer with the words already in it, and that is the part worth
 * automating.
 */
export const getShareUrl = (
  network: ShareNetwork,
  text: string,
  url: string,
): string => {
  const encodedUrl = encodeURIComponent(url);
  switch (network) {
    case 'x':
      return `https://twitter.com/intent/tweet?text=${encodeURIComponent(
        text,
      )}&url=${encodedUrl}`;
    // LinkedIn dropped support for prefilled text on the share endpoint: it
    // now reads the link and nothing else. Passing the sentence anyway would
    // be writing something the user never sees, so this sends the link and
    // leaves the copy button to carry the words.
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    default:
      return url;
  }
};

/** Whether a network will actually show the text, so the UI can say so. */
export const carriesShareText = (network: ShareNetwork): boolean =>
  network === 'x';
