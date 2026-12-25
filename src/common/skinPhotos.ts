/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A DSP skin's pictures: a photo of every filter it dresses, one by one
 * (Ivan, 2026-12-25: "deberia en la app mostrar foto por foto de cada
 * filter"). A skin draws 23 pages and a picture of the Equaliser alone sold
 * none of the others.
 *
 * The server keeps six pictures a look at most, so a skin's six are sheets of
 * two by two photos, in the order below, the last place of the last one
 * empty. Six pictures that name no side of the window are the sheets; any
 * other skin's pictures are shown as they are. Fluid Admin reads this same
 * file: no imports, on purpose.
 */

/** The filters in the order of the sheets: the most striking pages first. */
export const SKIN_PAGES = [
  'eq',
  'knob-eq',
  'room',
  'dynamics',
  'normalizer',
  'headset',
  'curve',
  'denoise',
  'de-esser',
  'dialogue',
  'exciter',
  'bass-forge',
  'bass-punch',
  'dimension',
  'maximizer',
  'master',
  'crossfade',
  'footsteps',
  'mic-low-cut',
  'mic-cleaner',
  'mic-gate',
  'mic-level',
  'mic-reverb',
] as const;

export type TSkinPage = (typeof SKIN_PAGES)[number];

/** Where a photo stands on its sheet, and the filter it shows. */
export interface ISkinPhoto {
  page: TSkinPage;
  across: 0 | 1;
  down: 0 | 1;
}

interface ISheet {
  width: number;
  height: number;
  side?: 'dark' | 'light';
}

const SHEETS = 6;
const PLACES = [
  { across: 0, down: 0 },
  { across: 1, down: 0 },
  { across: 0, down: 1 },
  { across: 1, down: 1 },
] as const;

/**
 * A skin's sheets as its photos, each its sheet's reference at the photo's
 * own size with its place on the sheet; pictures that are not sheets come
 * back as they are.
 */
export const skinPhotos = <T extends ISheet>(
  pictures: readonly T[],
): (T & { photo?: ISkinPhoto })[] => {
  const areSheets =
    pictures.length === SHEETS &&
    pictures.every((picture) => picture.side === undefined);
  return areSheets
    ? pictures.flatMap((sheet, at) =>
        SKIN_PAGES.slice(at * PLACES.length, (at + 1) * PLACES.length).map(
          (page, place) => ({
            ...sheet,
            width: sheet.width / 2,
            height: sheet.height / 2,
            photo: { page, ...PLACES[place] },
          }),
        ),
      )
    : [...pictures];
};

/** The part of its sheet a photo is, as CSS `object-view-box` takes it. */
export const skinPhotoBox = ({ across, down }: ISkinPhoto): string =>
  `inset(${down * 50}% ${(1 - across) * 50}% ${(1 - down) * 50}% ${across * 50}%)`;
