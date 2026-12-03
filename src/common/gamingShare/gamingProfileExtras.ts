/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  IGamingForumPost,
  IGamingPeopleSource,
  IYoursGamingProfile,
} from '../gaming';
import { cleanMadeFor } from './gamingShareCode';

/**
 * What Community adds to one of the listener's Gaming profiles: the post it
 * came from, whether it shows in Yours, and the listener's own post of it.
 * Read the same way where it is stored (main's profile files) and where it
 * arrives (the window), each field kept only in its own shape: a
 * hand-edited file, or an older main, must never hand anything a post
 * number that is not one.
 */
export type TGamingProfileExtras = Partial<
  Pick<IYoursGamingProfile, 'people' | 'listed' | 'forumPost'>
>;

type TRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is TRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isPost = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/** A Community post a profile came from, or nothing. */
export const asGamingPeopleSource = (
  value: unknown,
): IGamingPeopleSource | undefined =>
  isRecord(value) && isPost(value.post) && typeof value.author === 'string'
    ? { post: value.post, author: value.author.slice(0, 64) }
    : undefined;

/** The listener's own post of a profile, or nothing. */
export const asGamingForumPost = (
  value: unknown,
): IGamingForumPost | undefined =>
  isRecord(value) && isPost(value.post) && typeof value.own === 'boolean'
    ? {
        post: value.post,
        own: value.own,
        ...(typeof value.sound === 'string'
          ? { sound: value.sound.slice(0, 16) }
          : {}),
        ...(value.out === true ? { out: true } : {}),
        ...(value.room === false ? { room: false } : {}),
        ...(value.headphone === true ? { headphone: true } : {}),
        ...(Array.isArray(value.madeFor)
          ? { madeFor: cleanMadeFor(value.madeFor) }
          : {}),
      }
    : undefined;

/** The fields of `value` that are Community's, as they may be kept. */
export const gamingProfileExtras = (value: unknown): TGamingProfileExtras => {
  if (!isRecord(value)) {
    return {};
  }
  const people = asGamingPeopleSource(value.people);
  const forumPost = asGamingForumPost(value.forumPost);
  return {
    ...(people ? { people } : {}),
    ...(value.listed === false ? { listed: false } : {}),
    ...(forumPost ? { forumPost } : {}),
  };
};
