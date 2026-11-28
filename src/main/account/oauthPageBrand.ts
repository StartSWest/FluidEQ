/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { BRAND_MARK, PRODUCT_NAME } from '../../common/branding';
// The header's own drawings, run here rather than traced: the pen, the tail
// and the squircle are arithmetic with no imports of their own, so main can
// load them as they are (`mainLoadsWithoutAliases.test.ts` holds that).
import BRAND_SQUIRCLE from '../../renderer/components/brandSquircle';
import { buildWordmark } from '../../renderer/shell/wordmark/wordmarkPen';
import {
  TAIL_POINTS,
  tailOffsets,
  tailOutline,
} from '../../renderer/shell/wordmark/wordmarkTail';

/**
 * FluidEQ's name as the title bar, the amp, the site and the account emails
 * carry it (Ivan, 2026-11-28: "match the app and handwritten title"): the
 * logo drawn as the app icon, and the name in the broad pen with the Q's tail
 * at rest. The page has no window to borrow colours from, so the run is the
 * shipped Ocean theme's, as the site and the emails print it: the accent's
 * greener end at the logo's left edge, the accent, and "on" where the tail
 * leaves the Q. Its stops are CSS properties (`--ink-*`), so the light
 * scheme can deepen them for a white page.
 */

/** The header's proportions: a 44px logo, an 8px gap and a 36px word. */
const HEADER_WORD_PX = 36;
/** The tail's length from the Q at the header's size, px (`wordmarkRoom`). */
const TAIL_PX = 22;
/**
 * How far before the word the run starts, in lettering units: the logo and
 * its gap at the header's size (`WORDMARK_LOGO_LEAD`), so the F picks the
 * colour up where the logo's edge leaves it.
 */
const LOGO_LEAD = 170;

const round = (value: number) => Number(value.toFixed(3));

const wordSvg = (): string => {
  const { path, box, tailEnd, tailWidth } = buildWordmark();
  // Lettering units per pixel at the header's size: the tail is laid out in
  // pixels by the header, and drawn here in the word's own units.
  const unit = box.height / HEADER_WORD_PX;
  const tail = tailOutline(
    tailOffsets(new Array<number>(TAIL_POINTS).fill(0)),
    TAIL_PX,
    12,
    Math.max(1.5, (tailWidth * HEADER_WORD_PX) / box.height),
  );
  const width = tailEnd.x + TAIL_PX * unit - box.x;
  return `<svg class="word" viewBox="${round(box.x)} ${round(box.y)} ${round(width)} ${round(box.height)}" role="img" aria-label="${PRODUCT_NAME}">
<defs>
<linearGradient id="word-ink" gradientUnits="userSpaceOnUse" x1="${round(box.x - LOGO_LEAD)}" y1="0" x2="${round(tailEnd.x)}" y2="0"><stop offset="0" class="ink-from"/><stop offset=".5" class="ink-mid"/><stop offset="1" class="ink-to"/></linearGradient>
<linearGradient id="word-tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="ink-to"/><stop offset=".8" class="ink-to"/><stop offset="1" class="ink-to" stop-opacity="0"/></linearGradient>
</defs>
<path d="${path}" fill="url(#word-ink)"/>
<path d="${tail}" transform="translate(${round(tailEnd.x)} ${round(tailEnd.y - 12 * unit)}) scale(${round(unit)})" fill="url(#word-tail)"/>
</svg>`;
};

/**
 * The header's logo (`SignalBrandMark`) at rest, attribute for attribute: the
 * squircle's face rising from its depth, the light across its top, the edge,
 * and the thick wave with its glint. The face is the dark icon in both
 * schemes, as the emails' and the taskbar's are.
 */
const markSvg = `<svg class="mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="mark-fill" x1=".15" y1=".05" x2=".85" y2=".95"><stop offset="0" stop-color="#19212c"/><stop offset=".5" stop-color="#0e1520"/><stop offset="1" stop-color="#0b1119"/></linearGradient>
<radialGradient id="mark-depth" cx=".5" cy=".6" r=".5"><stop offset="0" class="logo-3" stop-opacity=".22"/><stop offset=".6" class="logo-3" stop-opacity=".05"/><stop offset="1" class="logo-3" stop-opacity="0"/></radialGradient>
<linearGradient id="mark-light" x1="0" y1="0" x2="0" y2=".5"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="mark-edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="logo-1"/><stop offset=".5" class="logo-3"/><stop offset="1" class="logo-5"/></linearGradient>
<linearGradient id="mark-wave" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="logo-1"/><stop offset=".25" class="logo-2"/><stop offset=".5" class="logo-3"/><stop offset=".75" class="logo-4"/><stop offset="1" class="logo-5"/></linearGradient>
<clipPath id="mark-clip"><path d="${BRAND_SQUIRCLE}"/></clipPath>
<filter id="mark-glow" filterUnits="userSpaceOnUse" x="-8" y="-8" width="64" height="64"><feDropShadow class="glow" dx="0" dy="0" stdDeviation="1"/></filter>
</defs>
<path d="${BRAND_SQUIRCLE}" fill="url(#mark-fill)"/>
<g clip-path="url(#mark-clip)"><rect width="48" height="48" fill="url(#mark-depth)"/><rect width="48" height="24" fill="url(#mark-light)"/></g>
<path d="${BRAND_SQUIRCLE}" fill="none" stroke="url(#mark-edge)" stroke-width="1.9"/>
<g transform="translate(7.636 7.636) scale(.6818)" fill="none" stroke-linecap="round">
<path class="wave" d="${BRAND_MARK.path}" pathLength="60" stroke="url(#mark-wave)" stroke-width="6.4" filter="url(#mark-glow)"/>
<path class="glint" d="${BRAND_MARK.path}" pathLength="60" stroke="#fff" stroke-width="1.3" stroke-opacity=".45" stroke-dasharray="0 5 22 60" transform="translate(0 -1.6)"/>
</g>
</svg>`;

let lockup: string | undefined;

/**
 * The logo and the name side by side, as one piece of markup. The pen is
 * swept once, the first time a page is asked for, and never at startup.
 */
const brandLockup = (): string => {
  lockup ??= `<div class="brand">${markSvg}${wordSvg()}</div>`;
  return lockup;
};

export default brandLockup;
