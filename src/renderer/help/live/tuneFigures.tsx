/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo, type ReactNode } from 'react';
import { DSP_PRESETS } from 'common/dsp/presets';
import type { TranslationKey } from 'common/i18n';
import {
  SOUND_BAND_HZ,
  type ISoundDraftCard,
  type ISoundMeasureCard,
} from 'common/soundChat/soundChat';
import type { IStudioChat } from 'common/studioChat';
import type { ISongSoundNow } from '../../audio/songSoundSession';
import Glyph from '../../community/Glyph';
import songSoundPresetName from '../../components/songSoundPresetName';
import AutoEqNowPlaying from '../../eq/autoEq/AutoEqNowPlaying';
import { AutoEqPart } from '../../eq/autoEq/AutoEqPanel';
import MenuIcon from '../../icons/MenuIcon';
import VoicingIcon from '../../icons/VoicingIcon';
import { countText } from '../../library/libraryFormat';
import SoundStepCard from '../../soundChat/SoundStepCard';
import StudioChatThread from '../../studio/chat/StudioChatThread';
import { useTranslation } from '../../utils/I18nContext';
import RichPick from '../../widgets/RichPick';
import { EffortDots, ModelPick } from './chatBoxFigures';
import '../../styles/EqAutoPanel.scss';
import '../../styles/SmartEq.scss';
import '../../styles/SoundCard.scss';
import '../../styles/SoundChat.scss';
import '../../styles/SoundPins.scss';
import '../../styles/StudioChat.scss';

/**
 * The pane Tune with AI and Smart EQ share, and Auto EQ's panel, for their
 * chapters (`helpChapters/dsp.ts`, `helpChapters/sound.ts`): a made-up
 * record being tuned by each.
 *
 * The conversation, its cards and the song's card are the app's own
 * components, handed made-up content. The rest is their markup as
 * `SoundChat`, `SmartEqPane` and `AutoEqPanel` draw it: each of those reads
 * the reader's own chat, run, songs and switches, and a picture must never
 * show any of them.
 */

const MINUS = String.fromCharCode(0x2212);
const ALBUM = 'Late Trains';
const SONG = 'Midnight Avenue';
const ARTIST = 'The Velvet Hours';

const nothing = () => undefined;
const NOTHING_RESTORED = () =>
  Promise.resolve({ ok: false, reason: 'failed' } as const);

/** A finished rock master's long-term spectrum, per third octave. */
const SPECTRUM = SOUND_BAND_HZ.map((hz) => {
  const octaves = Math.log2(hz / 120);
  const body = octaves < 0 ? -24 + 7 * Math.min(0, octaves + 1.3) : -24;
  const fall = Math.max(0, octaves) * 3.5;
  const air = Math.max(0, Math.log2(hz / 12000)) * 14;
  return Math.round((body - fall - air) * 10) / 10;
});

const MEASURE: ISoundMeasureCard = {
  card: 'measure',
  basis: 'measured',
  title: ALBUM,
  artist: ARTIST,
  figures: {
    seconds: 2480,
    spectrumDb: SPECTRUM,
    integratedLufs: -9.8,
    truePeakDbtp: -0.4,
    crestDb: 10.6,
    rangeLu: 6.8,
  },
};

/**
 * The pane itself: its two sides, the one shown lit, and what that side
 * holds (`SoundChatColumn`).
 */
const Pane = ({
  side,
  height,
  children,
}: {
  side: 'smart' | 'ai';
  height: number;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div style={{ display: 'flex', height }}>
      <aside className="sound-chat-column">
        <div className="sound-chat__sides">
          <div className="segmented">
            {(['smart', 'ai'] as const).map((each) => (
              <button
                key={each}
                type="button"
                className={`segmented__option${side === each ? ' is-selected' : ''}`}
              >
                {t(each === 'smart' ? 'smartPreset.title' : 'soundChat.title')}
              </button>
            ))}
          </div>
        </div>
        {children}
      </aside>
    </div>
  );
};

/** The record pinned: the chip the box and Smart EQ both wear, the
 * box's with the × that takes it off. */
