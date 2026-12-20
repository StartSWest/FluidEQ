/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DSP_PRESETS } from '../../common/dsp/presets';
import type { TranslationKey } from '../../common/i18n/en';
import type { ISmartRetouch } from '../../common/smartPreset/smartPreset';
import type { TSmartFailure } from '../../common/smartPreset/smartRun';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import { dspPresetName, dspPresetRowHint } from '../dsp/dspPresetCatalog';
import MenuIcon from '../icons/MenuIcon';
import VoicingIcon from '../icons/VoicingIcon';
import { useTranslation } from '../utils/I18nContext';
import RichPick from '../widgets/RichPick';
import {
  askSmartEqAgain,
  askSmartEqFor,
  cancelSmartPreset,
  useSmartEq,
  type ISmartRun,
  type TSmartPhase,
} from './smartEqStore';
import { smartSubjectOfPlaying } from './smartEqOpen';
import { useSoundChat } from './soundChatStore';
import { SoundDraftLine } from './SoundChatParts';
import SoundDraftActions, { SoundDraftAgain } from './SoundDraftActions';
import { keepForOf } from './soundKeepFor';
import SoundStepCard from './SoundStepCard';
import '../styles/SoundPins.scss';
import '../styles/SoundCard.scss';
import '../styles/SoundChat.scss';
import '../styles/SmartEq.scss';

/**
 * Smart EQ's side of the pane beside the DSP page (Ivan, 2026-12-10: "use
 * FluidEQ own smart EQ feature"): what Tune with AI's assistant does with a
 * record - measure it, read its style, build a whole preset, check it, put
 * it on as a draft - done by FluidEQ's own rules, with nothing to type and
 * no AI. The cards are the chat's own (`SoundStepCard.tsx`), and so are
 * Before / Draft, Keep and Bring back on the draft's.
 */

const STEPS: readonly { label: TranslationKey; from: TSmartPhase }[] = [
  { label: 'smartPreset.step.measure', from: 'measuring' },
  { label: 'smartPreset.step.style', from: 'building' },
  { label: 'smartPreset.step.build', from: 'building' },
  { label: 'smartPreset.step.check', from: 'checking' },
];
const ORDER: readonly TSmartPhase[] = [
  'measuring',
  'building',
  'checking',
  'done',
];

const FAILURES: Record<TSmartFailure, TranslationKey> = {
  'not-found': 'smartPreset.failed.notFound',
  'no-host': 'smartPreset.failed.noHost',
  unreadable: 'smartPreset.failed.unreadable',
  cancelled: 'smartPreset.failed.cancelled',
  failed: 'smartPreset.failed.failed',
};

/** The pairs a retouch is chosen from: one of each, or neither. */
const RETOUCHES: readonly {
  part: keyof ISmartRetouch;
  label: TranslationKey;
  options: readonly { value: string; label: TranslationKey }[];
}[] = [
  {
    part: 'tone',
    label: 'smartPreset.retouch.tone',
    options: [
      { value: 'warmer', label: 'smartPreset.retouch.warmer' },
      { value: 'brighter', label: 'smartPreset.retouch.brighter' },
    ],
  },
  {
    part: 'bass',
    label: 'smartPreset.retouch.bass',
    options: [
      { value: 'lessBass', label: 'smartPreset.retouch.lessBass' },
      { value: 'moreBass', label: 'smartPreset.retouch.moreBass' },
    ],
  },
  {
    part: 'strength',
    label: 'smartPreset.retouch.strength',
    options: [
      { value: 'gentler', label: 'smartPreset.retouch.gentler' },
      { value: 'stronger', label: 'smartPreset.retouch.stronger' },
    ],
  },
];

