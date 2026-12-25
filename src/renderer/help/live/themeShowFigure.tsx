/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef } from 'react';
import { lookPackName } from '../../../common/lookPack';
import SHIPPED_LOOKS from '../../dress/shippedLooks';
import ThemeShowRowView from '../../themeShow/ThemeShowRowView';
import ThemeShowSettings from '../../themeShow/ThemeShowSettings';
import ThemeShowStageView from '../../themeShow/ThemeShowStageView';
import { useTranslation } from '../../utils/I18nContext';
import '../../styles/FluidWallpapersPointers.scss';

const nothing = () => undefined;

/** The whole windows that come with the app as pictures (`shippedLooks.ts`). */
const THEMES = SHIPPED_LOOKS.filter(({ kind }) => kind === 'theme');

/**
 * The theme show at work: a window going from one theme to the next, and the
 * panel that does it, drawn by its own parts on a show made up here. It reads
 * no account, no show of the person's and puts no theme on.
 *
 * The windows cross-fade by the stylesheet, each held for a few seconds
 * (`.theme-show-figure__window`), and stand still on the first for somebody
 * who asked for less motion; the panel names the first throughout.
 */
export default function ThemeShowDrawing() {
  const { t, locale } = useTranslation();
  const line = useRef<HTMLSpanElement>(null);
  const nameAt = (at: number) => lookPackName(THEMES[at].names, locale);
  return (
    <div className="theme-show-figure">
      <div className="theme-show-figure__windows">
        {THEMES.map(({ id, src }) => (
          <img
            key={id}
            className="theme-show-figure__window"
            src={src}
            alt=""
            draggable={false}
          />
        ))}
      </div>
      <div className="theme-show-figure__panel">
        <ThemeShowStageView
          picture={<img src={THEMES[0].src} alt="" draggable={false} />}
          name={nameAt(0)}
          under={t('themeShow.upNext', { name: nameAt(1) })}
          left="0:18"
          isPlaying
          line={line}
          onStep={nothing}
          onPlay={nothing}
        />
        <ThemeShowSettings
          every={30}
          unit="seconds"
          shuffle={false}
          onEvery={nothing}
          onShuffle={nothing}
        />
        <ol className="theme-show-list">
          {THEMES.map(({ id, src }, at) => (
            <ThemeShowRowView
              key={id}
              picture={<img src={src} alt="" draggable={false} />}
              name={nameAt(at)}
              isNow={at === 0}
              waits={false}
              onMove={nothing}
              onRemove={nothing}
              onGo={nothing}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}
