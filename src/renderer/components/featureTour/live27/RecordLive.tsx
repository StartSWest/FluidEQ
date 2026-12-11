/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import MenuIcon from '../../../icons/MenuIcon';
import VoicingIcon from '../../../icons/VoicingIcon';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';
import '../../../styles/SoundCard.scss';

const MINUS = String.fromCharCode(0x2212);
const SONG = 'Midnight Avenue';
const ARTIST = 'The Velvet Hours';
/** The album's folder as Explorer lists it, the song's own preset in it. */
const FILES: readonly { name: string; own?: boolean }[] = [
  { name: '01 Velvet Sky.flac' },
  { name: `02 ${SONG}.flac` },
  { name: `02 ${SONG}.flac.fluideq.json`, own: true },
  { name: '03 Last Train Home.flac' },
  { name: '04 Paper Moon.flac' },
];

const STEP_SECONDS = 2.6;
const STEPS = 3;

/**
 * A record's own preset, in three steps that light up in turn: the draft
 * kept for the song, the song's list with its own preset first, and the
 * small file beside the music. The draft's card and the menu are their
 * markup as `SoundStepCard`, `SoundDraftActions` and `LibrarySoundMenu`
 * draw them: each of those reads, and acts on, the listener's own.
 */
export default function RecordLive() {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / STEP_SECONDS) % STEPS;
      setStep((before) => (before === next ? before : next));
    },
    { fps: 4, still: 0 },
  );
  const at = (index: number) =>
    `tour-live27-record__step${step === index ? ' is-lit' : ''}`;

  return (
    <div className="tour-live27-record">
      <div className={at(0)}>
        <div className="sound-card is-draft">
          <div className="sound-card__head">
            <strong>{SONG}</strong>
            <span className="sound-card__who">{ARTIST}</span>
          </div>
          <ul className="sound-card__rows">
            <li>
              <span className="sound-card__what">
                {t('dsp.curve.title')}
                <small>110 Hz</small>
              </span>
              <span className="sound-card__move">
                <s>0.0</s>
                <i aria-hidden="true">→</i>
                +2.5
              </span>
            </li>
            <li>
              <span className="sound-card__what">
                {t('dsp.curve.title')}
                <small>3.2 kHz</small>
              </span>
              <span className="sound-card__move is-down">
                <s>0.0</s>
                <i aria-hidden="true">→</i>
                {MINUS}1.5
              </span>
            </li>
            <li>
              <span className="sound-card__what">
                {t('dsp.bassPunch.title')}
              </span>
              <span className="sound-card__move">
                <s>{t('soundChat.row.off')}</s>
                <i aria-hidden="true">→</i>
                {t('soundChat.row.on')}
              </span>
            </li>
          </ul>
          <div className="tour-live27-record__keys">
            <button
              type="button"
              className="button small tour-live27-record__keep"
            >
              <MenuIcon name="save" />
              {t('soundChat.draft.keepSong')}
            </button>
            <button type="button" className="button small subtle">
              <MenuIcon name="album" />
              {t('soundChat.draft.keepAlbum')}
            </button>
            <button type="button" className="button small subtle">
              <MenuIcon name="duplicate" />
              {t('soundChat.draft.asPreset')}
            </button>
          </div>
        </div>
      </div>

      <div className={at(1)}>
        <div className="library-list__menu tour-live27-record__menu">
          <button type="button" className="library-list__menu-back">
            <MenuIcon name="back" className="library-list__menu-icon" />
            <span>{t('library.sound.choose')}</span>
          </button>
          <p className="library-list__menu-subject">
            {t('library.sound.ownSong')}
          </p>
          <button type="button" className="tour-live27-record__own">
            <MenuIcon name="sparkle" className="library-list__menu-icon" />
            <span>{SONG}</span>
          </button>
          <p className="library-list__menu-subject">
            {t('dsp.eqPresetGroup.genre')}
          </p>
          {(
            [
              ['rock', 'dsp.eqPreset.rock'],
              ['pop', 'dsp.eqPreset.pop'],
              ['jazz', 'dsp.eqPreset.jazz'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button">
              <span className="library-sound-menu__glyph" aria-hidden="true">
                <VoicingIcon profileId={id} />
              </span>
              <span>{t(label)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={at(2)}>
        <div className="tour-live27-record__folder">
          <p className="tour-live27-record__path">
            <MenuIcon name="folder" />
            {ARTIST}
          </p>
          <ul>
            {FILES.map(({ name, own }) => (
              <li key={name} className={own ? 'is-own' : undefined}>
                <MenuIcon name={own ? 'sparkle' : 'song'} />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
