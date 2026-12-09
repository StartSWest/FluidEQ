/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo, useState } from 'react';
import {
  SOUND_BAND_HZ,
  type ISoundDraftCard,
  type ISoundMeasureCard,
  type TSoundCard,
  type TSoundTool,
} from '../../../../common/soundChat/soundChat';
import type {
  IStudioChat,
  IStudioChatStep,
  TStudioChatEntry,
} from '../../../../common/studioChat';
import Glyph from '../../../community/Glyph';
import { EffortDots, ModelPick } from '../../../help/live/chatBoxFigures';
import StudioChatThread from '../../../studio/chat/StudioChatThread';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';
import '../../../styles/SoundPins.scss';
import '../../../styles/StudioChat.scss';
import '../../../styles/SoundCard.scss';
import '../../../styles/SoundChat.scss';

/**
 * Tune with AI in the DSP page's sound panel (`soundChat/SoundChat.tsx`), on
 * a made-up song of a made-up Library: the listener names it, the assistant
 * measures it without playing it, puts a draft on, and the listener hears
 * the draft beside the sound from before.
 *
 * The conversation is the chat's own thread (`StudioChatThread`) with the
 * sound tools' own cards in it (`SoundStepCard`), handed a chat made here.
 * The panel's head, the draft's line, the measuring line and the message
 * box are their markup as `SoundChat`, `SoundChatParts` and
 * `StudioChatComposer` draw them: each of those reads the reader's own
 * account, chat, draft and picks, and a picture must never show any of
 * them, nor change them.
 */

const MINUS = String.fromCharCode(0x2212);
const SONG = 'Midnight Avenue';
const ARTIST = 'The Velvet Hours';

/** How long each moment of the conversation stays. */
const MOMENT_SECONDS = 3.4;
/** Measuring, measured, the draft playing, the sound from before. */
const MOMENTS = 4;

/**
 * A finished master's long-term spectrum, per third octave: full under
 * 150 Hz, falling some 3.5 dB an octave through the mids and faster past
 * 12 kHz, as a warm rock record measures.
 */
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
  title: SONG,
  artist: ARTIST,
  figures: {
    seconds: 247,
    spectrumDb: SPECTRUM,
    integratedLufs: -9.6,
    truePeakDbtp: -0.4,
    crestDb: 10.8,
    rangeLu: 6.1,
  },
};

const step = (
  id: string,
  tool: TSoundTool,
  state: IStudioChatStep['state'],
  card?: TSoundCard,
): IStudioChatStep => ({
  id,
  kind: 'sound',
  state,
  sound: card ? { tool, card } : { tool },
});

/** The chat as it stands at one moment: 0 measuring, 1 measured, 2+ drafted. */
const chatAt = (
  moment: number,
  words: { ask: string; reply: string; draft: ISoundDraftCard },
): IStudioChat => {
  const measured = moment >= 1;
  const drafted = moment >= 2;
  const steps: IStudioChatStep[] = [
    step('tune-find', 'find_tracks', 'done'),
    step(
      'tune-measure',
      'measure_track',
      measured ? 'done' : 'running',
      measured ? MEASURE : undefined,
    ),
  ];
  if (measured) {
    steps.push(step('tune-notes', 'read_genre_notes', 'done'));
    steps.push(
      step(
        'tune-draft',
        'try_draft',
        drafted ? 'done' : 'running',
        drafted ? words.draft : undefined,
      ),
    );
  }
  const entries: TStudioChatEntry[] = [
    { kind: 'me', id: 'tune-ask', text: words.ask },
    {
      kind: 'claude',
      id: 'tune-answer',
      text: drafted ? words.reply : '',
      steps,
      state: drafted ? 'done' : 'working',
      ...(drafted ? { version: 1 } : {}),
    },
  ];
  return { projectId: 'tour-tune-27', busy: !drafted, entries };
};

const nothing = () => undefined;
const NOTHING_RESTORED = () =>
  Promise.resolve({ ok: false, reason: 'failed' } as const);

