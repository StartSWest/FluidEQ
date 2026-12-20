/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusCategory } from 'common/plusGallery';
import { dots, squares, type IPainting } from './categoryPaintParts';

/** The marks of the categories from Spectrums to Space (`categoryPaintings.tsx`). */
const PLACES: Partial<Record<TPlusCategory, IPainting>> = {
  spectrums: {
    sky: ['#170d33', '#3c1768'],
    scene: (
      <g strokeWidth="2.8" strokeLinecap="round">
        <path stroke="#2dd4bf" d="M7 21v4M12 15v10" />
        <path stroke="#59bfe8" d="M17 18v7M22 9v16" />
        <path stroke="#a78bfa" d="M27 13v12M32 6v19" />
        <path stroke="#f6739f" d="M37 14v11M42 20v5" />
      </g>
    ),
  },
  music: {
    sky: ['#7c2a41', '#33101f'],
    scene: (
      <>
        <circle cx="21" cy="16" r="11.5" fill="#150a12" />
        <g fill="none" stroke="#5c3a4b" strokeWidth="0.8">
          <circle cx="21" cy="16" r="9" />
          <circle cx="21" cy="16" r="6.8" />
        </g>
        <circle cx="21" cy="16" r="4.4" fill="#ffc85e" />
        <circle cx="21" cy="16" r="1.1" fill="#33101f" />
        <path
          d="M40 5v12l-9 6"
          fill="none"
          stroke="#f3dfe4"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="40" cy="5.5" r="2.6" fill="#f3dfe4" />
      </>
    ),
  },
  nature: {
    sky: ['#7cc7ef', '#f6e7b9'],
    scene: (
      <>
        <circle cx="36" cy="9" r="4" fill="#fff6d6" />
        <path d="M0 20L12 8l8 8 6-5 22 14v5H0z" fill="#5c8fa8" />
        <path d="M0 23c10-5 20-4 28-1 8 2 14 1 20-2v10H0z" fill="#4b9a5c" />
        <path
          d="M8 13l5 9H3zM8 17l6 9H2zM19 17l4 7h-8zM19 20l5 7H14z"
          fill="#1f5c44"
        />
        <path d="M0 27c14-3 32-2 48-1v4H0z" fill="#2c6f48" />
      </>
    ),
  },
  seasons: {
    sky: ['#4a7fb8', '#b3cfe6'],
    scene: (
      <>
        <circle cx="32" cy="9" r="5" fill="#ffd66b" />
        <path
          d="M12 18a5 5 0 0 1 .6-10 7 7 0 0 1 13.2 1.6A4.3 4.3 0 0 1 26 18z"
          fill="#fff"
        />
        <g fill="#fff">
          {dots([
            [13, 22, 1.2],
            [18, 26, 1.2],
            [23, 22, 1.2],
          ])}
        </g>
        <path d="M34 28c-1-7 3-11 10-11 0 7-3 11-10 11z" fill="#e8743b" />
        <path d="M33 29.5c2-4 5-7 8-9.5" fill="none" stroke="#a8431c" />
      </>
    ),
  },
  water: {
    sky: ['#36b5dd', '#0b5c9c'],
    scene: (
      <>
        <path
          d="M0 12c6-4 10-4 16 0s10 4 16 0 10-4 16 0v18H0z"
          fill="#1b86c4"
        />
        <path d="M0 18c5-4 9-4 14 0s11 4 16 0 12-4 18 0v12H0z" fill="#0f65a6" />
        <path d="M0 25c7-4 11-3 17 0s10 3 15 0 10-3 16 0v5H0z" fill="#083f75" />
        <path
          d="M4 11.4c4-2 7-2 10 0M34 11.4c4-2 7-2 10 0"
          fill="none"
          stroke="#d6f6ff"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  cities: {
    sky: ['#2a1a5e', '#f0738a'],
    scene: (
      <>
        <circle cx="24" cy="18" r="7" fill="#ffc98a" />
        <path
          d="M0 18h6v-4h6v6h5V8h3V5h2v3h3v9h5v-6h7v5h5v-3h6v17H0z"
          fill="#1a1038"
        />
        <g fill="#ffd98a">
          {squares(
            [
              [2, 21],
              [8, 17],
              [8, 23],
              [18.5, 11],
              [18.5, 16],
              [22, 13],
              [22, 21],
              [32, 14],
              [34.5, 18],
              [32, 23],
              [44, 17],
              [40, 22],
            ],
            1.5,
          )}
        </g>
      </>
    ),
  },
  cozy: {
    sky: ['#6b3d26', '#3f2117'],
    scene: (
      <>
        <rect x="5" y="4" width="18" height="14" rx="1.5" fill="#17284f" />
        <circle cx="18" cy="8.5" r="2" fill="#f4ecd0" />
        <path
          d="M14 4v14M5 11h18"
          fill="none"
          stroke="#8f5a3a"
          strokeWidth="1.4"
        />
        <circle cx="37" cy="10" r="11" fill="#ffb454" opacity="0.28" />
        <path d="M33.5 6.5h7l2.5 6H31z" fill="#ffd98a" />
        <path d="M37 12.5V25" fill="none" stroke="#2a140d" strokeWidth="1.4" />
        <path d="M7 30v-5a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v5z" fill="#b5543c" />
        <path d="M0 28h48v2H0z" fill="#2a140d" />
      </>
    ),
  },
  'still-life': {
    sky: ['#4f4a3f', '#2b2620'],
    scene: (
      <>
        <path d="M0 23h48v7H0z" fill="#8a5c38" />
        <path
          d="M15 5h6v3c0 3 4 4 4 10 0 5-3 7-7 7s-7-2-7-7c0-6 4-7 4-10z"
          fill="#5fa39b"
        />
        <path d="M14 12c2-1 6-1 8 0" fill="none" stroke="#a9d6cd" />
        <circle cx="29.5" cy="21" r="5" fill="#d9483b" />
        <path d="M29.5 16c.3-2 1.2-3 3-3.4" fill="none" stroke="#3d2a16" />
        <ellipse cx="38.5" cy="22.4" rx="4.6" ry="3.6" fill="#f2c14b" />
      </>
    ),
  },
  space: {
    sky: ['#050617', '#25124f'],
    scene: (
      <>
        <g fill="#fff">
          {dots([
            [5, 6, 0.8],
            [12, 22, 0.7],
            [16, 4, 0.6],
            [41, 5, 0.9],
            [44, 19, 0.6],
            [7, 15, 0.5],
            [38, 26, 0.7],
          ])}
        </g>
        <path
          d="M10.5 20.5c-1.5-2.8 4.5-8 12-11.2s14.5-3.6 15.7-.9-4 7.5-11.7 10.9-14.7 4-16 1.2z"
          fill="none"
          stroke="#f2b8a0"
          strokeWidth="1.5"
        />
        <circle cx="24.5" cy="15" r="7.2" fill="#e2785a" />
        <path
          d="M18.2 18.6a7.2 7.2 0 0 0 13.3-1.7c-4.2 2.6-8.8 3.3-13.3 1.7z"
          fill="#a6473f"
        />
        <path
          d="M15.5 21.7c2.9.2 7-.8 11.3-2.6 4-1.7 7.5-3.9 9.7-6"
          fill="none"
          stroke="#f9d3bd"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </>
    ),
  },
};

export default PLACES;
