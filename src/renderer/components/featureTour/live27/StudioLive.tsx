/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { HelpStudioChat } from '../../../help/live/studioBench';
import { ScaleChoiceRows } from '../../../help/live/graphFigures';
import { GRAPH_FREQUENCY_RANGES } from '../../../graph/graphFrequencyRanges';
import { GRAPH_TILTS } from '../../../../common/graphAnalysis';
import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourMenuAt from './window/TourMenuAt';
import TourStudioKnobs from './window/TourStudioKnobs';
import TourStudioPage, { TourStudioWelcome } from './window/TourStudioPage';
import aurora from '../../../../../assets/tour/scene-aurora.jpg';
import neonCity from '../../../../../assets/tour/scene-neon-city.jpg';

/**
 * The simpler Studio, walked: the projects and the arrows between them, the
 * stage's plate with the graph's scale on it, and what is left to work
 * with - the chat beside the stage, and Tune and Code under it. The scale's
 * list is the graph's two rows as Help draws them (`ScaleChoiceRows`): the
 * real one writes the listener's graph settings.
 */
const SCALE = '.studio-stage-controls__button[aria-haspopup="menu"]';
const PLATE = '.studio-stage-controls';
const LIST = '.studio-scale-menu__list';
export const STUDIO_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: '.studio-bench__top' },
  {
    point: 1,
    seconds: 2.8,
    focus: '.studio-bench__top',
    spot: '.studio-projects-step--next',
    press: 'left',
  },
  { point: 2, seconds: 2.2, focus: PLATE, spot: SCALE, press: 'left' },
  {
    point: 2,
    seconds: 3.6,
    focus: `${PLATE}, ${LIST}`,
    spot: LIST,
  },
  { point: 3, seconds: 2.8, spot: '.studio-chat' },
  { point: 3, seconds: 3.2, spot: '.studio-work' },
];
const NEXT = 2;
const OPEN = 3;
/** The scale's list, open on the plate. */
export const STUDIO_STILL = OPEN;

export default function StudioLive({ shot }: IWalkDrawingProps) {
  const { t } = useTranslation();
  const isNext = shot >= NEXT;
  return (
    <TourStudioPage
      project={isNext ? 3 : 2}
      still={isNext ? aurora : neonCity}
      tab="tune"
      work={<TourStudioKnobs />}
      chat={
        <HelpStudioChat>
          <TourStudioWelcome project={isNext ? 3 : 2} />
        </HelpStudioChat>
      }
      over={
        shot === OPEN && (
          <TourMenuAt target={SCALE} at="under">
            <div className="graph-view-menu studio-scale-menu">
              <div
                className="graph-view-menu__list studio-scale-menu__list"
                role="menu"
              >
                <p className="studio-scale-menu__note">
                  {t('studio.scale.note')}
                </p>
                <ScaleChoiceRows
                  range={GRAPH_FREQUENCY_RANGES[0]}
                  tilt={GRAPH_TILTS[2]}
                />
              </div>
            </div>
          </TourMenuAt>
        )
      }
    />
  );
}
