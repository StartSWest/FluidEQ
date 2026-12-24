/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import type { IEngineLatency, TLatencyStage } from 'common/engineHealth';
import type { TranslationKey } from 'common/i18n/en';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu, { isInsideAnchoredMenu } from '../widgets/AnchoredMenu';
import '../styles/LatencyReadout.scss';

/**
 * Each stage by the name the app already gives it where it has one, so the
 * breakdown reads in the listener's own vocabulary for the rack and the EQ.
 */
export const STAGE_NAMES: Record<TLatencyStage, TranslationKey> = {
  // The card's name rather than one of its modes: the delay is its peak
  // guard's, which it keeps in every mode, leveling or not.
  leveler: 'dsp.normalizer.title',
  restoration: 'dsp.denoise.title',
  // Its look-ahead, while it is on: a stage switched off is out of the
  // chain and holds nothing back.
  deEsser: 'dsp.deEsser.title',
  dialogue: 'dsp.dialogue.title',
  exciter: 'dsp.exciter.title',
  bassForge: 'dsp.bassForge.title',
  linearEq: 'dsp.eq.title',
  // On with no delay of its own, and listed for it (Ivan, 2026-12-17: "knob
  // eq still not counted in the lag"): a filter that is on is in the list.
  knobEq: 'dsp.knobEq.title',
  // Listed with 0 while it runs: it has no look-ahead and adds no delay.
  footsteps: 'dsp.footsteps.title',
  bassPunch: 'dsp.bassPunch.title',
  room: 'dsp.room.title',
  dimension: 'dsp.dimension.title',
  dynamics: 'dsp.dynamics.title',
  maximizer: 'dsp.maximizer.title',
  headroom: 'dsp.master.autoHeadroom',
  master: 'dsp.master.title',
  eqPhase: 'eq.title',
  // The curve layers by the names their own stages wear. They share one
  // stage, so each adds nothing of its own: the delay they share is said
  // once, under the two lines after them.
  driver: 'eq.layers.driver',
  headset: 'gaming.stage.headset',
  curve: 'dsp.curve.title',
  smart: 'eq.layers.smart',
  curvePhase: 'eq.mode.curves',
  convolution: 'eq.layers.convolution',
  curves: 'dsp.latency.stage.curves',
  guard: 'dsp.latency.stage.guard',
  filters: 'eq.title',
  preamp: 'sidebar.preamp',
};

/**
 * Milliseconds as a listener reads them: whole from ten up, one decimal
 * below, where the difference between 2 and 2.9 is most of what there is to
 * see. Nothing at all is "0", not "0.0" — there is no fraction of nothing.
 */
export const formatLatencyMs = (frames: number, rate: number): string => {
  if (frames === 0) {
    return '0';
  }
  const ms = (frames * 1000) / rate;
  const tenths = Math.round(ms * 10) / 10;
  return tenths >= 10 ? String(Math.round(ms)) : tenths.toFixed(1);
};

/**
 * The one FIR every layer in linear phase is built into, where the engine has
 * put its delay under a group with no bands of its own playing: a headset's
 * correction or a preset's curve in Linear, with Your EQ off. Those layers are
 * on, so it is never the buffer of something bypassed, which is what it was
 * called: 352 ms of an equalizer that was off.
 */
const isSharedLinear = ({
  stage,
  frames,
  active,
}: IEngineLatency['parts'][number]): boolean =>
  frames > 0 &&
  active === false &&
  (stage === 'eqPhase' || stage === 'curvePhase');

interface ILatencyReadoutProps {
  latency: IEngineLatency;
  gameMode: boolean;
}

/**
 * Buffering added by the processing stages, reported by the running engine.
 *
 * The total always, beside the name of the page — the DSP page's line that
 * says where the rack runs, the EQ page's heading — because it is a property
 * of the whole path those pages configure; the stages it comes from one press
 * away, because a number nobody can act on is a number nobody reads twice.
 * Game mode gives the readout its active colour; its independent switch is
 * shared by the EQ and DSP pages.
 */
const LatencyReadout = ({ latency, gameMode }: ILatencyReadoutProps) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  // State rather than a ref: the menu is placed from it, and a ref arriving
  // would not render the menu again to be placed.
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);

  // Portalled out of the page, so its own surface has to count as inside
  // when deciding whether a press elsewhere closes it.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (
        !anchor?.contains(event.target as Node) &&
        !isInsideAnchoredMenu(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, anchor]);

  const total = t('dsp.latency.ms', {
    ms: formatLatencyMs(latency.frames, latency.rate),
  });
  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        className={`latency-readout${gameMode ? ' is-game' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={t('dsp.latency.hint')}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="latency-readout__name">{t('dsp.latency.label')}</span>
        <span className="latency-readout__value">{total}</span>
      </button>
      <AnchoredMenu
        anchor={anchor}
        isOpen={isOpen}
        className={`latency-readout-menu${gameMode ? ' is-game' : ''}`}
        role="dialog"
        ariaLabel={t('dsp.latency.title')}
        align="left"
      >
        {/* No game-mode badge here: the chip it hangs from says so, and the
            note under the figures says what it did. */}
        <p className="latency-readout-menu__title">{t('dsp.latency.title')}</p>
        {latency.parts.length > 0 ? (
          <ul className="latency-readout-menu__parts">
            {latency.parts.map((part) => (
              <li key={part.stage} className="latency-readout-menu__part">
                <span className="latency-readout-menu__stage">
                  {t(
                    isSharedLinear(part)
                      ? 'dsp.latency.stage.linear'
                      : STAGE_NAMES[part.stage],
                  )}
                  {part.active === false &&
                  part.frames > 0 &&
                  !isSharedLinear(part) ? (
                    <small className="latency-readout-menu__buffer">
                      {t('dsp.latency.buffer')}
                    </small>
                  ) : null}
                </span>
                {/* Its share of the whole, so the one stage worth changing
                    is the one that stands out before a number is read. */}
                <span
                  className="latency-readout-menu__share"
                  aria-hidden="true"
                >
                  {part.frames > 0 && latency.frames > 0 ? (
                    <span
                      style={{
                        width: `${Math.min(1, part.frames / latency.frames) * 100}%`,
                      }}
                    />
                  ) : null}
                </span>
                <span className="latency-readout-menu__ms">
                  {t('dsp.latency.ms', {
                    ms: formatLatencyMs(part.frames, latency.rate),
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : undefined}
        <p className="latency-readout-menu__total">
          <span>{t('dsp.latency.total')}</span>
          <span className="latency-readout-menu__ms">{total}</span>
        </p>
        <p className="latency-readout-menu__note">
          {t(gameMode ? 'dsp.latency.gameNote' : 'dsp.latency.note')}
        </p>
        {/* Why a filter can stand in the list at 0: it is on, and a filter
            that is off is not in the chain at all. */}
        <p className="latency-readout-menu__note">
          {t('dsp.latency.zeroNote')}
        </p>
      </AnchoredMenu>
    </>
  );
};

export default LatencyReadout;
