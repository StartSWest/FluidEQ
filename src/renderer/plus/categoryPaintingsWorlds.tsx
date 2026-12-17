/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusCategory } from 'common/plusGallery';
import { dots, squares, type IPainting } from './categoryPaintParts';

/** The marks of the categories from Sci-fi to Other (`categoryPaintings.tsx`). */
const WORLDS: Partial<Record<TPlusCategory, IPainting>> = {
  'sci-fi': {
    sky: ['#03131d', '#0c4b57'],
    scene: (
      <>
        <g fill="none" stroke="#39e6d6">
          <path d="M24 3l9.5 5.5v11L24 25l-9.5-5.5v-11z" strokeWidth="1.6" />
          <path
            d="M24 7.5l5.6 3.2v6.6L24 20.5l-5.6-3.2v-6.6z"
            strokeWidth="1"
            opacity="0.6"
          />
          <path
            d="M0 27h48M14 27l-8 3M34 27l8 3M24 27v3M0 17h9M39 17h9"
            strokeWidth="1"
            opacity="0.55"
          />
        </g>
        <path d="M24 10l3.4 8-3.4-1.7L20.6 18z" fill="#eafffb" />
      </>
    ),
  },
  fantasy: {
    sky: ['#4a2aa0', '#f0a2d0'],
    scene: (
      <>
        <circle cx="30" cy="13" r="9" fill="#ffeccb" />
        <path
          d="M14 25V13h1.5v-2L18 4l2.5 7v2H22v3h4v-5l2.5-6.5L31 11v5h4v-3h1.5v-1.5L38.5 7l2 4.5V25z"
          fill="#2a1152"
        />
        <path d="M0 25c10-5 18-4 26-2s14 2 22-1v8H0z" fill="#1d0b3d" />
        <path
          d="M7 4l.9 2.6 2.6.9-2.6.9L7 11l-.9-2.6-2.6-.9 2.6-.9z"
          fill="#fff3c9"
        />
      </>
    ),
  },
  characters: {
    sky: ['#ffb36b', '#e0567a'],
    scene: (
      <>
        <path d="M11 30c0-7 5-10 13-10s13 3 13 10z" fill="#2f2a6b" />
        <path d="M20 21l4 5 4-5z" fill="#ffd9b8" />
        <circle cx="24" cy="13.5" r="6.6" fill="#ffd9b8" />
        <path
          d="M16.5 13.5C15 6 20 3 25 3.5c6 .4 8 4.5 6.6 10-1-3-2.6-4.2-4.6-4.7-3.5 1.7-7 1.5-8.5 1.2-1 1-1.5 2-2 3.5z"
          fill="#4a2440"
        />
        <circle cx="21.7" cy="13.8" r="0.9" fill="#2b1530" />
        <circle cx="26.5" cy="13.8" r="0.9" fill="#2b1530" />
      </>
    ),
  },
  anime: {
    sky: ['#ff9ccb', '#9d86ff'],
    scene: (
      <>
        <path
          d="M7 17c4-8 10-11 17-11s13 3 17 11c-5 6-11 8-17 8S12 23 7 17z"
          fill="#fff"
        />
        <ellipse cx="24" cy="15.5" rx="7.2" ry="9" fill="#4733b8" />
        <ellipse cx="24" cy="19" rx="4.8" ry="5" fill="#7ad7ff" />
        <ellipse cx="24" cy="15" rx="3" ry="4" fill="#1a1250" />
        <circle cx="27" cy="10.8" r="2.5" fill="#fff" />
        <circle cx="21" cy="19.5" r="1.2" fill="#fff" />
        <path
          d="M5 17C9 8 16 4.5 24 4.5S39 8 43 17l3-2"
          fill="none"
          stroke="#2a1750"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  animals: {
    sky: ['#2c8a7a', '#114a4e'],
    scene: (
      <>
        <path
          d="M11 3l8 5.5h10L37 3l1 12c0 6-9 13-14 13S10 21 10 15z"
          fill="#ee8238"
        />
        <path
          d="M10.2 15.5C15 15 19 18 24 27.9 29 18 33 15 37.8 15.5 37 21.5 28.5 28 24 28S11 21.5 10.2 15.5z"
          fill="#fff3e6"
        />
        <path
          d="M13 6.5l4 3.2-3.5 2.5zM35 6.5l-4 3.2 3.5 2.5z"
          fill="#8f3f16"
        />
        <circle cx="18.5" cy="15" r="1.4" fill="#2b1609" />
        <circle cx="29.5" cy="15" r="1.4" fill="#2b1609" />
        <path d="M22 25.5h4L24 28z" fill="#2b1609" />
      </>
    ),
  },
  party: {
    sky: ['#3a0f66', '#b01a72'],
    scene: (
      <>
        <path d="M24 0v6" fill="none" stroke="#d9c7ff" strokeWidth="1.2" />
        <path
          d="M17 20L6 30h13zM31 20l11 10H29zM24 22l-4 8h8z"
          fill="#ffd1f0"
          opacity="0.22"
        />
        <circle cx="24" cy="14" r="8" fill="#c7b7f2" />
        <path
          d="M16 14h16M17.5 9.5h13M17.5 18.5h13M24 6v16M20.5 6.8c-2.5 4.5-2.5 10 0 14.4M27.5 6.8c2.5 4.5 2.5 10 0 14.4"
          fill="none"
          stroke="#6a4bb0"
          strokeWidth="0.9"
        />
        <circle cx="21" cy="10.5" r="1.6" fill="#fff" />
        <g fill="#ffc85e">
          {dots([
            [8, 8, 1.3],
            [39, 19, 1.2],
            [12, 20, 0.9],
          ])}
        </g>
        <g fill="#2dd4bf">
          {dots([
            [41, 8, 1.3],
            [6, 17, 1],
          ])}
        </g>
        <g fill="#ff7a6a">
          {dots([
            [35, 5, 1],
            [14, 4, 1],
          ])}
        </g>
      </>
    ),
  },
  travel: {
    sky: ['#4fb7e6', '#fbe3b0'],
    scene: (
      <>
        <path
          d="M4 11h9a3 3 0 0 0-5.7-1.3A2.6 2.6 0 0 0 4 11zM36 8h8a2.6 2.6 0 0 0-5-1.2A2.2 2.2 0 0 0 36 8z"
          fill="#fff"
        />
        <path d="M0 27l10-7 8 5 12-8 18 9v4H0z" fill="#d98f5a" />
        <path d="M0 29c14-3 32-3 48 0v1H0z" fill="#a85f3f" />
        <path
          d="M24 3c5.5 0 9 3.8 9 8.3 0 4-3.6 6.7-6.5 9.7h-5c-2.9-3-6.5-5.7-6.5-9.7C15 6.8 18.5 3 24 3z"
          fill="#e5484d"
        />
        <path
          d="M24 3c2.6 0 4 3.8 4 8.3 0 4-1.4 6.7-2.6 9.7h-2.8c-1.2-3-2.6-5.7-2.6-9.7C20 6.8 21.4 3 24 3z"
          fill="#fff1d6"
        />
        <rect x="22" y="22.5" width="4" height="3.2" rx="0.8" fill="#6b3d1f" />
      </>
    ),
  },
  'fire-light': {
    sky: ['#1a0708', '#5e1a0d'],
    scene: (
      <>
        <circle cx="24" cy="19" r="14" fill="#ff6a2b" opacity="0.25" />
        <path
          d="M24 2c1 6 9 9 9 17a9 9 0 0 1-18 0c0-4 2-6 4-9 .5 2 1.2 3 2.5 3.5C21 9 22 5 24 2z"
          fill="#ff6a2b"
        />
        <path
          d="M24.5 12c.5 3.5 5 5.5 5 10a5.5 5.5 0 0 1-11 0c0-2.6 1.5-4 2.6-5.6.5 1 1 1.5 1.7 1.7-.1-2.4.5-4.4 1.7-6.1z"
          fill="#ffb347"
        />
        <path
          d="M24.2 19c.3 1.8 2.6 2.8 2.6 5a2.8 2.8 0 0 1-5.6 0c0-2 2-2.8 3-5z"
          fill="#fff0b3"
        />
        <g fill="#ffb347">
          {dots([
            [10, 9, 0.9],
            [38, 7, 1],
            [13, 19, 0.7],
            [36, 16, 0.8],
          ])}
        </g>
      </>
    ),
  },
  'retro-games': {
    sky: ['#0a0a22', '#1a1650'],
    scene: (
      <>
        <path
          d="M18 5h2v2h-2zM28 5h2v2h-2zM20 7h2v2h4V7h2v2h2v2h2v2h2v6h-2v-4h-2v4h-4v2h3v2h-5v-4h-4v4h-5v-2h3v-2h-2v-4h-2v4h-2v-6h2v-2h2V9h2z"
          fill="#5df28a"
        />
        <path d="M20 11h2v2h-2zM26 11h2v2h-2z" fill="#14123f" />
        <g fill="#f6739f">
          {squares(
            [
              [5, 25],
              [9, 25],
              [37, 25],
              [41, 25],
            ],
            2,
          )}
        </g>
        <g fill="#ffc85e">
          {squares(
            [
              [6, 6],
              [40, 9],
              [9, 15],
              [39, 18],
            ],
            1.5,
          )}
        </g>
      </>
    ),
  },
  minimal: {
    sky: ['#efeae2', '#d8cfc3'],
    scene: (
      <>
        <circle cx="30" cy="12" r="6" fill="#d9694a" />
        <path d="M0 22h48v8H0z" fill="#b9ada0" />
      </>
    ),
  },
  abstract: {
    sky: ['#3a1f8a', '#0e7c86'],
    scene: (
      <>
        <path
          d="M-2 6C10-2 20 14 32 8s12-10 18-6v12c-8 8-16-2-26 4S6 24-2 18z"
          fill="#f6739f"
          opacity="0.9"
        />
        <path
          d="M-2 18c8-6 16 4 26 0s16-10 26-4v10c-10 2-16-4-26 0s-18 8-26 2z"
          fill="#ffc85e"
          opacity="0.85"
        />
        <path
          d="M-2 26c10-4 16 2 26-2s16-4 26 0v8H-2z"
          fill="#2dd4bf"
          opacity="0.85"
        />
      </>
    ),
  },
  'worlds-3d': {
    sky: ['#101c3d', '#3f6ca8'],
    scene: (
      <>
        <path d="M24 5l13 6.5L24 18l-13-6.5z" fill="#6fd08c" />
        <path d="M11 11.5L24 18v10l-8-5-5-6z" fill="#8a5f46" />
        <path d="M37 11.5L24 18v10l8-5 5-6z" fill="#5f3d33" />
        <path d="M21 10.5l4-6 4 6-4 2z" fill="#cfe0ee" />
        <path d="M25 4.5l4 6-4 2z" fill="#8ea9c4" />
        <g fill="#fff" opacity="0.8">
          {dots([
            [6, 7, 0.8],
            [42, 6, 0.9],
            [8, 22, 0.7],
            [41, 23, 0.8],
          ])}
        </g>
      </>
    ),
  },
  other: {
    sky: ['#3b3450', '#231d31'],
    scene: (
      <>
        <circle cx="13" cy="15" r="4.5" fill="#7eeadb" />
        <rect x="20.5" y="11" width="8" height="8" rx="1.5" fill="#c4b5fd" />
        <path d="M36 10l5 9H31z" fill="#ffc85e" />
      </>
    ),
  },
};

export default WORLDS;
