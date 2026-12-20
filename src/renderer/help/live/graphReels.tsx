/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import type { GraphStyle } from 'common/graphStyles';
import LookIcon from '../../icons/LookIcon';
import PaletteIcon from '../../icons/PaletteIcon';
import { useTranslation } from '../../utils/I18nContext';
import aurora from '../../../../assets/tour/scene-aurora.jpg';
import bloom from '../../../../assets/tour/scene-bloom.jpg';
import neonCity from '../../../../assets/tour/scene-neon-city.jpg';

/**
 * The reel along the plot's foot for a picture of the graph, on a style and
 * on a scene: the look's credit and its switches between the looks either
 * side of it, their markup class for class (`GraphGallery`,
 * `LightingToggle`, `SceneLikeButton`). The real one walks the reader's own
 * looks and scenes.
 */

/** A standard look's picture in the reel, as `GalleryPicture` draws one. */
const LookPicture = ({ look }: { look: GraphStyle }) => (
  <span className="graph-gallery-picture graph-gallery-picture--look">
    <LookIcon
      className="graph-gallery-picture__glyph"
      style={look}
      palette="auto"
    />
  </span>
);

/** A scene's picture in the reel: its still. */
const ScenePicture = ({ src }: { src: string }) => (
  <span className="graph-gallery-picture">
    <img src={src} alt="" draggable={false} />
  </span>
);

const STEP_PATHS = {
  previous: 'M10 3.5l-4 4.5 4 4.5',
  next: 'M6 3.5l4 4.5-4 4.5',
} as const;

const Edge = ({
  side,
  picture,
  name,
}: {
  side: 'previous' | 'next';
  picture: ReactNode;
  name: string;
}) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={`graph-gallery-edge graph-gallery-edge--${side}`}
      aria-label={`${t(
        side === 'previous' ? 'graph.style.previous' : 'graph.style.next',
      )}: ${name}`}
    >
      {picture}
      <span className="graph-gallery-edge__step" aria-hidden>
        <svg viewBox="0 0 16 16">
          <path d={STEP_PATHS[side]} />
        </svg>
      </span>
    </button>
  );
};

const GridToggle = () => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="graph-look-step graph-look-step--toggle"
      aria-pressed
      aria-label={t('graph.hide', { item: t('graph.item.grid') })}
    >
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11" />
      </svg>
    </button>
  );
};

/**
 * View and full screen, after the grid's switch, as `GraphViewMenu`'s
 * trigger and `FullScreenKey` stand in the app's bar.
 */
const ViewKeys = () => {
  const { t } = useTranslation();
  return (
    <span className="graph-gallery-credit__view">
      <div className="graph-view-menu">
        <button type="button" className="graph-solo" aria-haspopup="menu">
          {t('graph.view.normal')}
          <svg className="arrow" viewBox="0 0 10 6" aria-hidden>
            <path d="M1 1l4 4 4-4" />
          </svg>
        </button>
      </div>
      <button
        type="button"
        className="view-bar__icon"
        aria-label={t('graph.view.fullscreen')}
      >
        <svg className="view-bar__glyph" viewBox="0 0 24 24" aria-hidden>
          <path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5" />
        </svg>
      </button>
    </span>
  );
};

const EditHint = () => {
  const { t } = useTranslation();
  return (
    <span
      className="graph-edit-hint-mark"
      role="img"
      aria-label={t('graph.editHint')}
    >
      ?
    </span>
  );
};

/** The credit: the look's picture, name and maker, its place in the walk. */
const Credit = ({
  picture,
  name,
  byline,
  extra,
  tools,
}: {
  picture: ReactNode;
  name: string;
  byline: string;
  extra?: ReactNode;
  tools: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div className="graph-gallery-credit" role="group">
      <span className="graph-gallery-credit__head">
        <div className="dropdown look-picker">
          <button
            type="button"
            className="graph-gallery-credit__title"
            aria-haspopup="dialog"
            aria-label={t('graph.picker.label')}
          >
            {picture}
            <span className="graph-gallery-credit__who">
              <span className="graph-gallery-credit__name">
                <span className="graph-gallery-credit__name-text">{name}</span>
              </span>
              <span className="graph-gallery-credit__byline">{byline}</span>
            </span>
          </button>
        </div>
        {extra}
        <span className="graph-gallery-credit__place" role="img">
          <i />
          <i className="is-here" />
          <i />
          <i />
          <i />
        </span>
      </span>
      <span className="graph-gallery-credit__tools">
        <span className="graph-gallery-credit__tools-row">{tools}</span>
      </span>
    </div>
  );
};