export default function TuneLive() {
  const { t } = useTranslation();
  const [moment, setMoment] = useState(2);
  const [share, setShare] = useState(0.62);
  useTourFrames(
    (seconds) => {
      const at = seconds / MOMENT_SECONDS;
      const next = Math.floor(at) % MOMENTS;
      setMoment((before) => (before === next ? before : next));
      // The measuring bar fills across its moment, in steps a reader sees.
      const filled = Math.round((at % 1) * 20) / 20;
      setShare((before) => (before === filled ? before : filled));
    },
    // The draft playing, with its card and the conversation's end in view.
    { fps: 8, still: MOMENT_SECONDS * 2.5 },
  );

  const draft = useMemo<ISoundDraftCard>(
    () => ({
      card: 'draft',
      name: SONG,
      basis: 'measured',
      rows: [
        {
          what: t('soundChat.row.band', { index: '2' }),
          detail: `${t('soundChat.row.type.low_shelf')} · 110 Hz`,
          from: '+1.0',
          to: '+2.5',
          why: t('tour.v27.tune.why1'),
          down: false,
        },
        {
          what: t('soundChat.row.band', { index: '5' }),
          detail: `${t('soundChat.row.type.peak')} · 3.2 kHz`,
          from: '0.0',
          to: `${MINUS}1.5`,
          why: t('tour.v27.tune.why2'),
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
  const chat = useMemo(
    () =>
      chatAt(moment, {
        ask: t('tour.v27.tune.ask', { song: SONG }),
        reply: t('tour.v27.tune.reply'),
        draft,
      }),
    [moment, draft, t],
  );
  const drafted = moment >= 2;

  return (
    <div className="tour-live27-tune">
      <section className="studio-chat sound-chat">
        <header className="sound-chat__head">
          <span className="studio-chat__lamp is-ready" aria-hidden="true" />
          <span className="sound-chat__plan">
            {t('studioChat.wherePlan', { plan: 'Pro' })}
          </span>
          <button
            type="button"
            className="studio-chat__icon"
            aria-label={t('studioChat.past.title')}
          >
            <Glyph name="history" />
          </button>
          <button
            type="button"
            className="studio-chat__icon"
            aria-label={t('studioChat.new')}
          >
            <Glyph name="plus" />
          </button>
        </header>
        {drafted && (
          <div className="sound-chat__draft">
            <p className="sound-chat__draft-what">
              <span className="sound-chat__draft-lamp" aria-hidden="true" />
              <strong>
                {t(
                  moment === 2
                    ? 'soundChat.draft.playing'
                    : 'soundChat.draft.before',
                )}
              </strong>
              <span className="sound-chat__draft-name">{SONG}</span>
            </p>
            <small>{t('soundChat.draft.note')}</small>
            <button type="button" className="button small subtle">
              {t('studioChat.bringBack')}
            </button>
            <button type="button" className="button small">
              {t('soundChat.draft.keep')}
            </button>
          </div>
        )}
        <StudioChatThread
          chat={chat}
          sceneName={t('soundChat.title')}
          onIdea={nothing}
          onCarryOn={nothing}
          onRetry={nothing}
          onRestore={NOTHING_RESTORED}
        />
        {moment === 0 && (
          <div className="sound-chat__progress" role="status">
            <span className="sound-chat__progress-words">
              {t('soundChat.progress.measuring', { title: SONG })}
            </span>
            <button type="button" className="button small subtle">
              {t('soundChat.progress.cancel')}
            </button>
            <span className="sound-chat__progress-bar" aria-hidden="true">
              <i style={{ width: `${Math.round(share * 100)}%` }} />
            </span>
            <small>{t('soundChat.progress.note')}</small>
          </div>
        )}
        {/* Over the box, as `SoundStartPick` and `SoundPinRow` draw them:
            once the message has gone the choice is back on Tune what plays,
            and nothing is pinned to the next one yet. */}
        <div className="sound-start">
          <div
            className="segmented"
            role="group"
            aria-label={t('soundChat.mode.label')}
          >
            <button type="button" className="segmented__option">
              {t('soundChat.mode.new')}
            </button>
            <button
              type="button"
              className="segmented__option is-selected"
              aria-pressed
            >
              {t('soundChat.mode.tune')}
            </button>
          </div>
        </div>
        <div className="sound-pins">
          <button type="button" className="sound-pins__add">
            <span aria-hidden="true">@</span>
            {t('soundChat.pin.add')}
          </button>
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
                aria-label={t('studioChat.attach')}
                disabled
              >
                <Glyph name="camera" />
              </button>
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
                type="submit"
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
    </div>
  );
}
