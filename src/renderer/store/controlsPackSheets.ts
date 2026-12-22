/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useLayoutEffect } from 'react';
import type { ILookPack } from '../../common/lookPack';
import { controlsPackCss } from './controlsPackCss';
import { takePackPictures } from './packPictureUrls';

/**
 * ONE SHEET FOR EACH KNOBS-AND-SLIDERS PACK THAT IS DRAWN, on the document
 * only while something draws it: the controls worn, and the picker's or the
 * Store's pictures of the others. A pack's pictures are a few hundred
 * kilobytes, and an account with many of them would otherwise carry every
 * one in the window's styles all the time.
 *
 * Counted by whoever draws it (`useControlsPackSheet`, and the worn theme for
 * as long as it is worn): the sheet goes in with the first. A new version of
 * the pack writes its sheet again.
 *
 * The last to stop drawing it does not take it out: it goes when the next
 * sheet comes in, or the next one is left. One waits at most: a picker of
 * forty knobs closed left all forty in, with their pictures. A sheet put in
 * or taken out restyles the whole document, and a theme changed for another
 * did both in the middle of React's commit, between one component's reading
 * of the page and the next's. Nothing carries its pack's name by then, so it
 * draws nothing while it waits.
 */
interface ISheet {
  element: HTMLStyleElement;
  version: number;
  users: number;
  /** Gives back the pictures the sheet points at (`packPictureUrls.ts`). */
  release: () => void;
}

const sheets = new Map<string, ISheet>();

/** Takes out the sheets nobody draws any more, with the document restyled anyway. */
const clearSpent = () =>
  sheets.forEach((held, id) => {
    if (held.users === 0) {
      held.element.remove();
      held.release();
      sheets.delete(id);
    }
  });

const take = (pack: ILookPack) => {
  if (typeof document === 'undefined' || !pack.controls) {
    return;
  }
  const held = sheets.get(pack.id);
  if (held) {
    held.users += 1;
    if (held.version !== pack.version) {
      const pictures = takePackPictures(pack);
      held.version = pack.version;
      held.element.textContent = controlsPackCss(
        pack.id,
        pack.controls,
        pictures.urls,
      );
      held.release();
      held.release = pictures.release;
    }
    return;
  }
  const element = document.createElement('style');
  element.dataset.controlsPack = pack.id;
  const pictures = takePackPictures(pack);
  element.textContent = controlsPackCss(pack.id, pack.controls, pictures.urls);
  document.head.append(element);
  clearSpent();
  sheets.set(pack.id, {
    element,
    version: pack.version,
    users: 1,
    release: pictures.release,
  });
};

const give = (id: string) => {
  const held = sheets.get(id);
  if (!held) {
    return;
  }
  if (held.users === 1) {
    // Those left before this one, which waits in their place.
    clearSpent();
  }
  held.users -= 1;
};

let wornId: string | undefined;
/**
 * The worn theme's own knob and slider, their sheet put on with the rest of
 * the theme and there already when the controls are drawn with it.
 */
export const drawThemeControls = (pack: ILookPack | undefined) => {
  const next = pack?.controls ? pack : undefined;
  if (next?.id === wornId) {
    return;
  }
  const last = wornId;
  wornId = next?.id;
  if (next) {
    take(next);
  }
  if (last !== undefined) {
    give(last);
  }
};

/**
 * The pack's sheet on the document for as long as the caller draws it.
 * Before the paint, so a control is never seen without its layers.
 */
const useControlsPackSheet = (pack: ILookPack | undefined) => {
  const id = pack?.id;
  const version = pack?.version;
  useLayoutEffect(() => {
    if (!pack || id === undefined) {
      return undefined;
    }
    take(pack);
    return () => give(id);
    // The pack object is new on every word from main; its id and version
    // are what say it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on what identifies the sheet, see above
  }, [id, version]);
};

export default useControlsPackSheet;
