/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties } from 'react';
import { lookColourCss } from '../../common/lookPackColour';
import type { ILookListing } from '../../common/lookStore';
import { LookPicture } from '../store/LookParts';
import useShownPreviews from '../store/lookPictureSide';
import { useLookStore } from '../store/lookStoreState';

function StorePicture({ look }: { look: ILookListing }) {
  const [preview] = useShownPreviews(look);
  return <LookPicture pack={look.id} preview={preview} fill />;
}

/**
 * A theme's picture in the show: the Store's own while the account lists it.
 * Signed out there is no listing and no picture, and the window without a
 * theme never has one: those are drawn, a small window in the theme's plate
 * and tint, or in the window's own colours.
 */
export default function ThemeShowArt({ id }: { id: string }) {
  const { listing, packs } = useLookStore();
  const look = listing.find((each) => each.id === id);
  if (look && look.previews.length > 0) {
    return <StorePicture look={look} />;
  }
  const pack = packs.find((each) => each.id === id);
  const base = (pack?.theme?.plate ?? pack?.rack)?.dark.base;
  const style = {
    ...(base === undefined ? {} : { '--show-art-base': lookColourCss(base) }),
    ...(pack?.theme?.tint ? { '--show-art-tint': pack.theme.tint } : {}),
  } as CSSProperties;
  return (
    <svg
      className="theme-show-art"
      viewBox="0 0 160 100"
      preserveAspectRatio="xMidYMid slice"
      style={style}
      aria-hidden="true"
    >
      <rect className="is-base" width="160" height="100" />
      <rect className="is-pane" x="5" y="13" width="14" height="74" rx="2" />
      <rect className="is-pane" x="22" y="13" width="94" height="74" rx="2" />
      <rect className="is-pane" x="119" y="13" width="36" height="74" rx="2" />
      <path
        className="is-curve"
        d="M22 44c14 0 18-14 30-14s14 14 27 14 12-7 20-7 9 6 17 6"
      />
      <path
        className="is-bands"
        d="M32 60v20M44 60v20M56 60v20M68 60v20M80 60v20M92 60v20M104 60v20"
      />
    </svg>
  );
}
