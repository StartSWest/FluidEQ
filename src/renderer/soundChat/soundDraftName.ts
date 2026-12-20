/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  ISoundPin,
  TSoundPinKind,
} from '../../common/soundChat/soundPins';
import { NONE_CHAIN_ID } from '../dsp/dspPresetCatalog';

/**
 * What a draft of the chat is called (Ivan, 2026-12-11: "it needs to name
 * the media title and artist").
 *
 * A draft made for a record - a song or an album, whatever plays it - is
 * called after it, "Title - Artist", wherever it is named: the presets'
 * plate, the DSP bar's chain, the card, and a preset kept from it. Without
 * a record, a draft that changes a preset is that preset, changed, as the
 * DSP page names a chain changed by hand (Ivan, 2026-12-09: "Disco
 * (Custom)"), and a new one takes the name the assistant gave it. None is
 * the rack switched off, not a preset to change: a draft over it is a new
 * one, never "None (modified)", which is what a Karaoke song's draft was
 * called and kept as.
 */

/** The pins that name a record. */
const RECORD_KINDS: ReadonlySet<TSoundPinKind> = new Set<TSoundPinKind>([
  'library',
  'album',
  'songs',
  'karaoke',
  'playing',
]);

/** The record a message's pins name, by its name; the first one. */
export const recordNameOfPins = (
  pins: readonly ISoundPin[],
): string | undefined => pins.find((pin) => RECORD_KINDS.has(pin.kind))?.name;

export interface ISoundDraftNaming {
  name: string;
  /** The preset it is a changed version of, where it is one. */
  tunedFrom?: string;
  /** The record it was made for, where it was made for one. */
  madeFor?: string;
}

export const soundDraftNaming = ({
  given,
  record,
  origin,
  base,
  modified,
}: {
  /** The name the assistant gave, or the one the draft already has. */
  given: string;
  record: string | undefined;
  /** The preset it changes, by id; None is no preset. */
  origin: string | undefined;
  /** That preset's own name, where it has one. */
  base: string | undefined;
  /** "<preset> (modified)", in the member's words. */
  modified: (base: string) => string;
}): ISoundDraftNaming => {
  const changes =
    origin !== undefined && origin !== NONE_CHAIN_ID && base !== undefined;
  const tuned = changes ? { tunedFrom: origin } : {};
  if (record) {
    return { name: record, madeFor: record, ...tuned };
  }
  return changes ? { name: modified(base), ...tuned } : { name: given };
};
