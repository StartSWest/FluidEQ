/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { lookPackName } from '../../../common/lookPack';
import {
  besideInShow,
  everyWithin,
  movedInShow,
  NEW_SHOW_PLAY,
  roundOver,
  showWaitMs,
} from '../../../common/themeShow';
import { showCurrent, useRowDrag } from '../../themeShow/showRows';
import ThemeShowRowView from '../../themeShow/ThemeShowRowView';
import ThemeShowSettings from '../../themeShow/ThemeShowSettings';
import ThemeShowStageView from '../../themeShow/ThemeShowStageView';
import { useTranslation } from '../../utils/I18nContext';
import '../../styles/FluidWallpapersPointers.scss';
import '../../styles/ThemeWindowsFigure.scss';
import SHOW_DEMO_THEMES from './showDemoThemes';

interface ITurn {
  /** The theme that is on, and the one it came in over. */
  id: string;
  from?: string;
  way: 1 | -1;
  /** How many changes there have been: each one is a sweep of its own. */
  count: number;
}

const FIRST: ITurn = { id: SHOW_DEMO_THEMES[0].id, way: 1, count: 0 };

/** Decoded with the change that shows it, and never a frame after it. */
const picture = (src: string) => (
  <img src={src} alt="" draggable={false} decoding="sync" />
);

/**
 * The theme show to try: a window going through its themes, one sweeping in
 * over another as they do in the app, and the show's own panel beside it,
 * every part of it at work. The show is made up here: it reads no account and
 * no show of the person's, and puts no theme on.
 *
 * The line under the picture is the wait. Its animation ending is what
 * changes the theme, so the two can never disagree. The first wait begins
 * past its middle, so that a change is seen soon after the page opens.
 */
export default function ThemeShowDrawing() {
  const { t, locale } = useTranslation();
  const line = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [items, setItems] = useState(SHOW_DEMO_THEMES);
  const [turn, setTurn] = useState(FIRST);
  const [play, setPlay] = useState({
    ...NEW_SHOW_PLAY,
    playing: true,
    every: everyWithin(0, 'seconds'),
  });
  const { over, dragOf } = useRowDrag((id, target) =>
    setItems((now) => movedInShow(now, id, target)),
  );
  const ids = items.map(({ id }) => id);
  const themeOf = (id: string) =>
    SHOW_DEMO_THEMES.find((theme) => theme.id === id) ?? SHOW_DEMO_THEMES[0];
  const nameOf = (id: string) => lookPackName(themeOf(id).names, locale);
  const now = themeOf(turn.id);
  const leaving = turn.from === undefined ? undefined : themeOf(turn.from);
  const next = play.shuffle ? play.round[0] : besideInShow(ids, turn.id, 1);

  const go = (id: string | undefined, way: 1 | -1) => {
    if (id !== undefined && id !== turn.id) {
      setTurn({ id, from: turn.id, way, count: turn.count + 1 });
      setPlay({ ...play, round: roundOver(play.round, ids, id, Math.random) });
    }
  };
  const step = (way: 1 | -1) =>
    go(way === 1 ? next : besideInShow(ids, turn.id, -1), way);

  // The row that is on is kept in sight as the show goes round.
  useLayoutEffect(() => {
    if (list.current) {
      showCurrent(list.current);
    }
  }, [turn.id]);

  return (
    <div
      className={`theme-show-figure${play.playing ? ' is-playing' : ''}`}
      data-turn={turn.count === 0 ? 'first' : ['even', 'odd'][turn.count % 2]}
      style={{ '--show-wait': `${showWaitMs(play)}ms` } as CSSProperties}
      onAnimationEnd={(event) => {
        if (event.target === line.current) {
          step(1);
        }
      }}
    >
      <div className="theme-show-figure__windows">
        {picture((leaving ?? now).src)}
        {leaving && (
          <div
            key={turn.count}
            className="theme-show-figure__edge"
            style={
              {
                '--slide-from': turn.way,
                '--edge-light': now.accent,
              } as CSSProperties
            }
          >
            <div className="theme-show-figure__comes">{picture(now.src)}</div>
          </div>
        )}
      </div>
      <div className="theme-show-figure__panel">
        <ThemeShowStageView
          picture={picture(now.src)}
          name={nameOf(turn.id)}
          under={
            next === undefined
              ? ''
              : t('themeShow.upNext', { name: nameOf(next) })
          }
          left={undefined}
          isPlaying={play.playing}
          line={line}
          onStep={step}
          onPlay={() => setPlay({ ...play, playing: !play.playing })}
        />
        <ThemeShowSettings
          every={play.every}
          unit={play.unit}
          shuffle={play.shuffle}
          onEvery={(every, unit) =>
            setPlay({ ...play, every: everyWithin(every, unit), unit })
          }
          onShuffle={(shuffle) =>
            setPlay({
              ...play,
              shuffle,
              round: roundOver([], ids, turn.id, Math.random),
            })
          }
        />
        <ol className="theme-show-list" ref={list}>
          {items.map(({ id, src }, at) => (
            <ThemeShowRowView
              key={id}
              picture={picture(src)}
              name={nameOf(id)}
              isNow={id === turn.id}
              waits={false}
              isOver={over === id}
              onMove={(by) => setItems(movedInShow(items, id, at + by))}
              // Two are left at the least, or there is nothing to change to.
              onRemove={() => {
                if (items.length > 2) {
                  if (id === turn.id) {
                    step(1);
                  }
                  setItems(items.filter((item) => item.id !== id));
                }
              }}
              onGo={() => go(id, at < ids.indexOf(turn.id) ? -1 : 1)}
              drag={dragOf(id, at)}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}