const RecordChip = ({ children }: { children?: ReactNode }) => (
  <span className="sound-pins__chip">
    <MenuIcon name="album" />
    <span className="sound-pins__name">{`${ALBUM} — ${ARTIST}`}</span>
    {children}
  </span>
);

/** Tune with AI, an album tuned and its draft playing. */
export function TuneChatDrawing() {
  const { t } = useTranslation();
  const draft = useMemo<ISoundDraftCard>(
    () => ({
      card: 'draft',
      name: ALBUM,
      basis: 'measured',
      rows: [
        {
          what: t('soundChat.row.band', { index: '2' }),
          detail: `${t('soundChat.row.type.low_shelf')} · 110 Hz`,
          from: '0.0',
          to: '+2.5',
          why: t('smartPreset.why.lack', { db: '2.8' }),
          down: false,
        },
        {
          what: t('soundChat.row.band', { index: '5' }),
          detail: `${t('soundChat.row.type.peak')} · 3.2 kHz`,
          from: '0.0',
          to: `${MINUS}1.5`,
          why: t('smartPreset.why.excess', { db: '1.9' }),
          down: true,
        },
      ],
      check: {
        title: SONG,
        truePeakDbtp: -1.3,
        crestDb: 11.2,
        againstBeforeLu: -0.4,
      },
      curveOnly: false,
    }),
    [t],
  );
  const chat = useMemo<IStudioChat>(
    () => ({
      projectId: 'help-tune',
      busy: false,
      entries: [
        { kind: 'me', id: 'help-tune-ask', text: t('soundChat.start.album') },
        {
          kind: 'claude',
          id: 'help-tune-answer',
          text: '',
          state: 'done',
          version: 1,
          steps: [
            {
              id: 'help-tune-measure',
              kind: 'sound',
              state: 'done',
              sound: { tool: 'measure_album', card: MEASURE },
            },
            {
              id: 'help-tune-draft',
              kind: 'sound',
              state: 'done',
              sound: { tool: 'try_draft', card: draft },
            },
          ],
        },
      ],
    }),
    [draft, t],
  );
  return (
    <Pane side="ai" height={1010}>
      <section className="studio-chat sound-chat">
        <header className="sound-chat__head">
          <span className="studio-chat__lamp is-ready" aria-hidden="true" />
          <span className="sound-chat__plan">
            {t('studioChat.wherePlan', { plan: 'Pro' })}
          </span>
          {(
            [
              ['history', 'studioChat.past.title'],
              ['plus', 'studioChat.new'],
              ['more', 'studioChat.menu'],
              ['close', 'engine.close'],
            ] as const
          ).map(([glyph, label]) => (
            <button
              key={glyph}
              type="button"
              className={`studio-chat__icon help-live-tune__${glyph}`}
              aria-label={t(label)}
            >
              <Glyph name={glyph} />
            </button>
          ))}
        </header>
        <div className="sound-chat__draft">
          <p className="sound-chat__draft-what">
            <span className="sound-chat__draft-lamp" aria-hidden="true" />
            <strong>{t('soundChat.draft.playing')}</strong>
            <span className="sound-chat__draft-name">{ALBUM}</span>
          </p>
          <small>{t('soundChat.draft.note')}</small>
          <div className="sound-chat__draft-keys">
            <button type="button" className="button small subtle">
              <MenuIcon name="reset" />
              {t('studioChat.bringBack')}
            </button>
            <button type="button" className="button small subtle">
              <MenuIcon name="duplicate" />
              {t('soundChat.draft.asPreset')}
            </button>
            <button
              type="button"
              className="button small sound-chat__draft-keep"
            >
              <MenuIcon name="save" />
              {t('soundChat.draft.keepAlbum')}
            </button>
          </div>
        </div>
        <StudioChatThread
          chat={chat}
          sceneName={t('soundChat.title')}
          onIdea={nothing}
          onCarryOn={nothing}
          onRetry={nothing}
          onRestore={NOTHING_RESTORED}
        />
        <div className="sound-pins">
          <button type="button" className="sound-pins__add">
            <span aria-hidden="true">@</span>
            {t('soundChat.pin.add')}
          </button>
          <RecordChip>
            <button
              type="button"
              aria-label={t('soundChat.pin.remove', { name: ALBUM })}
            >
              <Glyph name="close" />
            </button>
          </RecordChip>
        </div>
        <form className="studio-chat__composer">
          <div className="studio-chat__box">
            <textarea
              aria-label={t('soundChat.label')}
              rows={2}
              readOnly
              placeholder={t('soundChat.placeholder')}
            />
            <div className="studio-chat__bar">
              <button
                type="button"
                className="studio-chat__attach"
                aria-label={t('studioChat.attachPicture')}
              >
                <Glyph name="image" />
              </button>
              <ModelPick />
              <EffortDots />
              <button
                type="button"
                className="button small studio-chat__send"
                aria-label={t('studioChat.send')}
                disabled
              >
                <Glyph name="arrow-up" />
              </button>
            </div>
          </div>
        </form>
      </section>
    </Pane>
  );
}