/** The reel on a standard style, the Analyzer unless told, between Horizon
 * and Before & after. `isEditing` is its editor open. */
export const StyleReel = ({
  look = 'analyzer',
  isEditing = false,
}: {
  look?: 'analyzer' | 'neonbars';
  isEditing?: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <div className="graph-gallery-reel">
      <Edge
        side="previous"
        picture={<LookPicture look="horizon" />}
        name={t('graph.styleName.horizon')}
      />
      <Credit
        picture={<LookPicture look={look} />}
        name={t(`graph.styleName.${look}`)}
        byline={t(
          look === 'analyzer' ? 'graph.family.analysis' : 'graph.family.bars',
        )}
        tools={
          <>
            <button
              type="button"
              className="graph-look-step graph-look-step--toggle"
              aria-pressed
              aria-label={`${t('look.palette.cycle')}: ${t('look.palette.auto')}`}
            >
              <PaletteIcon palette="auto" />
            </button>
            <button
              type="button"
              className={`graph-solo${isEditing ? ' is-on' : ''}`}
              aria-pressed={isEditing}
              data-tour="edit-look"
            >
              {t('graph.design.edit')}
            </button>
            <GridToggle />
            <ViewKeys />
            <EditHint />
          </>
        }
      />
      <Edge
        side="next"
        picture={<LookPicture look="compare" />}
        name={t('graph.styleName.compare')}
      />
    </div>
  );
};

/** The heart `SceneLikeButton` draws. */
const Heart = () => (
  <svg className="graph-like__heart" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M8 13.6S2.2 10 2.2 6.1A2.9 2.9 0 0 1 8 4.6a2.9 2.9 0 0 1 5.8 1.5C13.8 10 8 13.6 8 13.6z" />
  </svg>
);

/** The reel on a scene: Aurora, between Bloom and Neon City, or Neon City
 * after it. `isEditing` is the scene's panel open. */
export const SceneReel = ({
  scene = 'aurora',
  isEditing = false,
}: {
  scene?: 'aurora' | 'city';
  isEditing?: boolean;
}) => {
  const { t } = useTranslation();
  const isCity = scene === 'city';
  const name = t(
    isCity ? 'help.graph.sampleSceneNext' : 'help.graph.sampleScene',
  );
  return (
    <div className="graph-gallery-reel">
      <Edge
        side="previous"
        picture={<ScenePicture src={isCity ? aurora : bloom} />}
        name={t(
          isCity ? 'help.graph.sampleScene' : 'help.graph.sampleScenePrevious',
        )}
      />
      <Credit
        picture={<ScenePicture src={isCity ? neonCity : aurora} />}
        name={name}
        byline={
          isCity
            ? t('account.plus.eyebrow')
            : t('graph.member.by', { name: t('help.graph.sampleMaker') })
        }
        extra={
          <button
            type="button"
            className="graph-solo graph-like"
            aria-pressed={false}
            aria-label={t('graph.member.like', { name })}
          >
            <Heart />
            128
          </button>
        }
        tools={
          <>
            <button
              type="button"
              className={`graph-solo${isEditing ? ' is-on' : ''}`}
              data-tour="edit-look"
            >
              {t('graph.design.edit')}
            </button>
            <button
              type="button"
              className="graph-look-step graph-look-step--toggle graph-lighting is-live"
              aria-pressed
              aria-label={t('lighting.graph.on')}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <rect x="2.5" y="8" width="11" height="6" rx="1.6" />
                <path d="M6 11h4" />
                <path d="M8 2v2.4M3.6 3.6l1.6 1.6M12.4 3.6l-1.6 1.6" />
              </svg>
            </button>
            <GridToggle />
            <ViewKeys />
            <EditHint />
          </>
        }
      />
      <Edge
        side="next"
        picture={<ScenePicture src={isCity ? bloom : neonCity} />}
        name={t(
          isCity
            ? 'help.graph.sampleScenePrevious'
            : 'help.graph.sampleSceneNext',
        )}
      />
    </div>
  );
};
