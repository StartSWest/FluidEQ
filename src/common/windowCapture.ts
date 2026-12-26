/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A picture of FluidEQ's own window, taken to be posted on the forum (Ivan,
 * 2026-12-10: "a capture icon ... to take a capture of the app and share it
 * in the forum", and "no server"). The forum is GitHub's, and GitHub takes a
 * picture only from the person's own browser, so the picture goes to the
 * clipboard and the member pastes it into the topic they open there:
 * nothing of it is stored by FluidEQ or sent anywhere by it.
 */

/** Takes the picture, and answers the moment it is taken. */
export const WINDOW_CAPTURE_TAKE = 'window-capture-take';
/** Puts the picture last taken on the clipboard, and answers with a preview. */
export const WINDOW_CAPTURE_PREVIEW = 'window-capture-preview';
/** The picture last taken, on the clipboard again. */
export const WINDOW_CAPTURE_COPY = 'window-capture-copy';
/** The picture last taken is let go. */
export const WINDOW_CAPTURE_DROP = 'window-capture-drop';

/** The preview's widest side: a dialog shows it, nobody posts it. */
export const WINDOW_CAPTURE_PREVIEW_WIDTH = 1440;

export interface IWindowCapture {
  /** A PNG data URL, no wider than `WINDOW_CAPTURE_PREVIEW_WIDTH`. */
  preview: string;
  /** The picture's own size, as it lies on the clipboard. */
  width: number;
  height: number;
}
