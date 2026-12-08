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
 * Turning a score into something postable.
 *
 * Kept out of the component and free of the DOM so the awkward parts — what
 * each network will and will not accept in a URL, and how a score becomes a
 * sentence — can be tested without rendering anything.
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

/** Filename for the saved card. */
export const getShareFileName = (score: number, euphoric = false): string =>
  `fluideq-${euphoric ? 'euphoria' : 'score'}-${Math.max(
    0,
    Math.floor(score),
  )}.png`;

/**
 * Who the post is being written for.
 *
 * `copy` is the clipboard button, which has no limit and no house style — it is
 * pasted wherever the reader is already writing.
 */
export type ShareAudience = ShareNetwork | 'copy';

/**
 * The run, in one clause.
 *
 * The score is the reason somebody pressed share; it is not the reason anybody
 * else stops scrolling. So it goes at the END of every version below, after the
 * app has been introduced — a person who has never heard of FluidEQ needs to
 * know what it is before a number from it means anything.
 *
 * The streak named is the run's own, so "×10" is written only by a run that
 * reached ×10. There is no colour line any more: every post used to say the
 * streak ran to ×10 and "the whole interface lit up in colour", whatever the
 * run, because the card passed Colourful mode's switch in as the reason, and
 * that switch has been on for everyone since 2026-11-18. The game no longer
 * unlocks anything (Ivan, 2026-11-27), so there is no reward to claim either.
 */
const runClause = (
  t: Translate,
  score: number,
  multiplier: number,
  compact = false,
) => {
  const points = Math.max(0, Math.floor(score));
  const peak = Math.max(1, Math.floor(multiplier));
  return t(compact ? 'support.game.postRunShort' : 'support.game.postRun', {
    peak,
    points,
  });
};

/**
 * What gets posted.
 *
 * The app leads, every time. This text is an advert that happens to carry a
 * score, not a score that happens to name an app: the reader is somebody who
 * has never opened FluidEQ, and what reaches them has to say what it is and
 * what it does before it says how well anyone played.
 *
 * One version per destination, because the three do not read the same. X counts
 * characters and shows the words in the post itself; LinkedIn is read at work
 * and strips prefilled text, so its version exists for the copy button beside
 * it; Facebook is neither. The claims are the README's, unshortened past the
 * point where they stay true.
 *
 * NO EM DASHES, in any of them. It is the single most recognisable tell of text
 * a machine wrote, and a post advertising this app cannot be the thing people
 * scroll past for that reason. Commas and full stops do the same work.
 *
 * The band count is not in here either. "Up to 128 bands" is a specification,
 * and a stranger reading a post has no way to know whether that is a lot; what
 * sells the app is that the tuning follows the device on its own.
 *
 * Free, open source, and on Windows, macOS and Linux, in every language
 * (2026-11-27): the posts said "for Windows" in English whatever the
 * reader's language, and named a Smart EQ the app had since renamed Auto EQ
 * and turned into a memory of each song's sound.
 *
 * The address is NOT written into the words. Every path that uses this text
 * appends the URL after it, so a site named in the sentence came out as
 * "fluideq.com https://fluideq.com" in the composer.
 */
export const buildShareText = (
  t: Translate,
  score: number,
  multiplier: number,
  audience: ShareAudience = 'copy',
): string => {
  const post = (key: Parameters<Translate>[0], run: string) =>
    t(key, { name: PRODUCT_NAME, run });
  switch (audience) {
    // 280 characters including a link that counts as 23 whatever its length,
    // and X counts a Chinese, Japanese or Korean character twice: this is the
    // one version written to a budget, in every language, at the longest
    // score and multiplier the sentence can carry (`shareScore.test.ts`).
    // Everything that survives the cut is a thing the app does.
    case 'x':
      return post('support.game.postX', runClause(t, score, multiplier, true));
    case 'linkedin':
      return post('support.game.postLinkedIn', runClause(t, score, multiplier));
    case 'facebook':
      return post('support.game.postFacebook', runClause(t, score, multiplier));
    default:
      return post('support.game.postCopy', runClause(t, score, multiplier));
  }
};

/**
 * The same post with no score in it, for sharing FluidEQ itself: the maker's
 * note offers it to whoever cannot give money (Ivan, 2026-12-08: "those who
 * cannot donate can still share fluideq on the social networks"). The posts
 * already end on the score's clause, so leaving it empty keeps every
 * language's tested wording, X's character budget included.
 */
export const buildAppShareText = (
  t: Translate,
  audience: ShareAudience = 'copy',
): string => {
  const keys: Record<ShareAudience, Parameters<Translate>[0]> = {
    x: 'support.game.postX',
    linkedin: 'support.game.postLinkedIn',
    facebook: 'support.game.postFacebook',
    copy: 'support.game.postCopy',
  };
  return t(keys[audience], { name: PRODUCT_NAME, run: '' }).trim();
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
