/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IPresetListing } from '../../../common/presetShare/presetCommunity';
import type { TPresetRatingRefusal } from '../../../common/presetShare/presetRatings';
import type { TSharePresetLinkRefusal } from '../../../common/presetShare/sharedPresetLink';
import { requestAccountPanel } from '../../account/accountPanel';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import { makePresetShortLink } from '../ownPresets/share/presetShareActions';

/**
 * One of the listener's presets in Community, or not (premium 0135): what
 * the server said of each, kept for the window's life so its notes ask once,
 * and the press that lists it or takes it out.
 *
 * A preset is listed under the link its current sound makes: a link is made
 * for what the preset plays now, so a preset edited since it was first
 * shared goes into Community as it sounds today, and the link it was first
 * shared under is taken out with it. A preset that came from another
 * member's link is theirs: its notes offer no listing, and the press says so.
 */

/** What the notes know: unknown yet, the server's answer, or not theirs. */
export type TListingKnown =
  | { state: 'unknown' }
  | { state: 'unavailable' }
  | { state: 'theirs' }
  | { state: 'known'; listing: IPresetListing };

export type TListOutcome =
  | 'listed'
  | 'unlisted'
  | 'not-yours'
  | 'unavailable'
  | TSharePresetLinkRefusal
  | TPresetRatingRefusal;

const UNKNOWN: TListingKnown = { state: 'unknown' };
let known = new Map<string, TListingKnown>();
const asked = new Set<string>();
const listeners = new Set<() => void>();

const set = (presetId: string, value: TListingKnown) => {
  known = new Map(known).set(presetId, value);
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** What is known of one preset's place in Community. */
export const useCommunityListing = (presetId: string): TListingKnown =>
  useSyncExternalStore(subscribe, () => known.get(presetId) ?? UNKNOWN);

const bridge = () => window.electron?.ipcRenderer;

/**
 * Asks the server, once per preset, whether a shared preset is listed. A
 * preset never shared is known at once: not listed. Signed out, it stays
 * unknown and the notes offer the press, which opens the sign-in.
 */
export const loadCommunityListing = async (
  preset: IDspCatalogEntry,
): Promise<void> => {
  if (asked.has(preset.id)) {
    return;
  }
  asked.add(preset.id);
  const ask = bridge()?.fetchPresetListing;
  if (!ask) {
    set(preset.id, { state: 'unavailable' });
    return;
  }
  if (!preset.sharedId) {
    set(preset.id, {
      state: 'known',
      listing: { listed: false, featured: false, visible: true },
    });
    return;
  }
  const answer = await ask(preset.sharedId).catch(() => undefined);
  if (!answer?.ok) {
    // Asked again next time the notes open, unless the server has no such
    // thing at all.
    if (answer?.problem === 'unavailable') {
      set(preset.id, { state: 'unavailable' });
    } else {
      asked.delete(preset.id);
    }
    return;
  }
  set(
    preset.id,
    answer.listing === null
      ? { state: 'theirs' }
      : { state: 'known', listing: answer.listing },
  );
};

/** Lists one of the listener's presets in Community, or takes it out. */
export const setCommunityListed = async (
  preset: IDspCatalogEntry,
  listed: boolean,
): Promise<TListOutcome> => {
  const list = bridge()?.listSharedPreset;
  // Not known yet (a press from the ⋯ before the notes have asked): asked
  // now, so a preset that came by another member's link is never listed as
  // a copy under this listener's name.
  if (preset.sharedId && known.get(preset.id)?.state !== 'known') {
    asked.delete(preset.id);
    await loadCommunityListing(preset);
  }
  const current = known.get(preset.id);
  if (!list || current?.state === 'unavailable') {
    return 'unavailable';
  }
  if (current?.state === 'theirs') {
    return 'not-yours';
  }
  const link = await makePresetShortLink(preset);
  if (!link.ok) {
    if (link.reason === 'signed-out') {
      requestAccountPanel('home');
    }
    return link.reason;
  }
  const answer = await list(link.id, listed);
  if (!answer.ok) {
    if (answer.reason === 'signed-out') {
      requestAccountPanel('home');
    }
    return answer.reason;
  }
  // The link it was first shared under, if its sound has changed since:
  // out of Community with the old sound, whichever way this press went.
  if (preset.sharedId && preset.sharedId !== link.id) {
    await list(preset.sharedId, false).catch(() => undefined);
  }
  const featured =
    current?.state === 'known' ? current.listing.featured : false;
  set(preset.id, {
    state: 'known',
    listing: { listed: answer.listed, featured, visible: true },
  });
  return answer.listed ? 'listed' : 'unlisted';
};
