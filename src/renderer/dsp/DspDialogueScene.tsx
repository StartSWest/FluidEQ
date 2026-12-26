/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import type { IDialogueSettings } from '../../common/dsp/dialogueStage';
import { dialogueHeadroomDb } from '../../common/dsp/dialogueStage';
import { useTranslation } from '../utils/I18nContext';
import {
  DIALOGUE_SCENE_STEPS,
  dialogueScene,
  IDialogueSceneStep,
} from './dialogueScene';

interface IDspDialogueSceneProps {
  dialogue: IDialogueSettings;
}

/** The picture's own coordinates: a minute across, ±20 dB about the voices. */
const WIDTH = 600;
const HEIGHT = 160;
const TOP_DB = 20;
const BOTTOM_DB = -20;

const xAt = (step: number) => (step / DIALOGUE_SCENE_STEPS) * WIDTH;
const yAt = (db: number) =>
  ((TOP_DB - Math.min(TOP_DB, Math.max(BOTTOM_DB, db))) /
    (TOP_DB - BOTTOM_DB)) *
  HEIGHT;
/** Where a level stands, as a share of the picture's height, for the labels. */
const topShare = (db: number) => `${(yAt(db) / HEIGHT) * 100}%`;

const line = (
  steps: IDialogueSceneStep[],
  read: (s: IDialogueSceneStep) => number,
) =>
  steps
    .map(
      (step, at) =>
        `${at === 0 ? 'M' : 'L'}${xAt(at).toFixed(1)} ${yAt(read(step)).toFixed(1)}`,
    )
    .join(' ');

/** The ground under a line, down to the picture's floor. */
const ground = (path: string) => `${path} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`;

/** What was taken away: from the mixed line back along the heard one. */
const between = (steps: IDialogueSceneStep[]) => {
  const top = line(steps, (s) => s.mixed);
  const back = steps
    .map((step, at) => ({ at, y: yAt(step.heard) }))
    .reverse()
    .map(({ at, y }) => `L${xAt(at).toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  return `${top} ${back} Z`;
};

/** Each line a voice speaks, as runs of steps. */
const lines = (steps: IDialogueSceneStep[]) => {
  const runs: [number, number][] = [];
  steps.forEach((step, at) => {
    if (!step.speaking) {
      return;
    }
    const last = runs[runs.length - 1];
    if (last && last[1] === at - 1) {
      last[1] = at;
    } else {
      runs.push([at, at]);
    }
  });
  return runs;
};

/**
 * Dialogue's picture: a minute of a film with its voices, its score and two
 * blasts, as mixed and as the dials play it (`dialogueScene.ts`). The voices
 * are the line it is all measured against; the dashed line is the most the
 * loud moments may stand over them; what is taken away is drawn as the
 * lighter band between the two outlines. It follows the dials as they turn.
 */
const DspDialogueScene = ({ dialogue }: IDspDialogueSceneProps) => {
  const { t } = useTranslation();
  const steps = useMemo(
    () =>
      dialogueScene(
        dialogue.clarity,
        dialogue.guard,
        dialogue.ai,
        dialogue.enabled,
      ),
    [dialogue.clarity, dialogue.guard, dialogue.ai, dialogue.enabled],
  );
  const headroom = dialogueHeadroomDb(dialogue.guard);
  const heard = line(steps, (s) => s.heard);
  const ceiling = Math.min(TOP_DB, headroom);

  return (
    <figure
      className={`dsp-dialogue-scene${dialogue.enabled ? '' : ' is-off'}`}
      aria-label={t('dsp.dialogue.picture')}
    >
      <div className="dsp-dialogue-scene__plot">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[-12, 12].map((db) => (
            <line
              key={db}
              className="dsp-dialogue-scene__grid"
              x1={0}
              x2={WIDTH}
              y1={yAt(db)}
              y2={yAt(db)}
            />
          ))}
          <path className="dsp-dialogue-scene__heard" d={ground(heard)} />
          <path className="dsp-dialogue-scene__taken" d={between(steps)} />
          <path
            className="dsp-dialogue-scene__mixed"
            d={line(steps, (s) => s.mixed)}
          />
          <path className="dsp-dialogue-scene__edge" d={heard} />
          {dialogue.enabled ? (
            <line
              className="dsp-dialogue-scene__ceiling"
              x1={0}
              x2={WIDTH}
              y1={yAt(ceiling)}
              y2={yAt(ceiling)}
            />
          ) : null}
          <line
            className="dsp-dialogue-scene__level"
            x1={0}
            x2={WIDTH}
            y1={yAt(0)}
            y2={yAt(0)}
          />
          {lines(steps).map(([from, to]) => (
            <line
              key={from}
              className="dsp-dialogue-scene__voice"
              x1={xAt(from)}
              x2={xAt(to)}
              y1={yAt(0)}
              y2={yAt(0)}
            />
          ))}
        </svg>
        <span
          className="dsp-dialogue-scene__tag is-voice"
          style={{ top: topShare(0) }}
        >
          {t('dsp.dialogue.voices')}
        </span>
        <span
          className={`dsp-dialogue-scene__tag is-ceiling${
            dialogue.enabled ? '' : ' is-hidden'
          }`}
          style={{ top: topShare(ceiling) }}
        >
          {t('dsp.dialogue.ceiling', { db: headroom.toFixed(1) })}
        </span>
      </div>
      <figcaption className="dsp-dialogue-scene__legend">
        <span className="dsp-dialogue-scene__key is-voice">
          {t('dsp.dialogue.voices')}
        </span>
        <span className="dsp-dialogue-scene__key is-mixed">
          {t('dsp.dialogue.asMixed')}
        </span>
        <span className="dsp-dialogue-scene__key is-heard">
          {t('dsp.dialogue.asHeard')}
        </span>
      </figcaption>
    </figure>
  );
};

export default DspDialogueScene;