const RETOUCHES: readonly (readonly [
  TranslationKey,
  TranslationKey,
  TranslationKey,
])[] = [
  [
    'smartPreset.retouch.tone',
    'smartPreset.retouch.warmer',
    'smartPreset.retouch.brighter',
  ],
  [
    'smartPreset.retouch.bass',
    'smartPreset.retouch.lessBass',
    'smartPreset.retouch.moreBass',
  ],
  [
    'smartPreset.retouch.strength',
    'smartPreset.retouch.gentler',
    'smartPreset.retouch.stronger',
  ],
];

/** The style Smart EQ starts from, on its picker. */
const StylePick = () => {
  const { t } = useTranslation();
  return (
    <RichPick
      entries={DSP_PRESETS.filter(({ id }) => id === 'rock').map((preset) => ({
        id: preset.id,
        name: t(preset.labelKey as TranslationKey),
        hint: '',
        group: '',
        icon: (
          <VoicingIcon profileId={preset.id} className="rich-pick__glyph" />
        ),
      }))}
      groupLabel={() => ''}
      activeId="rock"
      onPick={nothing}
      placeholder={t('smartPreset.style.none')}
      triggerAriaLabel={t('smartPreset.style.label')}
      triggerTitle={t('smartPreset.style.hint')}
      placeholderIcon={<VoicingIcon className="rich-pick__glyph" />}
      className="smart-eq__style"
    />
  );
};

