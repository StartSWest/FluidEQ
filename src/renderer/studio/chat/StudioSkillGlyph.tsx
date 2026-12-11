/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import type { TStudioSkillPick } from 'common/studioSkillPicks';

/** Each skill as a small picture of what it makes, on a 20-unit grid. */
const PATHS: Record<TStudioSkillPick, ReactNode> = {
  columns: (
    <path d="M3.5 16.5v-6h3v6M8.5 16.5v-11h3v11M13.5 16.5v-8h3v8M2 16.5h16" />
  ),
  waves: (
    <>
      <path d="M2 9c2-5 4-5 5.5-.5S11 13 12.5 8.5 16 5 18 8" />
      <path d="M2 14.500c2-3 4-3 5.5-.5s3.5 2 5 0 3.5-2 5.5 0" opacity=".5" />
    </>
  ),
  leds: (
    <>
      <path d="M3.5 16.500h3M3.5 13h3M3.5 9.500h3M8.5 16.500h3M8.5 13h3M8.5 9.500h3M8.5 6h3M13.5 16.500h3M13.5 13h3" />
      <path d="M8.5 2.800h3M13.5 8h3" opacity=".5" />
    </>
  ),
  needles: (
    <>
      <path d="M2.5 14.500a7.5 7.5 0 0 1 15 0" />
      <path d="M10 14.5 13.6 8" />
      <circle cx="10" cy="14.5" r="1.2" />
      <path d="M2.5 17.500h15" opacity=".5" />
    </>
  ),
  scope: (
    <>
      <rect x="2.5" y="3.5" width="15" height="13" rx="3" />
      <path d="M4.5 10h2.500l1.5-3.5 2.5 7 1.5-3.500h3" />
    </>
  ),
  glass: (
    <>
      <path d="M6 2.500h8v11.500a4 4 0 0 1-8 0Z" />
      <path d="M6 9.500h8" />
      <path d="M8.3 4.800v2" opacity=".5" />
    </>
  ),
  metal: (
    <>
      <circle cx="10" cy="10" r="7.2" />
      <path
        d="M5.2 7.500c2-2.5 5-3.2 7.5-2.200M6 13.500c2.8 1.8 6 1.5 8.3-.8"
        opacity=".6"
      />
    </>
  ),
  glow: (
    <>
      <circle cx="10" cy="10" r="3" />
      <path d="M10 2v2.500M10 15.500V18M2 10h2.500M15.5 10H18M4.4 4.400l1.7 1.700M13.9 13.900l1.7 1.700M15.6 4.400l-1.7 1.700M6.1 13.900l-1.7 1.7" />
    </>
  ),
  beat: (
    <>
      <circle cx="10" cy="10" r="2.6" />
      <path d="M14 6a5.7 5.7 0 0 1 0 8M6 14a5.7 5.7 0 0 1 0-8" />
      <path
        d="M16.4 3.600a9 9 0 0 1 0 12.800M3.6 16.400a9 9 0 0 1 0-12.8"
        opacity=".5"
      />
    </>
  ),
  peaks: (
    <>
      <path
        d="M3.5 16.500V12h3v4.500M8.5 16.500V8h3v8.500M13.5 16.500v-5h3v5"
        opacity=".5"
      />
      <path d="M3.5 7.500h3M8.5 4h3M13.5 8.500h3" />
    </>
  ),
  colours: (
    <>
      <circle cx="7.5" cy="8" r="4.7" />
      <circle cx="12.5" cy="8" r="4.7" />
      <circle cx="10" cy="12.3" r="4.7" />
    </>
  ),
  grid: (
    <>
      <path
        d="M2.5 4.500h15M2.5 10h15M2.5 15.500h15M6 2.500v15M11.5 2.500v15M15.5 2.500v15"
        opacity=".5"
      />
      <path d="M3 13c3 0 3-6 5.5-6s3 5 4.5 5 2-2 4.5-2" />
    </>
  ),
  lighter: <path d="M11.2 2 4.5 11.500h4.800L8.6 18l6.9-9.500h-4.900Z" />,
};

export default function StudioSkillGlyph({ id }: { id: TStudioSkillPick }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[id]}
    </svg>
  );
}
