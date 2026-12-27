/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useRef } from 'react';
import { createPortal } from 'react-dom';
import { PRODUCT_NAME } from 'common/branding';
import { OUT_OF_SIGHT_CHOICES, OUT_OF_SIGHT_PLAYERS } from 'common/outOfSight';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { setOutOfSight, useOutOfSight } from '../utils/outOfSight';
import DialogFrame from './DialogFrame';
import '../styles/OutOfSight.scss';

/**
 * "Out of sight", from the main menu: what a video and a Karaoke song do when
 * the window is put away (`common/outOfSight.ts`). What was answered on the
 * desktop is marked here, and here is where it is changed.
 *
 * The first row cannot be switched, and is there to be read: the system's
 * sound and the Library are not part of the question, whatever is chosen
 * under them.
 */

/** Each player by its tab's own name, and why it is asked about. */
const PLAYER_WORDS = {
  video: { name: 'tabs.media', why: 'outOfSight.video.why' },
  karaoke: { name: 'tabs.karaoke', why: 'outOfSight.karaoke.why' },
} as const;

const CHOICE_WORDS = {
  ask: 'outOfSight.ask',
  keep: 'outOfSight.keep',
  free: 'outOfSight.free',
} as const;

const OutOfSightDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation();
  const choices = useOutOfSight();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape reads whichever `onClose` is current, and focus is placed once.
  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  });
  useEffect(() => {
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => closeOnEscape(event);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return createPortal(
    <div
      className="about-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        className="out-of-sight"
        icon={<MenuIcon name="away" />}
        eyebrow={t('outOfSight.menu')}
        title={t('outOfSight.title', { product: PRODUCT_NAME })}
        titleId="out-of-sight-title"
        aria-labelledby="out-of-sight-title-eyebrow out-of-sight-title"
        description={t('outOfSight.foot', { product: PRODUCT_NAME })}
        onClose={onClose}
        closeLabel={t('support.close')}
        closeRef={closeRef}
      >
        <div className="out-of-sight__rows">
          <div className="out-of-sight__row">
            <div className="out-of-sight__what">
              <b>{t('outOfSight.system.name')}</b>
              <span>{t('outOfSight.system.why')}</span>
            </div>
            <span className="out-of-sight__always">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8.5l3.2 3.2L13 4.8" />
              </svg>
              {t('outOfSight.always')}
            </span>
          </div>
          {OUT_OF_SIGHT_PLAYERS.map((player) => {
            const words = PLAYER_WORDS[player];
            const nameId = `out-of-sight-${player}`;
            return (
              <div className="out-of-sight__row" key={player}>
                <div className="out-of-sight__what">
                  <b id={nameId}>{t(words.name)}</b>
                  <span>{t(words.why)}</span>
                </div>
                <div
                  className="segmented out-of-sight__choice"
                  role="group"
                  aria-labelledby={nameId}
                >
                  {OUT_OF_SIGHT_CHOICES.map((choice) => {
                    const isChosen = choices[player] === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        className={`segmented__option${isChosen ? ' is-selected' : ''}`}
                        aria-pressed={isChosen}
                        onClick={() => setOutOfSight(player, choice)}
                      >
                        {t(CHOICE_WORDS[choice])}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </DialogFrame>
    </div>,
    document.body,
  );
};

export default OutOfSightDialog;
