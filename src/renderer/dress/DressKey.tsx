/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import { useTranslation } from '../utils/I18nContext';
import jade from '../../../assets/store/dress/knob-jade.png';
import marble from '../../../assets/store/dress/knob-marble.png';
import porcelain from '../../../assets/store/dress/knob-porcelain.png';
import silver from '../../../assets/store/dress/knob-silver.png';
import walnut from '../../../assets/store/dress/knob-walnut.png';
import { useDressView } from './dressView';
import { useDressKey } from './useDressKey';
import { useWeekKept } from './weekStore';
import { openDressHere, takeWindowNow } from './windowNow';
import '../styles/FluidWallpapersPointers.scss';

/** The knob nearest the words' far end, in the looks it goes through. */
const KNOBS = Object.entries({ jade, silver, marble });

/** A clothes hanger: what the key does, before a word is read. */
function Hanger() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" className="dress-key__hanger">
      <path d="M7 5.2a2 2 0 1 1 2.9 1.8c-.6.3-.9.8-.9 1.4v.4" />
      <path d="m9 8.8 6.4 3.7c1 .6.6 2-.5 2H3.1c-1.1 0-1.5-1.4-.5-2z" />
    </svg>
  );
}

/**
 * Three knobs side by side, apart and of one size (Ivan, 2026-12-21, of three
 * laid over one another: "no me gusta porque están overlap, no se ven bien").
 * The last changes look. It comes first here and stands at the far end
 * (`row-reverse`), so where the words leave less room it is the one kept.
 */
function Knobs() {
  return (
    <span className="dress-key__looks" aria-hidden="true">
      <span className="dress-key__knob">
        {KNOBS.map(([name, src]) => (
          <img key={name} src={src} alt="" draggable={false} />
        ))}
      </span>
      <img src={porcelain} alt="" draggable={false} />
      <img src={walnut} alt="" draggable={false} />
    </span>
  );
}

/**
 * "Dress your FluidEQ": the way into Plus's looks, in the head of the sound
 * panel, which was empty. Folded, the panel leaves a rail, and the key stands
 * upright in it.
 *
 * No fill of its own (Ivan, 2026-12-21: "no pongas el color completo, solo un
 * border llamativo"): a light runs round its edge in the colours the window
 * wears, and "pero sí pon el controlito", the little knob that changes look.
 */
export default function DressKey() {
  const { t } = useTranslation();
  const key = useDressKey();
  const kept = useWeekKept();
  const isOpen = useDressView() !== undefined;
  // Back on it once the panel it opened is closed, unless the focus has gone on.
  const keyRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (
      wasOpen.current &&
      !isOpen &&
      document.activeElement === document.body
    ) {
      keyRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = isOpen;
  }, [isOpen]);
  if (!key || isOpen) {
    return null;
  }
  let words = t('dress.title');
  if (key.says === 'recover') {
    words = t('dress.key.recover');
  } else if (key.says === 'week') {
    words = t('subscription.trial.daysLeft', { count: key.daysLeft });
  } else if (key.says === 'ending') {
    words =
      key.daysLeft > 1
        ? t('dress.key.ending', { count: key.daysLeft })
        : t('subscription.trial.lastDay');
  }
  // Their window's picture is asked for as the key is reached, so that it is
  // here by the press (`windowNow.ts`).
  const look = () => {
    takeWindowNow().catch(() => undefined);
  };
  return (
    <button
      ref={keyRef}
      type="button"
      className={`dress-key${key.says === 'week' ? ' is-calm' : ''}`}
      title={words}
      onPointerEnter={look}
      onFocus={look}
      onClick={() => {
        openDressHere().catch(() => undefined);
      }}
    >
      <Hanger />
      <span className="dress-key__words">{words}</span>
      {key.says === 'dress' && <Knobs />}
      {key.says === 'recover' && kept && (
        <img
          className="dress-key__window"
          src={kept.picture.picture}
          alt=""
          draggable={false}
        />
      )}
    </button>
  );
}
