/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { ILookPack } from '../../common/lookPack';
import type { TPlayerPieces } from '../../common/lookPackPlayer';
import { createFlagSetting } from '../utils/graphStorage';

/**
 * WHAT A WORN THEME STANDS ROUND THE COMPACT PLAYER (`lookPackPlayer.ts`):
 * worn with the theme, and off by one switch in the player's own menu for
 * whoever wants the theme and a bare window (`PlayerMarkMenu`).
 */

const setting = createFlagSetting('fluideq.player.pieces', true);

export const setPlayerPieces = setting.set;
export const watchPlayerPieces = setting.subscribe;
export const usePlayerPiecesWorn = (): boolean =>
  useSyncExternalStore(setting.subscribe, setting.get);

/**
 * The pieces a theme brings to this computer: only Windows' own windows have
 * been seen to carry what stands outside them (`main/ipc/window.ts`).
 */
export const playerPiecesOf = (
  pack: ILookPack | undefined,
): TPlayerPieces | undefined =>
  window.electron?.platform === 'win32' ? pack?.theme?.player : undefined;

/** The theme whose pieces stand now, unless the listener took them off. */
export const piecesFor = (
  pack: ILookPack | undefined,
): ILookPack | undefined =>
  setting.get() && playerPiecesOf(pack) ? pack : undefined;
