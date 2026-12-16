/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo } from 'react';
import type { ISoundDraftCard } from '../../../../common/soundChat/soundChat';
import type { IStudioChatStep } from '../../../../common/studioChat';
import Glyph from '../../../community/Glyph';
import MenuIcon from '../../../icons/MenuIcon';
import { EffortDots, ModelPick } from '../../../help/live/chatBoxFigures';
import { SoundChatEmpty } from '../../../soundChat/SoundChatParts';
import SoundStepCard from '../../../soundChat/SoundStepCard';
import StudioChatReply from '../../../studio/chat/StudioChatReply';
import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourDraftKeys from './window/TourDraftKeys';
import TourDspPage, { DSP_BAR } from './window/TourDspPage';
import TourPane, { TourPaneKey } from './window/TourPane';
import { MINUS, TUNE_SONG } from './tuneSong';

/**
 * Tune with AI, walked in the window (`soundChat/SoundChat.tsx`): its key on
 * the DSP page's bar, the pane it opens beside the page, what is asked for,
 * the measuring, and the draft heard against the sound from before and kept
 * for the song.
 *
 * The pane's opening screen, a reply's steps and the draft's card are the
 * app's own components on a chat made here. The head, the draft's line, the
 * pins and the message box are their markup as `SoundChat`,
 * `SoundChatParts` and `StudioChatComposer` draw them: each of those reads
 * the reader's own account, chat and draft, and a picture must never show
 * any of them, nor change them.
 */
const CHAT_AND_CARD = '.sound-chat__draft, .sound-card';
export const TUNE_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.2, spot: '.dsp-tune-key' },
  {
    point: 1,
    seconds: 2.4,
    focus: '.dsp-chain-transfer',
    spot: '.dsp-tune-key',
    press: 'left',
  },
  // The box a song is pinned in with @, or a sound written.
  {
    point: 2,
    seconds: 2.4,
    focus: '.sound-chat-column',
    spot: '.studio-chat__composer',
  },
  {
    point: 2,
    seconds: 3.4,
    focus: '.sound-pins, .studio-chat__composer',
    spot: '.studio-chat__send',
    press: 'left',
  },
  {
    point: 2,
    seconds: 3.6,
    focus: '.sound-chat',
    spot: '.sound-chat__progress',
  },
  {
    point: 3,
    seconds: 3.4,
    focus: CHAT_AND_CARD,
    spot: '.sound-card .segmented__option:first-child',
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.6,
    focus: CHAT_AND_CARD,
    spot: '.sound-card .segmented__option:last-child',
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.8,
    focus: CHAT_AND_CARD,
    spot: '.sound-chat__draft-keep',
    press: 'left',
  },
  { point: 3, seconds: 3, spot: '.sound-chat__draft' },
];
const TYPED = 3;
const MEASURING = 4;
const DRAFT = 5;
const BEFORE = 6;
const DRAFT_AGAIN = 7;
const KEPT = 8;
/** The moments other walks show the pane at. */
export const TUNE_MOMENTS = { draft: DRAFT_AGAIN, kept: KEPT } as const;
/** The draft playing, its card and its Keep in view. */
export const TUNE_STILL = DRAFT_AGAIN;

const nothing = () => undefined;
const NOTHING_RESTORED = () =>
  Promise.resolve({ ok: false, reason: 'failed' } as const);

