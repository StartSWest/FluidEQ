/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useEffect, useRef } from 'react';
import { getEaseFactor } from '../../common/smoothing';
import { useLiveAudioFrameListener } from '../audio/LiveAudioContext';
import type { IOutputLevel } from '../graph/outputLevel';
import { useOutsideOrnaments } from '../store/wornOrnaments';
import useReducedMotion from '../utils/useReducedMotion';

/**
 * The span the light answers to, dBFS: dark at the foot of it, full at the
 * top. Loudness where the capture measures it, else the peak less the
 * twelve or so a record's peaks stand over it.
 */
const DARK_DB = -42;
const FULL_DB = -14;
const CREST_DB = 12;

/** How long the light takes to come half way, up and down: a lamp, not a meter. */
const RISE_MS = 140;
const FALL_MS = 420;
/**
 * The steps it is sent in. Each step is a message to main and a line of style
 * in another window; the eye does not see finer in a pane of glass.
 */
const STEPS = 25;
/** Somebody who asked for less motion has the lamp lit while music plays, and still. */
const STILL_LIGHT = 0.7;

export const crownLightOf = (levels: readonly IOutputLevel[]): number => {
  const loudest = levels.reduce(
    (most, { levelDb, averageDb }) =>
      Math.max(most, averageDb ?? levelDb - CREST_DB),
    Number.NEGATIVE_INFINITY,
  );
  return Math.min(1, Math.max(0, (loudest - DARK_DB) / (FULL_DB - DARK_DB)));
};

interface ILightBridge {
  /** Absent from a preload older than the player's crown. */
  lightPlayerCrown?: (level: number) => void;
}

const send = (level: number) => {
  const bridge = window.electron?.ipcRenderer as ILightBridge | undefined;
  bridge?.lightPlayerCrown?.(level);
};

/** Follows the music and tells main, which draws the crown, how bright its light is. */
const FollowingLight = () => {
  const isStill = useReducedMotion();
  const target = useRef(0);
  const shown = useRef(0);
  const sent = useRef(0);
  const last = useRef<number | undefined>(undefined);
  const frame = useRef(0);

  const show = useCallback((level: number) => {
    shown.current = level;
    const step = Math.round(level * STEPS) / STEPS;
    if (step !== sent.current) {
      sent.current = step;
      send(step);
    }
  }, []);

  const step = useCallback(
    (now: number) => {
      const elapsed = now - (last.current ?? now);
      last.current = now;
      const away = target.current - shown.current;
      const next =
        shown.current +
        away * getEaseFactor(elapsed, away > 0 ? RISE_MS : FALL_MS);
      const hasArrived = Math.abs(target.current - next) < 0.5 / STEPS;
      show(hasArrived ? target.current : next);
      if (hasArrived) {
        frame.current = 0;
        last.current = undefined;
      } else {
        frame.current = requestAnimationFrame(step);
      }
    },
    [show],
  );

  useLiveAudioFrameListener(({ outputLevels }) => {
    const level = crownLightOf(outputLevels);
    if (isStill) {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      show(level > 0 ? STILL_LIGHT : 0);
      return;
    }
    target.current = level;
    if (frame.current === 0) {
      frame.current = requestAnimationFrame(step);
    }
  });

  // Out with the player: the next one opens dark and lights with the music.
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      send(0);
    },
    [],
  );
  return null;
};

/**
 * The light behind the glass of the worn theme's crown (`lookPackPlayer.ts`),
 * while the compact player stands under one that has a light. Nothing is
 * listened to otherwise.
 */
const PlayerCrownLight = () => {
  const { player } = useOutsideOrnaments();
  return player.crown?.light === undefined ? null : <FollowingLight />;
};

export default PlayerCrownLight;