/** How far the run has got, and its Cancel, from its first second. */
function Progress({ run }: { run: ISmartRun }) {
  const { t } = useTranslation();
  const { progress, phase } = run;
  const share = progress
    ? Math.min(1, progress.done / Math.max(progress.total, 1))
    : 0;
  let words = t('smartPreset.progress.starting');
  if (progress && progress.phase === 'check') {
    words = t('smartPreset.progress.checking', { title: progress.title });
  } else if (progress) {
    words = t('soundChat.progress.measuring', { title: progress.title });
  } else if (phase !== 'measuring') {
    words = t('smartPreset.progress.building');
  }
  const at = ORDER.indexOf(phase);
  return (
    <>
      <div className="sound-chat__progress smart-eq__progress" role="status">
        <span className="sound-chat__progress-words">{words}</span>
        <button
          type="button"
          className="button small subtle"
          onClick={() => {
            cancelSmartPreset().catch(() => undefined);
          }}
        >
          {t('soundChat.progress.cancel')}
        </button>
        <span className="sound-chat__progress-bar" aria-hidden="true">
          <i style={{ width: `${Math.round(share * 100)}%` }} />
        </span>
        <small>{t('soundChat.progress.note')}</small>
      </div>
      <ol className="smart-eq__steps">
        {STEPS.map((step, index) => {
          const from = ORDER.indexOf(step.from);
          // The two steps of building pass in one frame: both are "now".
          let state = '';
          if (at > from) {
            state = ' is-done';
          } else if (at === from) {
            state = ' is-now';
          }
          return (
            <li key={step.label} className={`smart-eq__step${state}`}>
              <span aria-hidden="true">{index + 1}</span>
              {t(step.label)}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** The style a preset starts from, and the retouches, on a card of their own. */
function Controls({ run }: { run: ISmartRun }) {
  const { t } = useTranslation();
  const isWorking = run.phase !== 'done';
  // Each row with its mark, as every list of presets has: the row is laid
  // out mark first, and a row given none put its name in the mark's 18px,
  // where "Smooth Jazz" broke onto two lines (Ivan, 2026-12-10: "fix so it
  // is one line").
  const entries = [
    {
      id: '',
      name: t('smartPreset.style.none'),
      hint: t('smartPreset.style.noneHint'),
      group: '',
      icon: <VoicingIcon className="rich-pick__glyph" />,
    },
    ...DSP_PRESETS.filter((preset) => preset.group === 'genre').map(
      (preset) => ({
        id: preset.id,
        name: dspPresetName(preset, t),
        hint: dspPresetRowHint(preset, t),
        group: 'genre',
        icon: (
          <VoicingIcon profileId={preset.id} className="rich-pick__glyph" />
        ),
      }),
    ),
  ];
  let from: TranslationKey = 'smartPreset.style.fromNone';
  if (run.styleFrom === 'tags') {
    from = 'smartPreset.style.fromTags';
  } else if (run.styleFrom === 'member') {
    from = 'smartPreset.style.fromYou';
  }
  return (
    <div className="sound-card smart-eq__controls">
      <div className="smart-eq__row">
        <span className="smart-eq__label">{t('smartPreset.style.label')}</span>
        <RichPick
          entries={entries}
          groupLabel={(group) => (group ? t('dsp.eqPresetGroup.genre') : '')}
          activeId={run.style ?? ''}
          onPick={(style) => askSmartEqAgain({ style })}
          placeholder={t('smartPreset.style.none')}
          triggerAriaLabel={t('smartPreset.style.label')}
          triggerTitle={t('smartPreset.style.hint')}
          placeholderIcon={<VoicingIcon className="rich-pick__glyph" />}
          disabled={isWorking}
          className="smart-eq__style"
          menuClassName="smart-eq-style-menu"
        />
        <small>{t(from)}</small>
      </div>
      {RETOUCHES.map(({ part, label, options }) => (
        <div key={part} className="smart-eq__row">
          <span className="smart-eq__label">{t(label)}</span>
          <div className="segmented" role="group" aria-label={t(label)}>
            {options.map((option) => {
              const isOn = run.retouch[part] === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  className={`segmented__option${isOn ? ' is-selected' : ''}`}
                  aria-pressed={isOn}
                  disabled={isWorking}
                  onClick={() => {
                    // Pressed again, a retouch comes off.
                    const { [part]: _was, ...rest } = run.retouch;
                    askSmartEqAgain({
                      retouch: (isOn
                        ? rest
                        : { ...rest, [part]: option.value }) as ISmartRetouch,
                    });
                  }}
                >
                  {t(option.label)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {/* One slot for both: what a retouch does while nothing runs, and how
          far it has got while one does, so the draft's card under this one
          never moves when a retouch is pressed. */}
      <div className="smart-eq__status" role="status">
        {isWorking && run.draftCard ? (
          <>
            <span>
              {run.progress
                ? t('smartPreset.progress.checking', {
                    title: run.progress.title,
                  })
                : t('smartPreset.progress.building')}
            </span>
            <button
              type="button"
              className="button small subtle"
              onClick={() => {
                cancelSmartPreset().catch(() => undefined);
              }}
            >
              {t('soundChat.progress.cancel')}
            </button>
          </>
        ) : (
          <small>{t('smartPreset.retouch.note')}</small>
        )}
      </div>
    </div>
  );
}

/**
 * The draft's keys, at the pane's foot: Before / Draft, Bring back and
 * Keep stay in reach under a card of fifteen rows. The very keys the chat's
 * card has, on the very draft.
 */
function Foot({ run }: { run: ISmartRun }) {
  const { kept, savedAs } = useSoundChat();
  const card = run.draftCard;
  if (!card?.profile) {
    return null;
  }
  const isPlaying = kept?.kind === 'draft' && kept.profile.name === card.name;
  let body = (
    <SoundDraftAgain profile={card.profile} madeFor={keepForOf(run.subject)} />
  );
  if (isPlaying) {
    body = <SoundDraftActions />;
  } else if (savedAs && kept?.kind !== 'draft') {
    // What it was kept as, and the switch it waits on where that is off:
    // the chat's own line for it.
    body = <SoundDraftLine />;
  }
  return <div className="smart-eq__foot">{body}</div>;
}

/** Before any record: the ways in, and what Smart EQ is. */
function Empty() {
  const { t } = useTranslation();
  const { identity, isPlaying } = useNowPlayingIdentity();
  const playing = isPlaying ? smartSubjectOfPlaying(identity) : undefined;
  return (
    <div className="sound-chat__empty">
      <h3>{t('smartPreset.empty.title')}</h3>
      <p>{t('smartPreset.empty.body')}</p>
      <ul>
        <li>
          <button
            type="button"
            disabled={!playing}
            onClick={() => playing && askSmartEqFor(playing)}
          >
            <span className="sound-chat__way-mark" aria-hidden="true">
              <MenuIcon name="play" />
            </span>
            <span>
              <strong>{t('smartPreset.empty.playing')}</strong>
              <small>
                {playing?.name ?? t('smartPreset.empty.playingNone')}
              </small>
            </span>
          </button>
        </li>
      </ul>
      <p>{t('smartPreset.empty.library')}</p>
      <p className="sound-chat__fine">{t('smartPreset.empty.fine')}</p>
    </div>
  );
}

export default function SmartEqPane() {
  const { t } = useTranslation();
  const { run } = useSmartEq();
  if (!run) {
    return <Empty />;
  }
  const isWorking = run.phase !== 'done' && run.phase !== 'failed';
  const { measured } = run;
  return (
    <>
      <div className="smart-eq">
        <p className="smart-eq__subject">
          <span className="sound-pins__chip">
            <MenuIcon
              name={run.subject.reference.kind === 'album' ? 'album' : 'song'}
            />
            <span className="sound-pins__name">{run.subject.name}</span>
          </span>
        </p>
        {isWorking && !run.draftCard && <Progress run={run} />}
        {run.phase === 'failed' && (
          <div className="smart-eq__failed" role="status">
            <p>{t(FAILURES[run.failure ?? 'failed'])}</p>
            <button
              type="button"
              className="button small"
              onClick={() => askSmartEqFor(run.subject)}
            >
              {t('smartPreset.again')}
            </button>
          </div>
        )}
        {run.measureCard && <SoundStepCard card={run.measureCard} />}
        {measured && measured.missed.length > 0 && (
          <p className="smart-eq__note">
            {t('smartPreset.note.missed', {
              titles: measured.missed.join(', '),
            })}
          </p>
        )}
        {measured && run.phase !== 'failed' && <Controls run={run} />}
        {run.phase === 'done' && run.unjudged && (
          <p className="smart-eq__note">{t('smartPreset.note.unjudged')}</p>
        )}
        {run.phase === 'done' && run.compromiseDb !== undefined && (
          <p className="smart-eq__note">
            {t('smartPreset.note.compromise', {
              db: run.compromiseDb.toFixed(1),
            })}
          </p>
        )}
        {run.phase === 'done' && run.asItIs && (
          <p className="smart-eq__note">{t('smartPreset.note.asItIs')}</p>
        )}
        {run.draftCard && (
          <SoundStepCard card={run.draftCard} actions={false} />
        )}
        <p className="smart-eq__fine">{t('smartPreset.empty.fine')}</p>
      </div>
      <Foot run={run} />
    </>
  );
}
