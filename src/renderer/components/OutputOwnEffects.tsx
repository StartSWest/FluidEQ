/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Output card's switch for the chosen output's own effects: what its
 * maker's software and Windows run on it beside the FluidEQ Engine, each by
 * the name Windows has on record, and one switch that takes them all off or
 * puts them back exactly (`utils/outputOwnEffects.ts`).
 *
 * The same shape as the card's other switch rows — a switch, then a name
 * over a quiet line — with the effects listed under it, folded behind a
 * chevron at the row's end until asked for. The list is the same in both
 * states, lit or gone quiet; what a press is doing stands under the switch,
 * open or folded.
 */

import { useId, useState } from 'react';
import type { IOwnEffect, TAudioEngine } from '../../common/audioEngine';
import type { IAudioDevice } from '../../common/constants';
import type { TranslationKey } from '../../common/i18n';
import type { TOwnEffectsPress } from '../mic/MicOwnEffectsCard';
import Chevron from '../icons/Chevron';
import { useTranslation } from '../utils/I18nContext';
import useOutputOwnEffects from '../utils/useOutputOwnEffects';
import Switch from '../widgets/Switch';
import '../styles/ExtraOutputs.scss';
import '../styles/OutputOwnEffects.scss';

const PRESS_WORDS: Record<TOwnEffectsPress, TranslationKey> = {
  idle: 'output.own.prompt',
  working: 'output.own.working',
  declined: 'output.own.declined',
  failed: 'output.own.failed',
};

const OwnEffect = ({ effect, on }: { effect: IOwnEffect; on: boolean }) => {
  const { t } = useTranslation();
  // Windows' own effects say so in place of their maker: "Microsoft
  // Corporation" beside "WM LFX APO" tells nobody what it is.
  const maker = effect.windows ? t('output.own.windows') : effect.maker;
  return (
    <li className="output-own__effect">
      <span
        className={on ? 'device-dot active' : 'device-dot'}
        aria-hidden="true"
      />
      <span className="output-own__words">
        <span className="output-own__name">
          {effect.name || t('output.own.unnamed')}
        </span>
        {maker && <span className="output-own__maker">{maker}</span>}
      </span>
    </li>
  );
};

/**
 * Whether the effects and the notes under the switch are shown. Folded until
 * opened (Ivan, 2026-12-03: "so it shows only the toggle or all"), and kept
 * across openings of the pane: the list is read once, the switch every time.
 */
const OPEN_KEY = 'fluideq.outputOwnEffects.open';

const readOpen = (): boolean => {
  try {
    return window.localStorage.getItem(OPEN_KEY) === '1';
  } catch {
    // Storage refused (a locked-down profile): folded, as for a first look.
    return false;
  }
};

const keepOpen = (open: boolean): void => {
  try {
    window.localStorage.setItem(OPEN_KEY, open ? '1' : '0');
  } catch {
    // Not kept: nothing is lost but the choice across openings.
  }
};

interface IOutputOwnEffectsProps {
  device: IAudioDevice | undefined;
  engine: TAudioEngine | null;
  isDisabled: boolean;
}

const OutputOwnEffects = ({
  device,
  engine,
  isDisabled,
}: IOutputOwnEffectsProps) => {
  const { t } = useTranslation();
  const id = useId();
  const detailsId = useId();
  const [isOpen, setOpen] = useState(readOpen);
  const { press, state, switchTo } = useOutputOwnEffects(device, engine);
  if (!state.shown) {
    return null;
  }
  const { on, effects } = state;
  const toggle = () => {
    keepOpen(!isOpen);
    setOpen(!isOpen);
  };
  // What a press is doing, or why it did not take, is never folded away: it
  // answers the switch, which is always there.
  const pressLine = (
    <p
      className={`output-own__press is-${press}`}
      role="status"
      aria-live="polite"
    >
      {t(PRESS_WORDS[press])}
    </p>
  );
  return (
    <section
      className={`output-own${on ? '' : ' is-off'}${isOpen ? ' is-open' : ''}`}
      aria-label={t('output.own.title')}
    >
      <div className="extra-outputs__row" title={t('output.own.about')}>
        <Switch
          id={id}
          isOn={on}
          isDisabled={isDisabled || press === 'working'}
          handleToggle={() => switchTo(!on)}
          ariaLabel={t('output.own.title')}
        />
        <span className="extra-outputs__text">
          <span className="extra-outputs__name">{t('output.own.title')}</span>
          <span className="extra-outputs__profile output-own__state">
            {t(on ? 'output.own.on' : 'output.own.off')}
          </span>
        </span>
        <button
          type="button"
          className="output-own__fold"
          aria-expanded={isOpen}
          aria-controls={detailsId}
          aria-label={t(
            isOpen ? 'output.own.hideEffects' : 'output.own.showEffects',
          )}
          title={t(
            isOpen ? 'output.own.hideEffects' : 'output.own.showEffects',
          )}
          onClick={toggle}
        >
          <Chevron />
        </button>
      </div>
      {press !== 'idle' && pressLine}
      {/* The 0fr to 1fr row the sound panel's sections fold by: the list
          can be any length and still opens smoothly. */}
      <div className="output-own__reveal" id={detailsId}>
        <div className="output-own__details" inert={!isOpen}>
          <ul className="output-own__list">
            {effects.map((effect) => (
              <OwnEffect key={effect.clsid} effect={effect} on={on} />
            ))}
          </ul>
          {/* Not an effect, and not this switch's: what a device does inside
          itself plays after Windows, and what its maker's app does on an
          output of its own plays outside Windows' effects, with every
          effect above off. Ivan's Kraken V4 Pro kept Razer's EQ with both
          THX effects out of its lists (2026-12-02), because Razer's app
          sends the EQ into the headset. Said of any maker, since the switch
          is for any output. In both states, so the card says before a press
          what the press cannot reach, and is the same height after it. */}
          <p className="output-own__inside">
            <span className="output-own__inside-lead">
              {t('output.own.inside')}
            </span>
            {t('output.own.insideAbout')}
          </p>
          {/* What a press costs, under the effects it would move. */}
          {press === 'idle' && pressLine}
        </div>
      </div>
    </section>
  );
};

export default OutputOwnEffects;
