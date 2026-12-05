/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from '../../../common/i18n';
import { useTranslation } from '../../utils/I18nContext';
import SceneControlsVisual from './SceneControlsVisual';
import ShowcaseSlide from './ShowcaseSlide';
import StudioAiVisual from './StudioAiVisual';
import StudioAnimationsVisual from './StudioAnimationsVisual';
import StudioPicturesVisual from './StudioPicturesVisual';
import StudioStageVisual from './StudioStageVisual';
import type { ISlideActions } from './slides';

/**
 * What 2.4 announces, and most of it is the Studio (Ivan, 2026-11-09: "whats
 * new very big the new studio capability and all that is posible to do with
 * it"): its animations, made and checked in its chat, the pictures there, its
 * stage, its AI and what a scene can hand the member to tune, with the rest
 * of the release listed under that last one. The visualizers' camera had a
 * slide of its own after it, drawn on two desktops; it went with desktop
 * backgrounds (2026-12-04), and the list moved up to the slide before it.
 * Every picture is drawn from the Studio's own parts and the app's own
 * scenes.
 */
interface ISlideProps {
  actions: ISlideActions;
}

export function AnimationsSlide({ actions }: ISlideProps) {
  return (
    <ShowcaseSlide
      prefix="tour.animations"
      onOpen={() => actions.openTab('community')}
      visual={<StudioAnimationsVisual />}
    />
  );
}

export function PicturesSlide({ actions }: ISlideProps) {
  return (
    <ShowcaseSlide
      prefix="tour.pictures"
      onOpen={() => actions.openTab('community')}
      visual={<StudioPicturesVisual />}
    />
  );
}

export function StageSlide({ actions }: ISlideProps) {
  return (
    <ShowcaseSlide
      prefix="tour.stage"
      onOpen={() => actions.openTab('community')}
      visual={<StudioStageVisual />}
    />
  );
}

export function StudioAiSlide({ actions }: ISlideProps) {
  return (
    <ShowcaseSlide
      prefix="tour.ai"
      onOpen={() => actions.openTab('community')}
      visual={<StudioAiVisual />}
    />
  );
}

/**
 * The rest of 2.4's visualizers, under its last slide. Its sound and the
 * app's own news stand under the sound's slide (`release24Sound.tsx`): this
 * one is in the Visualizers' What's New, which a listener never sees.
 */
const ALSO: readonly TranslationKey[] = [
  'tour.v24.graphSettings',
  'tour.v24.colourful',
  'tour.v24.gallery',
  'tour.v24.credits',
];

export function SceneControlsSlide({ actions }: ISlideProps) {
  const { t } = useTranslation();
  return (
    <div className="tour-release24">
      <ShowcaseSlide
        prefix="tour.controls"
        onOpen={() => actions.openTab('community')}
        visual={<SceneControlsVisual />}
      />
      <section
        className="tour-slide__how dialog-frame__group tour-release24__also"
        aria-labelledby="tour-release24-also"
      >
        <h4 className="tour-slide__how-title" id="tour-release24-also">
          {t('tour.v24.also')}
        </h4>
        <ul className="tour-showcase__points">
          {ALSO.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
