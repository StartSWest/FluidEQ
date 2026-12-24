/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The files or the folder a listener picked, read into a room.
 *
 * Three kinds of pick: WAVs, a folder of them, or an Equalizer APO config that
 * names its own. What is opened is bounded before it is read, and only files
 * of those two kinds are ever opened, whatever a config asks for.
 */

import fs from 'fs';
import path from 'path';
import type { TRoomRefusal } from '../../common/dsp/roomImport';
import {
  layoutOfRecipe,
  readApoRoomRecipe,
  recipeFiles,
} from './apoRoomRecipe';
import { IRoomFile, IRoomLayout, readRoomLayout } from './roomLayout';
import { IWavChannels, readWavChannels } from './wavChannels';

export interface IOpenedRoom {
  /** A name to start from: the author's, or the file's or folder's. */
  name: string;
  layout: IRoomLayout;
  /** An equaliser stood in the config and was left out of the room. */
  leftOut: boolean;
}

/** Every angle of a room in fives, both sides, is seventy-two. */
const MAX_FILES = 128;
/** Six seconds of sixteen channels at 96 kHz in 32 bits is 37 MB. */
const MAX_WAV_BYTES = 64 * 1024 * 1024;
const MAX_CONFIG_BYTES = 256 * 1024;

const isKind = (file: string, kind: string): boolean =>
  path.extname(file).toLowerCase() === kind;

const bareName = (file: string): string =>
  path
    .basename(file, path.extname(file))
    .replace(/[_\s]+/g, ' ')
    .trim();

const readWavs = async (
  files: readonly string[],
): Promise<Map<string, IWavChannels> | TRoomRefusal> => {
  if (files.length > MAX_FILES) {
    return 'too-many-files';
  }
  const wavs = new Map<string, IWavChannels>();
  // One at a time: a folder of large files is never in memory together.
  for (let at = 0; at < files.length; at += 1) {
    const file = files[at];
    // eslint-disable-next-line no-await-in-loop -- read one, then the next
    const size = await fs.promises.stat(file).then(
      (found) => (found.isFile() ? found.size : undefined),
      () => undefined,
    );
    if (size === undefined || !isKind(file, '.wav')) {
      return 'missing-file';
    }
    if (size > MAX_WAV_BYTES) {
      return 'file-too-large';
    }
    // eslint-disable-next-line no-await-in-loop -- read one, then the next
    wavs.set(file, readWavChannels(await fs.promises.readFile(file)));
  }
  return wavs;
};

/** A config's text, or nothing for what is no small text file. */
const readConfig = (file: string): string | undefined => {
  try {
    return isKind(file, '.txt') && fs.statSync(file).size <= MAX_CONFIG_BYTES
      ? fs.readFileSync(file, 'utf8')
      : undefined;
  } catch {
    // Not there, or not ours to read: to the recipe the same as an empty one,
    // which it answers by finding no room.
    return undefined;
  }
};

const openRecipe = async (
  file: string,
): Promise<IOpenedRoom | TRoomRefusal> => {
  const recipe = readApoRoomRecipe(file, readConfig);
  if (typeof recipe === 'string') {
    return recipe;
  }
  const wavs = await readWavs(recipeFiles(recipe));
  if (typeof wavs === 'string') {
    return wavs;
  }
  const layout = layoutOfRecipe(recipe, wavs);
  return typeof layout === 'string'
    ? layout
    : { name: recipe.name ?? bareName(file), layout, leftOut: recipe.leftOut };
};

export const openRoom = async (
  picked: readonly string[],
): Promise<IOpenedRoom | TRoomRefusal> => {
  const first = picked[0];
  if (first === undefined) {
    return 'no-files';
  }
  if (picked.length === 1 && isKind(first, '.txt')) {
    return openRecipe(first);
  }
  const isFolder =
    picked.length === 1 && (await fs.promises.stat(first)).isDirectory();
  const files = isFolder
    ? (await fs.promises.readdir(first))
        .filter((name) => isKind(name, '.wav'))
        .sort()
        .map((name) => path.join(first, name))
    : picked;
  if (files.length === 0) {
    return 'no-files';
  }
  const wavs = await readWavs(files);
  if (typeof wavs === 'string') {
    return wavs;
  }
  const layout = readRoomLayout(
    [...wavs].map(([file, wav]): IRoomFile => ({
      name: path.basename(file),
      wav,
    })),
  );
  return typeof layout === 'string'
    ? layout
    : { name: bareName(first), layout, leftOut: false };
};
