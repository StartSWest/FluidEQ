/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createContext, useContext, useEffect, useState } from 'react';
import { lookPreviewItem, type ILookPreviewRef } from '../../common/lookStore';

/**
 * One of the Store's pictures of a look, as main fetched it from the server
 * (`look-store-preview`): the address of the file it keeps, or undefined
 * while it is on its way or cannot be had. Asked once per picture for the
 * window's life.
 */

const cache = new Map<string, string>();
const pending = new Map<string, Promise<string | undefined>>();

const load = (pack: string, sha12: string): Promise<string | undefined> => {
  const key = lookPreviewItem(pack, sha12);
  const known = pending.get(key);
  if (known) {
    return known;
  }
  const api = window.electron?.ipcRenderer;
  const asked = (api?.lookStorePreview?.(pack, sha12) ?? Promise.resolve(null))
    .then((url) => {
      if (url) {
        cache.set(key, url);
      } else {
        pending.delete(key);
      }
      return url ?? undefined;
    })
    .catch(() => {
      pending.delete(key);
      return undefined;
    });
  pending.set(key, asked);
  return asked;
};

/**
 * Pictures already in hand, by look id, shown as they are and never fetched:
 * What's New draws Store cards from the previews the app ships
 * (`assets/store`), whole offline and from their first frame. Empty
 * everywhere else, as the gallery's `SceneStillsContext` is.
 */
export const LookStillsContext = createContext<ReadonlyMap<string, string>>(
  new Map(),
);

export const useLookPreview = (
  pack: string,
  preview: ILookPreviewRef | undefined,
): string | undefined => {
  const still = useContext(LookStillsContext).get(pack);
  const key = preview ? lookPreviewItem(pack, preview.sha12) : undefined;
  const [url, setUrl] = useState(key ? cache.get(key) : undefined);
  useEffect(() => {
    if (!preview || !key || still !== undefined) {
      setUrl(undefined);
      return undefined;
    }
    const cached = cache.get(key);
    setUrl(cached);
    if (cached) {
      return undefined;
    }
    let live = true;
    load(pack, preview.sha12)
      .then((next) => {
        if (live) {
          setUrl(next);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [pack, preview, key, still]);
  return still ?? url;
};