/** The pane's message box, with what is being written in it. */
const MessageBox = ({ typed }: { typed: string }) => {
  const { t } = useTranslation();
  return (
    <>
      <div className="sound-pins">
        <button type="button" className="sound-pins__add">
          <span aria-hidden="true">@</span>
          {t('soundChat.pin.add')}
        </button>
        <span className="sound-pins__chip">
          <MenuIcon name="song" />
          <span className="sound-pins__name">{TUNE_SONG}</span>
        </span>
      </div>
      <form className="studio-chat__composer">
        <div className="studio-chat__box">
          <textarea
            aria-label={t('soundChat.label')}
            rows={2}
            readOnly
            value={typed}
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
              type="submit"
              className="button small studio-chat__send"
              aria-label={t('studioChat.send')}
              disabled={typed === ''}
            >
              <Glyph name="arrow-up" />
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

/** The line over the conversation while a draft is on, and once it is kept. */
const DraftLine = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  if (shot >= KEPT) {
    return (
      <p className="sound-chat__draft is-kept">
        {t('soundChat.draft.keptSong', { name: TUNE_SONG })}
      </p>
    );
  }
  return (
    <div className="sound-chat__draft">
      <p className="sound-chat__draft-what">
        <span className="sound-chat__draft-lamp" aria-hidden="true" />
        <strong>
          {t(
            shot === BEFORE
              ? 'soundChat.draft.before'
              : 'soundChat.draft.playing',
          )}
        </strong>
        <span className="sound-chat__draft-name">{TUNE_SONG}</span>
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
          disabled={shot === BEFORE}
        >
          <MenuIcon name="save" />
          {t('soundChat.draft.keepSong')}
        </button>
      </div>
    </div>
  );
};

const step = (
  id: string,
  tool: 'find_tracks' | 'measure_track',
  state: IStudioChatStep['state'],
): IStudioChatStep => ({ id, kind: 'sound', state, sound: { tool } });

const stateAt = (shot: number) => {
  if (shot >= KEPT) {
    return 'kept';
  }
  return shot === BEFORE ? 'before' : 'draft';
};

/** The conversation: what was asked, the steps, and the draft's card. */
const Conversation = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  const isDrafted = shot >= DRAFT;
  const card = useMemo<ISoundDraftCard>(
    () => ({
      card: 'draft',
      name: TUNE_SONG,
      basis: 'measured',
      rows: [
        {
          what: t('dsp.curve.title'),
          detail: '110 Hz',
          from: '0.0',
          to: '+2.5',
          why: t('tour.v27.tune.why1'),
          down: false,
        },
        {
          what: t('dsp.curve.title'),
          detail: '3.2 kHz',
          from: '0.0',
          to: `${MINUS}1.5`,
          why: t('tour.v27.tune.why2'),
          down: true,
        },
      ],
      check: {
        title: TUNE_SONG,
        truePeakDbtp: -1.3,
        crestDb: 11.2,
        againstBeforeLu: -0.4,
      },
      curveOnly: false,
    }),
    [t],
  );
  if (isDrafted) {
    return (
      <div className="studio-chat__thread tour-window__thread">
        <SoundStepCard
          card={card}
          actions={false}
          keys={<TourDraftKeys state={stateAt(shot)} />}
        />
      </div>
    );
  }
  return (
    <div className="studio-chat__thread tour-window__thread">
      <div className="studio-chat__mine">
        <div className="studio-chat__me">
          <p>{t('tour.v27.tune.ask', { song: TUNE_SONG })}</p>
        </div>
      </div>
      <StudioChatReply
        reply={{
          kind: 'claude',
          id: 'tour-27-tune',
          text: '',
          steps: [
            step('tour-27-find', 'find_tracks', 'done'),
            step('tour-27-measure', 'measure_track', 'running'),
          ],
          state: 'working',
        }}
        playing={false}
        onOpenPicture={nothing}
        onRestore={NOTHING_RESTORED}
      />
    </div>
  );
};

/** Tune with AI's pane at one moment of the walk. */
export const TunePane = ({ shot }: { shot: number }) => {
  const { t } = useTranslation();
  const hasStarted = shot >= MEASURING;
  return (
    <TourPane side="ai" top={DSP_BAR}>
      <section className="studio-chat sound-chat">
        <header className="sound-chat__head">
          <span className="studio-chat__lamp is-ready" aria-hidden="true" />
          <button type="button" className="studio-chat__where sound-chat__plan">
            {t('studioChat.wherePlan', { plan: 'Pro' })}
          </button>
          <TourPaneKey glyph="history" />
          {hasStarted && <TourPaneKey glyph="plus" />}
          <TourPaneKey glyph="more" />
          <TourPaneKey glyph="close" />
        </header>
        {shot >= DRAFT && <DraftLine shot={shot} />}
        {hasStarted ? (
          <Conversation shot={shot} />
        ) : (
          <SoundChatEmpty onKind={nothing} />
        )}
        {shot === MEASURING && (
          <div className="sound-chat__progress">
            <span className="sound-chat__progress-words">
              {t('soundChat.progress.measuring', { title: TUNE_SONG })}
            </span>
            <button type="button" className="button small subtle">
              {t('soundChat.progress.cancel')}
            </button>
            <span className="sound-chat__progress-bar" aria-hidden="true">
              <i className="tour-window__filling" />
            </span>
            <small>{t('soundChat.progress.note')}</small>
          </div>
        )}
        <MessageBox
          typed={
            shot === TYPED ? t('tour.v27.tune.ask', { song: TUNE_SONG }) : ''
          }
        />
      </section>
    </TourPane>
  );
};

export default function TuneLive({ shot }: IWalkDrawingProps) {
  const isDraftOn = shot === DRAFT || shot >= DRAFT_AGAIN;
  return (
    <TourDspPage
      playing={isDraftOn ? TUNE_SONG : undefined}
      pane={shot >= 2 ? <TunePane shot={shot} /> : undefined}
    />
  );
}
