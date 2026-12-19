/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The own-effects card's word on everything else Windows does with the mic
 * (`common/micFacts.ts`): one row per thing that was read, the ones that
 * stop or spoil the voice first and in the caution ink, then what the mic
 * does inside itself, which nothing in Windows reaches.
 *
 * Lights and a way to Windows' page, never switches: these are Windows'
 * settings and other apps' recordings, and the card above was sent back once
 * for a switch that could not switch.
 */

import {
  type IMicNote,
  micNotes,
  type TMicNoteId,
} from '../../common/micFacts';
import type { TranslationKey } from '../../common/i18n';
import { useTranslation } from '../utils/I18nContext';
import { openWindowsSoundSettings } from '../utils/soundSettings';
import type { TMicFactsRead } from './useMicFacts';

const NOTE_WORDS: Record<TMicNoteId, [TranslationKey, TranslationKey]> = {
  muted: ['mic.around.muted', 'mic.around.muted.body'],
  silent: ['mic.around.silent', 'mic.around.silent.body'],
  handsFree: ['mic.around.handsFree', 'mic.around.handsFree.body'],
  listen: ['mic.around.listen', 'mic.around.listen.body'],
  notDefault: ['mic.around.notDefault', 'mic.around.notDefault.body'],
  notDefaultForCalls: [
    'mic.around.notDefaultForCalls',
    'mic.around.notDefaultForCalls.body',
  ],
  boost: ['mic.around.boost', 'mic.around.boost.body'],
  automaticGain: ['mic.around.automaticGain', 'mic.around.automaticGain.body'],
  apps: ['mic.around.apps', 'mic.around.apps.body'],
  callsMute: ['mic.around.callsMute', 'mic.around.callsMute.body'],
  callsDown: ['mic.around.callsDown', 'mic.around.callsDown.body'],
  exclusive: ['mic.around.exclusive', 'mic.around.exclusive.body'],
};

const Note = ({
  tone,
  title,
  body,
}: {
  tone: IMicNote['tone'];
  title: string;
  body: string;
}) => (
  <li className={`mic-around__note is-${tone}`}>
    <span className="mic-around__light" aria-hidden="true" />
    <span className="mic-around__title">{title}</span>
    <span className="mic-around__body">{body}</span>
  </li>
);

interface IMicAroundBandProps {
  facts: TMicFactsRead;
  asking: boolean;
  onAgain: () => void;
}

const MicAroundBand = ({ facts, asking, onAgain }: IMicAroundBandProps) => {
  const { t } = useTranslation();
  const notes = facts ? micNotes(facts) : [];
  return (
    <div className="dsp-band mic-own__band mic-around">
      <div className="dsp-band-head">
        <span className="dsp-band-title">{t('mic.around.group')}</span>
      </div>
      {facts === undefined && (
        <p className="dsp-band-hint">{t('mic.around.asking')}</p>
      )}
      {facts === null && (
        <p className="dsp-band-hint">{t('mic.around.unread')}</p>
      )}
      <ul className="mic-around__list">
        {notes.map((note) => (
          <Note
            key={note.id}
            tone={note.tone}
            title={t(NOTE_WORDS[note.id][0], note.values)}
            body={t(NOTE_WORDS[note.id][1], note.values)}
          />
        ))}
        <Note
          tone="know"
          title={t('mic.around.inside')}
          body={t('mic.around.inside.body')}
        />
      </ul>
      <p className="dsp-band-hint mic-own__source">{t('mic.around.source')}</p>
      <div className="mic-around__actions">
        <button
          type="button"
          className="button small subtle"
          onClick={openWindowsSoundSettings}
        >
          {t('mic.effectsOff.button')}
        </button>
        <button
          type="button"
          className="button small subtle"
          disabled={asking}
          onClick={onAgain}
        >
          {t('mic.around.again')}
        </button>
      </div>
    </div>
  );
};

export default MicAroundBand;
