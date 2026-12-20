/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** A place in a song, waiting for the loader to put that song on a deck. */
export interface IPendingRestore {
  trackId: string;
  positionMs: number;
  /**
   * Picked up and played, rather than cued: a press asked for it
   * (`useSurpriseReturn`), where a session brought back at launch did not
   * (`useSessionMemory`) and must never start making sound by itself.
   */
  startsPlaying?: boolean;
}

/** Whether this song is loaded to wait for Play rather than to be heard. */
export const isCuedOnly = (
  restore: IPendingRestore | undefined,
  trackId: string,
): boolean => restore?.trackId === trackId && restore.startsPlaying !== true;
