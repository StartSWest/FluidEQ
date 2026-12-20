/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import Glyph from '../community/Glyph';
import MenuIcon from '../icons/MenuIcon';
import { useStudioChatWork } from '../studio/chat/studioChatStore';
import { useTranslation } from '../utils/I18nContext';
import SoundTuneMark, {
  TUNE_WORK_WORDS,
  type TTuneWork,
} from './SoundTuneMark';
import {
  closeSoundTuning,
  showSoundTuning,
  useSoundChat,
  type ISoundTuningTab,
} from './soundChatStore';
import soundTuningName from './soundTuningName';
import '../styles/SoundTuningTabs.scss';

/** Where a tuning stands with the output, which one has at a time. */
type TOutputPlace = 'holds' | 'queued' | undefined;

const OUTPUT_WORDS = {
  holds: 'soundChat.tabs.onOutput',
  queued: 'soundChat.tabs.queued',
} as const;

function SoundTuningTab({
  tab,
  isShown,
  place,
}: {
  tab: ISoundTuningTab;
  isShown: boolean;
  place: TOutputPlace;
}) {
  const { t } = useTranslation();
  // The tab shown is in sight: one opened from the Library is often past
  // the row's end.
  const self = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (isShown) {
      self.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [isShown]);
  const { tabs } = useSoundChat();
  const chat = useStudioChatWork(tab.key);
  // A reply that ended while another tab was shown is something to read;
  // the one shown is being read.
  let work: TTuneWork | undefined;
  if (chat === 'replied') {
    work = isShown ? undefined : 'ready';
  } else {
    work = chat;
  }
  const name = soundTuningName(tab.key, tabs, t);
  const said = [
    name,
    ...(place ? [t(OUTPUT_WORDS[place])] : []),
    ...(work ? [t(TUNE_WORK_WORDS[work])] : []),
  ].join(' · ');
  // Closed only at rest: a tab is the way back to a tuning at work.
  const canClose = tab.pin !== undefined && !work && !place;
  return (
    <span
      ref={self}
      className={`sound-tab${isShown ? ' is-shown' : ''}${
        place ? ` is-${place}` : ''
      }`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={isShown}
        className="sound-tab__key"
        title={said}
        aria-label={said}
        onClick={() => showSoundTuning(tab.key)}
      >
        {place ? (
          <span className="sound-tab__output" aria-hidden="true">
            <MenuIcon name="volume" />
          </span>
        ) : (
          <SoundTuneMark work={work} />
        )}
        <span className="sound-tab__name">{name}</span>
      </button>
      {canClose && (
        <button
          type="button"
          className="sound-tab__close"
          title={t('soundChat.tabs.close', { name })}
          aria-label={t('soundChat.tabs.close', { name })}
          onClick={() => closeSoundTuning(tab.key)}
        >
          <Glyph name="close" />
        </button>
      )}
    </span>
  );
}

/**
 * One tab per tuning (Ivan, 2026-12-16: "it needs to show and work parallel
 * for different albums"): the general one and each record's, each saying
 * whether it is at work, waits on the member, has something to read, has
 * the output or waits for it. The one shown is the conversation below; the
 * others go on working. A row that scrolls on its own, so a ninth record
 * never widens the pane.
 */
export default function SoundTuningTabs() {
  const { t } = useTranslation();
  const { tabs, front, output } = useSoundChat();
  const placeOf = (key: string): TOutputPlace => {
    if (output.holder?.key === key) {
      return 'holds';
    }
    return output.waiting.some((one) => one.key === key) ? 'queued' : undefined;
  };
  return (
    <div
      className="sound-tabs"
      role="tablist"
      aria-label={t('soundChat.tabs.label')}
    >
      {tabs.map((tab) => (
        <SoundTuningTab
          key={tab.key}
          tab={tab}
          isShown={tab.key === front}
          place={placeOf(tab.key)}
        />
      ))}
    </div>
  );
}
