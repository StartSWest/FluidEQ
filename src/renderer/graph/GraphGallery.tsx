/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState, type ReactNode } from 'react';
import SceneLookIcon from '../icons/SceneLookIcon';
import { useTranslation } from '../utils/I18nContext';
import { setChromeHeld } from '../utils/idleChrome';
import { isUnseenSceneVersion } from '../utils/seenSceneVersions';
import GalleryLookStill from './GalleryLookStill';
import LookPicker from './LookPicker';
import SceneLikeButton from './SceneLikeButton';
import { useLookGallery, type IGalleryEntry } from './lookGallery';
import useLookBarHost, { LookBarProvider } from './lookBar';
import { useLookThumbnail, type ILookThumbnailRef } from './lookThumbnails';
import '../styles/GraphGallery.scss';

/**
 * THE GRAPH'S LOOKS AS A GALLERY (Ivan, 2026-11-19: round 3's "I", "La escena
 * es una diapositiva"). The options used to be one row across the top of the
 * plot, over the picture for as long as they were out, in an ink that could
 * not be right over a scene bright in one place and dark in the next.
 *
 * Now nothing stands on the scene's middle. One reel runs along the plot's
 * foot: the look on the graph has its credit there, its name, who made it,
 * its like and where it stands in the walk, with the looks either side of it
 * pictured beside it, a press on either stepping to it; the switches that
 * belong to the look open from the credit under the pointer or the keyboard.
 * View and full screen keep the corner every page's row ends in
 * (`GraphGalleryKeys`). Each is a crystal (`scene-crystal`), with its ink
 * read from the picture behind it alone (`useSceneInk.ts`).
 *
 * All of it comes and goes with the rest of the chrome (`ViewBar`): the
 * strip it hangs from now spans the plot, its pieces placed in it.
 */

/** Dots in the credit's place mark; a longer walk is read as a share of it. */
const PLACE_DOTS = 5;

const ScenePicture = ({
  thumbnail,
  swatch,
  lookId,
  isAsleep,
}: {
  thumbnail: ILookThumbnailRef;
  swatch: readonly string[];
  lookId: string;
  /** With the chrome away nothing is asked for: nobody would see it. */
  isAsleep: boolean;
}) => {
  const [element, setElement] = useState<HTMLSpanElement | null>(null);
  const picture = useLookThumbnail(thumbnail, isAsleep ? null : element);
  return (
    <span ref={setElement} className="graph-gallery-picture">
      {picture.state === 'ready' ? (
        <img src={picture.url} alt="" draggable={false} />
      ) : (
        <SceneLookIcon
          className="graph-gallery-picture__glyph"
          swatch={swatch}
          lookId={lookId}
        />
      )}
    </span>
  );
};

const GalleryPicture = ({
  entry,
  isAsleep,
}: {
  entry: IGalleryEntry;
  isAsleep: boolean;
}) => {
  if (entry.thumbnail) {
    return (
      <ScenePicture
        thumbnail={entry.thumbnail}
        swatch={entry.swatch ?? []}
        lookId={entry.id}
        isAsleep={isAsleep}
      />
    );
  }
  // Its own picture per look, so a step puts each plate's new look up
  // fresh, with the still it already has (`GalleryLookStill`).
  return (
    <span className="graph-gallery-picture graph-gallery-picture--look">
      {entry.look && (
        <GalleryLookStill
          key={entry.look.id}
          look={entry.look}
          isAsleep={isAsleep}
        />
      )}
    </span>
  );
};

const STEP_PATHS = {
  previous: 'M10 3.5l-4 4.5 4 4.5',
  next: 'M6 3.5l4 4.5-4 4.5',
} as const;

const GalleryEdge = ({
  side,
  entry,
  isAsleep,
  onStep,
}: {
  side: 'previous' | 'next';
  entry: IGalleryEntry;
  isAsleep: boolean;
  onStep: (direction: 1 | -1) => void;
}) => {
  const { t } = useTranslation();
  const label = `${t(
    side === 'previous' ? 'graph.style.previous' : 'graph.style.next',
  )}: ${entry.name}`;
  return (
    <button
      type="button"
      className={`graph-gallery-edge graph-gallery-edge--${side}`}
      aria-label={label}
      title={`${label} (${side === 'previous' ? 'Ctrl+Space' : 'Space'})`}
      onClick={() => onStep(side === 'previous' ? -1 : 1)}
    >
      <GalleryPicture entry={entry} isAsleep={isAsleep} />
      <span className="graph-gallery-edge__step" aria-hidden>
        <svg viewBox="0 0 16 16">
          <path d={STEP_PATHS[side]} />
        </svg>
      </span>
    </button>
  );
};

/** Which of `dots` stands for place `index` of `count`. */
const dotForPlace = (index: number, count: number, dots: number) =>
  dots === count ? index : Math.round((index / (count - 1)) * (dots - 1));