/** Smart EQ, the same album's preset made and playing. */
export function SmartEqDrawing() {
  const { t } = useTranslation();
  const draft: ISoundDraftCard = {
    card: 'draft',
    name: ALBUM,
    basis: 'measured',
    rows: [
      {
        what: t('dsp.curve.title'),
        detail: '80 Hz',
        from: '0.0',
        to: '+3.2',
        why: t('smartPreset.why.lack', { db: '3.4' }),
        down: false,
      },
      {
        what: t('dsp.curve.title'),
        detail: '330 Hz',
        from: '0.0',
        to: `${MINUS}2.6`,
        why: t('smartPreset.why.excess', { db: '2.9' }),
        down: true,
      },
      {
        what: t('dsp.exciter.title'),
        from: t('soundChat.row.on'),
        to: t('soundChat.row.off'),
        why: t('smartPreset.why.bright', { db: '2.2' }),
        down: true,
      },
    ],
    check: {
      title: SONG,
      truePeakDbtp: -1.2,
      crestDb: 11.4,
      againstBeforeLu: 0.2,
    },
    curveOnly: false,
  };
  return (
    <Pane side="smart" height={770}>
      <section className="studio-chat sound-chat">
        <header className="sound-chat__head">
          <span className="sound-chat__plan">{t('smartPreset.where')}</span>
          <button
            type="button"
            className="studio-chat__icon"
            aria-label={t('engine.close')}
          >
            <Glyph name="close" />
          </button>
        </header>
        <div className="smart-eq">
          <p className="smart-eq__subject">
            <RecordChip />
          </p>
          <div className="sound-card smart-eq__controls">
            <div className="smart-eq__row">
              <span className="smart-eq__label">
                {t('smartPreset.style.label')}
              </span>
              <StylePick />
              <small>{t('smartPreset.style.fromTags')}</small>
            </div>
            {RETOUCHES.map(([label, ...options]) => (
              <div
                key={label}
                className="smart-eq__row help-live-tune__retouch"
              >
                <span className="smart-eq__label">{t(label)}</span>
                <div className="segmented">
                  {options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className="segmented__option"
                    >
                      {t(option)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="smart-eq__status">
              <small>{t('smartPreset.retouch.note')}</small>
            </div>
          </div>
          <SoundStepCard card={draft} actions={false} />
        </div>
        <div className="smart-eq__foot">
          <div className="sound-card__actions">
            <div className="segmented">
              <button type="button" className="segmented__option">
                {t('soundChat.draft.hearBefore')}
              </button>
              <button type="button" className="segmented__option is-selected">
                {t('soundChat.draft.hearDraft')}
              </button>
            </div>
            <button
              type="button"
              className="button small subtle sound-card__mark"
              aria-label={t('soundChat.draft.asPreset')}
            >
              <MenuIcon name="duplicate" />
            </button>
            <button type="button" className="button small">
              <MenuIcon name="save" />
              {t('soundChat.draft.keepAlbum')}
            </button>
          </div>
        </div>
      </section>
    </Pane>
  );
}

/** A song of the Library playing with its album's sound. */
const NOW: ISongSoundNow = {
  identity: { source: 'library', title: SONG, artist: ARTIST, key: SONG },
  isPlaying: true,
  owner: 'album',
  presetId: 'rock',
  albumTitle: ALBUM,
  canSave: true,
  isChanged: false,
};

/** Auto EQ's panel, every part of it on. */
export function AutoEqDrawing() {
  const { t } = useTranslation();
  return (
    <div className="eq-auto-panel">
      <div className="eq-auto-panel__body">
        <div className="eq-auto-panel__content">
          <header className="eq-auto-panel__head">
            <strong>{t('autoEq.title')}</strong>
            <span>{t('autoEq.tagline')}</span>
          </header>
          <AutoEqNowPlaying now={NOW} />
          <AutoEqPart
            id="help-auto-songs"
            title={t('autoEq.songs.title')}
            hint={t('autoEq.songs.hint')}
            isOn
            onToggle={nothing}
          >
            <div className="eq-auto-part__line">
              <span>{t('autoEq.songs.none')}</span>
              <button type="button" className="button small">
                {t('autoEq.songs.save')}
              </button>
            </div>
          </AutoEqPart>
          <AutoEqPart
            id="help-auto-albums"
            title={t('autoEq.albums.title')}
            hint={t('autoEq.albums.hint')}
            isOn
            onToggle={nothing}
          >
            <div className="eq-auto-part__line">
              <span>
                {t('autoEq.albums.set', {
                  album: ALBUM,
                  preset: songSoundPresetName('rock', t) ?? '',
                })}
              </span>
            </div>
          </AutoEqPart>
          <AutoEqPart
            id="help-auto-smart"
            title={t('autoEq.smart.title')}
            hint={t('autoEq.smart.hint')}
            isOn
            onToggle={nothing}
          />
          <section className="eq-auto-part">
            <div className="eq-auto-part__head">
              <div className="eq-auto-part__words">
                <strong>{t('smartPreset.title')}</strong>
                <span>{t('smartPreset.auto.hint')}</span>
              </div>
            </div>
            <div className="eq-auto-tune">
              <p className="eq-auto-tune__what">
                <strong>{SONG}</strong>
                <span>{ARTIST}</span>
              </p>
              <div className="eq-auto-tune__keys">
                <button type="button" className="button small">
                  <MenuIcon name="smart" />
                  {t('smartPreset.auto.make')}
                </button>
                <button type="button" className="button small subtle">
                  {t('smartPreset.auto.album')}
                </button>
                <button type="button" className="button small subtle">
                  <MenuIcon name="sparkle" />
                  {t('soundChat.title')}
                </button>
              </div>
            </div>
          </section>
          <footer className="eq-auto-panel__foot">
            <span>
              {t('autoEq.savedCount', {
                songs: countText(t, 'library.trackCount', 128),
                albums: countText(t, 'library.albumCount', 9),
              })}
            </span>
            <button type="button" className="button small subtle">
              {t('autoEq.manage')}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
