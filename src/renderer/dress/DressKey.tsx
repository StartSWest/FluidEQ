/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';
import jade from '../../../assets/store/dress/jade.jpg';
import marble from '../../../assets/store/dress/marble.jpg';
import porcelainKnob from '../../../assets/store/dress/porcelain-knob.jpg';
import synthwave from '../../../assets/store/dress/synthwave.jpg';
import walnut from '../../../assets/store/dress/walnut.jpg';
import walnutKnob from '../../../assets/store/dress/walnut-knob.jpg';
import { openDress, useDressView } from './dressView';
import { useDressKey, type TDressKey } from './useDressKey';
import { askWeekOver, useWeekKept } from './weekStore';
import '../styles/FluidWallpapersPointers.scss';

/** The knob in front, in the looks it goes through (`DressKey.scss`). */
const KNOBS = [walnut, jade, synthwave, marble];

/** A clothes hanger: what the key does, before a word is read. */
function Hanger() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true" className="dress-key__hanger">
      <path d="M7 5.2a2 2 0 1 1 2.9 1.8c-.6.3-.9.8-.9 1.4v.4" />
      <path d="m9 8.8 6.4 3.7c1 .6.6 2-.5 2H3.1c-1.1 0-1.5-1.4-.5-2z" />
    </svg>
  );
}

/** Two small looks behind, and in front the knob itself, dressed in turn. */
function Knobs() {
  return (
    <span className="dress-key__looks" aria-hidden="true">
      <img src={walnutKnob} alt="" draggable={false} />
      <img src={porcelainKnob} alt="" draggable={false} />
      <span className="dress-key__knob">
        {KNOBS.map((src) => (
          <img key={src} src={src} alt="" draggable={false} />
        ))}
      </span>
    </span>
  );
}

const press = (key: TDressKey) => {
  if (key.says === 'recover') {
    askWeekOver(true);
  } else {
    openDress({ step: key.says === 'ending' ? 'ending' : 'shelf' });
  }
};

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
  if (!key || isOpen) {
    return null;
  }
  let words = t('dress.title');
  if (key.says === 'recover') {
    words = t('dress.key.recover');
  } else if (key.says === 'ending') {
    words =
      key.daysLeft > 1
        ? t('dress.key.ending', { count: key.daysLeft })
        : t('subscription.trial.lastDay');
  }
  return (
    <button
      type="button"
      className="dress-key"
      title={words}
      onClick={() => press(key)}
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
