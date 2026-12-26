/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookLikes } from '../../common/lookLikes';
import type { ILookListing } from '../../common/lookStore';
import LikeCount from '../plus/LikeCount';
import { LikeButton } from '../plus/GalleryParts';
import { setGalleryNotice } from '../plus/galleryActions';
import { listedLook, showLookLikes } from './lookStoreState';

/** What the last press on each heart asked for, while the server is being told. */
const wishes = new Map<string, boolean>();

/**
 * Likes a look, or takes it back. The heart changes at once and the server's
 * count replaces the guess; one that did not take puts it back and says so.
 * Pressed again while the server is still answering, the heart follows the
 * hand, and the server is told the last word and none in between.
 */
const pressHeart = async (look: ILookListing) => {
  const { id } = look;
  const now = listedLook(id) ?? look;
  const before: ILookLikes = {
    likes: now.likes ?? 0,
    recent: now.recentLikes ?? 0,
    liked: now.liked === true,
  };
  const wish = !before.liked;
  const by = wish ? 1 : -1;
  showLookLikes(id, {
    likes: Math.max(0, before.likes + by),
    recent: Math.max(0, before.recent + by),
    liked: wish,
  });
  const isTelling = wishes.has(id);
  wishes.set(id, wish);
  if (isTelling) {
    return;
  }
  let known = before;
  let told: boolean | undefined;
  while (told !== wishes.get(id)) {
    told = wishes.get(id) === true;
    // Each word is told after the one before it is answered, never beside it.
    // eslint-disable-next-line no-await-in-loop
    const answer = await window.electron?.ipcRenderer
      ?.likeLook?.(id, told)
      .catch(() => undefined);
    if (!answer) {
      wishes.delete(id);
      showLookLikes(id, known);
      setGalleryNotice({ ok: false, key: 'lookStore.like.offline' });
      return;
    }
    known = answer;
  }
  wishes.delete(id);
  showLookLikes(id, known);
};

/**
 * The heart of a theme or a piece, the scenes' own (`LikeButton`), on its
 * card and its page (Ivan, 2026-12-25, option A of the pictures: "en el pie,
 * como en las escenas"). Anybody signed in may press it, with the look or
 * without it. Before anybody has, the heart stands alone: hundreds of looks
 * each saying 0 read as an empty shop. A server from before likes sends no
 * count, and there is no heart.
 */
export default function LookHeart({
  look,
  name,
  className = '',
}: {
  look: ILookListing;
  name: string;
  className?: string;
}) {
  const { likes } = look;
  if (likes === undefined) {
    return null;
  }
  return (
    <LikeButton
      scene={{ likes, liked: look.liked === true }}
      name={name}
      className={`look-like${likes === 0 ? ' look-like--none' : ''}${className ? ` ${className}` : ''}`}
      onToggle={() => {
        pressHeart(look).catch(() => undefined);
      }}
    />
  );
}

/** How many like a piece, over its picture where its own heart is a press away. */
export function LikesMark({ likes }: { likes: number | undefined }) {
  return likes ? (
    <span className="look-likes-mark">
      <LikeCount likes={likes} />
    </span>
  ) : null;
}
