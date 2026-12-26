/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE PAGES A THEME DRAWS WHOLE, as its pack names them. The pack holds only
 * their hashes: a theme's pages are seven megabytes in the middle, twenty
 * times its pack, and are fetched apart, each when it is wanted
 * (`main/plus/lookPageStore.ts`). The pack is signed, so what it names needs
 * no signature of its own.
 *
 * A FluidEQ from before them drops the list with every other field it does
 * not know and draws the theme as it always did. This one drops a list of a
 * schema it does not know, and any row it cannot read: the page is then
 * FluidEQ's own, never a theme that will not wear.
 */

export const LOOK_PAGES_SCHEMA = 1;
/** The heaviest page drawn so far is 1082 KB (2026-12-24, 1809 of them). */
export const MAX_LOOK_PAGE_BYTES = 1_250_000;
/** A theme has 27 today. */
const MAX_LOOK_PAGES = 64;
const PAGE_NAME = /^[a-z][a-z0-9-]{1,31}$/;
const SHA256 = /^[0-9a-f]{64}$/;

export interface ILookPageFile {
  sha256: string;
  bytes: number;
}

export interface ILookPages {
  /** By the page's name, as the window asks for it (`device/wornDevices.ts`). */
  pages: Readonly<Record<string, ILookPageFile>>;
  /** The one frame the app lays round every page (`lookFrame.ts`). */
  frame?: ILookPageFile;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readFile = (value: unknown): ILookPageFile | undefined =>
  isRecord(value) &&
  typeof value.sha256 === 'string' &&
  SHA256.test(value.sha256) &&
  typeof value.bytes === 'number' &&
  Number.isSafeInteger(value.bytes) &&
  value.bytes > 0 &&
  value.bytes <= MAX_LOOK_PAGE_BYTES
    ? { sha256: value.sha256, bytes: value.bytes }
    : undefined;

export const readLookPages = (value: unknown): ILookPages | undefined => {
  if (
    !isRecord(value) ||
    value.schema !== LOOK_PAGES_SCHEMA ||
    !isRecord(value.pages)
  ) {
    return undefined;
  }
  const rows = Object.entries(value.pages)
    .slice(0, MAX_LOOK_PAGES)
    .flatMap(([name, row]) => {
      const file = PAGE_NAME.test(name) ? readFile(row) : undefined;
      return file ? [[name, file] as const] : [];
    });
  if (rows.length === 0) {
    return undefined;
  }
  const frame = readFile(value.frame);
  return {
    pages: Object.fromEntries(rows),
    ...(frame === undefined ? {} : { frame }),
  };
};

/** A page's file, for a name that may have come from anywhere. */
export const lookPageFile = (
  { pages }: ILookPages,
  page: string,
): ILookPageFile | undefined =>
  Object.prototype.hasOwnProperty.call(pages, page) ? pages[page] : undefined;