interface IGraphGalleryProps {
  /** The selection, not the resolved look: a draft's id is in no list. */
  selectedLookId: string;
  /** Away with the rest of the chrome. */
  isIdle: boolean;
  onStep: (direction: 1 | -1) => void;
  onChoose: (lookId: string) => void;
  /** The switches that belong to the look, shown beside its credit. */
  tools: ReactNode;
}

const GraphGallery = ({
  selectedLookId,
  isIdle,
  onStep,
  onChoose,
  tools,
}: IGraphGalleryProps) => {
  const { t } = useTranslation();
  const { previous, current, next, index, count } =
    useLookGallery(selectedLookId);
  const dots = Math.min(PLACE_DOTS, count);
  const here = dotForPlace(index, count, dots);
  const place = t('graph.gallery.place', { index: index + 1, count });
  const {
    setBar,
    galleryMenu,
    lookBar,
    barClass,
    barStyle,
    isOpen,
    setSettled,
  } = useLookBarHost();

  // One panel with its menus, so it never fades from beside an open one.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    setChromeHeld(true, 'look-bar');
    return () => setChromeHeld(false, 'look-bar');
  }, [isOpen]);

  return (
    // One reel along the plot's foot: the look before, this look's credit,
    // the look after. The neighbours stood at the plot's sides first, and
    // there they lay over the dB scales, which have the margins to
    // themselves (session 0's review, 2026-11-19).
    <div
      ref={setBar}
      className={`graph-gallery-reel${barClass}`}
      style={barStyle}
      onTransitionEnd={(event) => {
        if (
          isOpen &&
          event.target === event.currentTarget &&
          event.propertyName === 'width'
        ) {
          setSettled(true);
        }
      }}
    >
      {previous && (
        <GalleryEdge
          side="previous"
          entry={previous}
          isAsleep={isIdle}
          onStep={onStep}
        />
      )}
      <div
        className="graph-gallery-credit"
        role="group"
        aria-label={t('graph.picker.label')}
      >
        <span className="graph-gallery-credit__head">
          {/* The credit's picture and name are the picker's trigger: the
              list of every look opens from the name of the one on show. */}
          <LookPicker
            value={selectedLookId}
            // Never shut, the wave off included: choosing or stepping is how
            // a look comes back on (`chooseGraphLook`; Ivan, 2026-12-15: "I
            // can't even choose a viz").
            disabled={false}
            onChoose={onChoose}
            host={galleryMenu}
            trigger={
              current ? (
                <>
                  <GalleryPicture entry={current} isAsleep={isIdle} />
                  <span className="graph-gallery-credit__who">
                    <span className="graph-gallery-credit__name">
                      {/* Its own box, so a name longer than the credit's
                          fixed width ends in an ellipsis, said whole on
                          hover. */}
                      <span
                        className="graph-gallery-credit__name-text"
                        title={current.name}
                      >
                        {current.name}
                      </span>
                      {isUnseenSceneVersion(current.id, current.version) && (
                        <span
                          className="look-picker__dot"
                          role="img"
                          aria-label={t('graph.version.dot')}
                          title={t('graph.version.dot')}
                        />
                      )}
                    </span>
                    <span className="graph-gallery-credit__byline">
                      {current.byline}
                    </span>
                  </span>
                </>
              ) : undefined
            }
            triggerClassName={
              current ? 'graph-gallery-credit__title' : undefined
            }
            triggerTitle={current ? t('graph.picker.label') : undefined}
          />
          {/* A scene's heart, FluidEQ's own or a member's, keyed on the scene
              so a count never carries over from the last one. */}
          {current?.liked && (
            <SceneLikeButton key={current.id} scene={current.liked} />
          )}
          {/* Always there while there is a walk, so the bar keeps its width:
              a look set aside out of the walk lights no dot and says no
              place. */}
          {dots > 1 && (
            <span
              className="graph-gallery-credit__place"
              role={index >= 0 ? 'img' : undefined}
              aria-label={index >= 0 ? place : undefined}
              aria-hidden={index >= 0 ? undefined : true}
              title={index >= 0 ? place : undefined}
            >
              {Array.from({ length: dots }, (_, dot) => {
                // Out of the walk, the long dot stays, unlit, keeping the
                // dots' width.
                if (index < 0) {
                  return (
                    <i
                      key={dot}
                      className={dot === 0 ? 'is-here is-unlit' : undefined}
                    />
                  );
                }
                return (
                  <i
                    key={dot}
                    className={dot === here ? 'is-here' : undefined}
                  />
                );
              })}
            </span>
          )}
        </span>
        <span className="graph-gallery-credit__tools">
          <span className="graph-gallery-credit__tools-row">
            <LookBarProvider value={lookBar}>{tools}</LookBarProvider>
          </span>
        </span>
      </div>
      {next && (
        <GalleryEdge
          side="next"
          entry={next}
          isAsleep={isIdle}
          onStep={onStep}
        />
      )}
    </div>
  );
};

/** View and full screen, in the corner every page's row ends in. */
export const GraphGalleryKeys = ({ children }: { children: ReactNode }) => (
  <span className="graph-gallery-keys">{children}</span>
);

export default GraphGallery;
