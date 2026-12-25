/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef } from 'react';
import { NO_THEME, type IShowItem } from '../../common/themeShow';
import MenuIcon from '../icons/MenuIcon';
import GetPlusButton from '../plus/GetPlusButton';
import { openPlusPlace } from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { ownedLookPack, useLookStore } from '../store/lookStoreState';
import { useWornLooks } from '../store/wornLooks';
import { useTranslation } from '../utils/I18nContext';
import {
  nextOnShow,
  pauseShow,
  playShow,
  playableInShow,
  putWindowBack,
  setShowEvery,
  setShowShuffle,
  stepShow,
  themeOnShow,
} from './showPlayer';
import { addToShow, useThemeShow } from './showStore';
import ThemeShowArt from './ThemeShowArt';
import ThemeShowList from './ThemeShowList';
import ThemeShowSettings from './ThemeShowSettings';
import ThemeShowStageView from './ThemeShowStageView';
import { useShowLeft, useShowLine } from './useShowClock';
import { showLeftText, showTimeText, useShowName } from './themeShowWords';
import { useWindowBefore } from './windowBefore';

const openThemes = () => {
  openPlusPlace('theme');
  requestPlusTab();
};

/** A theme that is worn, or none, as an item to put in the show. */
const itemOf = (id: string): IShowItem => ({
  id,
  names: ownedLookPack(id)?.names ?? {},
});

/** The theme on now, large, with what comes next and the three keys. */
function Stage() {
  const { t, locale } = useTranslation();
  const show = useThemeShow();
  const nameOf = useShowName();
  const line = useRef<HTMLSpanElement>(null);
  useShowLine(line);
  const left = useShowLeft(show.playing);
  const current = themeOnShow();
  const next = nextOnShow();
  const under = (() => {
    if (show.byHand !== undefined) {
      return t('themeShow.byHand');
    }
    if (!show.playing) {
      return showTimeText(locale, show);
    }
    return next === undefined
      ? ''
      : t('themeShow.upNext', { name: nameOf({ id: next }) });
  })();
  return (
    <ThemeShowStageView
      picture={<ThemeShowArt id={current} />}
      name={nameOf({ id: current })}
      under={under}
      left={show.playing ? showLeftText(locale, left) : undefined}
      isPlaying={show.playing}
      line={line}
      onStep={stepShow}
      onPlay={show.playing ? pauseShow : playShow}
    />
  );
}

/** Nothing to change between yet: what is in, and what is missing. */
function NotYet({ only }: { only: string | undefined }) {
  const { t } = useTranslation();
  const nameOf = useShowName();
  return (
    <div className="theme-show-empty">
      <span className="theme-show-empty__pair" aria-hidden="true">
        <span>{only !== undefined && <ThemeShowArt id={only} />}</span>
        <span />
      </span>
      <b>{t(only === undefined ? 'themeShow.empty' : 'themeShow.oneMore')}</b>
      <p>
        {only === undefined
          ? t('themeShow.empty.body')
          : t('themeShow.oneMore.body', { name: nameOf({ id: only }) })}
      </p>
      <button type="button" className="button small" onClick={openThemes}>
        {t('themeShow.choose')}
      </button>
    </div>
  );
}

/** The show's whole panel, from the header's key and from the menus' row alike. */
export default function ThemeShowPanel() {
  const { t } = useTranslation();
  const show = useThemeShow();
  const nameOf = useShowName();
  useWornLooks();
  useLookStore();
  const left = useWindowBefore();
  const { items, byHand, shuffle } = show;
  const playable = playableInShow(items);
  const waiting = items.length - playable.length;
  const isReady = playable.length > 1;
  const current = themeOnShow();
  const has = (id: string) => items.some((item) => item.id === id);
  // What the window wears, and the window without a theme: neither may have
  // a card to be added from (signed out, no shelf lists anything).
  const offered = [current, NO_THEME].filter(
    (id, at, all) => !has(id) && id !== byHand && all.indexOf(id) === at,
  );
  return (
    <div className="theme-show-panel">
      {isReady ? <Stage /> : <NotYet only={playable[0]} />}
      {byHand !== undefined && (
        <div className="theme-show-note" role="status">
          <p>{t('themeShow.byHand.note', { name: nameOf({ id: byHand }) })}</p>
          <button
            type="button"
            className="button small subtle"
            onClick={() => {
              addToShow(itemOf(byHand));
              playShow();
            }}
          >
            {t('themeShow.byHand.add')}
          </button>
        </div>
      )}
      {isReady && (
        <ThemeShowSettings
          every={show.every}
          unit={show.unit}
          shuffle={shuffle}
          onEvery={setShowEvery}
          onShuffle={setShowShuffle}
        />
      )}
      {items.length > 0 && <ThemeShowList current={current} />}
      {waiting > 0 && (
        <div className="theme-show-note is-plus">
          <p>{t('themeShow.waiting', { count: waiting })}</p>
          <GetPlusButton
            label={t('subscription.get')}
            className="button small"
          />
        </div>
      )}
      {(isReady || offered.length > 0) && (
        <div className="theme-show-foot">
          {offered.map((id) => (
            <button
              key={id}
              type="button"
              className="button small subtle"
              onClick={() => addToShow(itemOf(id))}
            >
              <MenuIcon name="plus" />
              <span>{nameOf({ id })}</span>
            </button>
          ))}
          {isReady && (
            <button
              type="button"
              className="button small subtle"
              onClick={openThemes}
            >
              {t('themeShow.add')}
            </button>
          )}
        </div>
      )}
      {/* Last, under everything: it comes with the first theme pressed in the
          list, and above the list it pushed the rows down from under the
          pointer that had just pressed one. */}
      {left !== undefined && !show.playing && (
        <div className="theme-show-note is-last">
          <p>{t('themeShow.back.note')}</p>
          <button
            type="button"
            className="button small subtle"
            onClick={putWindowBack}
          >
            {t('themeShow.back')}
          </button>
        </div>
      )}
    </div>
  );
}
