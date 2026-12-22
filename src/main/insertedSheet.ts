/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log';

export interface IInsertedSheet {
  /** Draws the page by `css` from now on. */
  set: (css: string) => void;
  /** Whether the page is drawn by what was last asked for. */
  isDrawn: () => boolean;
}

/**
 * One stylesheet a page of ours is drawn by, put in from here and changed for
 * the next: the new one goes in before the old one is taken out, so nothing
 * is seen undressed. One change at a time, and of those asked for meanwhile
 * only the last: two at once each took out the same old sheet, and the one
 * between them stayed in the page for good.
 */
export const createInsertedSheet = (
  contents: Pick<
    Electron.WebContents,
    'insertCSS' | 'removeInsertedCSS' | 'isDestroyed'
  >,
  onDrawn: () => void = () => undefined,
): IInsertedSheet => {
  let wanted: string | undefined;
  let drawn: string | undefined;
  let key: string | undefined;
  let isChanging = false;

  const isDrawn = () => !isChanging && wanted !== undefined && drawn === wanted;

  const change = () => {
    if (
      isChanging ||
      wanted === undefined ||
      drawn === wanted ||
      contents.isDestroyed()
    ) {
      return;
    }
    const last = key;
    isChanging = true;
    drawn = wanted;
    contents
      .insertCSS(wanted)
      .then((next) => {
        key = next;
        return last === undefined
          ? undefined
          : contents.removeInsertedCSS(last);
      })
      .catch((error: unknown) => {
        // Its window was closed under it: there is nothing left to draw.
        if (!contents.isDestroyed()) {
          log.info('A sheet could not be put in its page', error);
        }
      })
      .finally(() => {
        isChanging = false;
        if (isDrawn()) {
          onDrawn();
        }
        change();
      });
  };

  return {
    set: (css) => {
      wanted = css;
      change();
    },
    isDrawn,
  };
};
