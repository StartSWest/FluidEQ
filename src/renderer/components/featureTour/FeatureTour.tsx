/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { TTourPart } from 'common/featureTour';
import { getSupportMethods, SUPPORT_CONFIG } from 'common/support';
import { requestHelpGuide } from '../../help/helpGuideRequests';
import { requestOutOfSight } from '../outOfSightRequests';
import { setWindowMode } from '../../player/windowModeStore';
import holdFocusReturn from '../../utils/focusReturn';
import { useTranslation } from '../../utils/I18nContext';
import { moveTabStop } from '../../utils/useModalKeys';
import MenuIcon from '../../icons/MenuIcon';
import DialogFrame from '../DialogFrame';
import {
  slidesOfPart,
  type ISlideActions,
  type ITourSlide,
  type TTourTab,
} from './slides';
import SLIDE_BODIES from './slideBodies';
import {
  GET_PLUS_SLIDE,
  PLUS_TAB_SLIDE,
  useGetPlusOffered,
} from './getPlusOffer';
import '../../styles/FeatureTour.scss';

interface IFeatureTourProps {
  version: string;
  /** Every slide; the dialog shows the one What's New it is asked for. */
  slides: ITourSlide[];
  /**
   * The sound's What's New, which opens after an update, or the
   * Visualizers tab's own, which opens only when it is asked for there.
   */
  part?: TTourPart;
  /** Whether "don't show again" was ticked when the panel was closed. */
  onClose: (dontShowAgain: boolean) => void;
  /** Opens the changelog on top of this panel. */
  onShowReleaseNotes: () => void;
  /** Closes the tour and lands on that tab. */
  onOpenTab: (tab: TTourTab) => void;
  /**
   * True while the changelog is open on top. Escape and the backdrop then
   * belong to the panel above; without this one Escape closed both.
   */
  isCovered: boolean;
}

/**
 * The feature tour: two thirds of the window, one big slide per new thing.
 *
 * The changelog dialog lists everything a version changed; this panel is for
 * the two or three things worth a picture. The frame's rail names them under
 * the tour's own title, the stage on the right shows the current one, and the
 * footer carries the tick that decides whether the panel comes back on the
 * next launch.
 */
export default function FeatureTour({
  version,
  slides: allSlides,
  part = 'sound',
  onClose,
  onShowReleaseNotes,
  onOpenTab,
  isCovered,
}: IFeatureTourProps) {
  const { t } = useTranslation();
  const hasCoffee = getSupportMethods().includes('coffee');
  const plusOffered = useGetPlusOffered();
  const slides = useMemo(
    () =>
      slidesOfPart(allSlides, part).filter(
        (slide) =>
          (slide.id !== GET_PLUS_SLIDE || plusOffered) &&
          (slide.id !== PLUS_TAB_SLIDE || !plusOffered),
      ),
    [allSlides, part, plusOffered],
  );
  const isVisuals = part === 'visuals';
  const [index, setIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const isLast = index === slides.length - 1;
  // Focus lands on the primary button: Enter walks the slides and closes at
  // the end, without hunting for anything.
  const primaryRef = useRef<HTMLButtonElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);

  const close = useCallback(
    () => onClose(dontShowAgain),
    [onClose, dontShowAgain],
  );

  const goNext = useCallback(() => {
    if (isLast) {
      close();
    } else {
      setIndex((current) => Math.min(current + 1, slides.length - 1));
    }
  }, [close, isLast, slides.length]);

  const goBack = useCallback(() => {
    setIndex((current) => Math.max(current - 1, 0));
  }, []);

  useEffect(() => {
    const giveFocusBack = holdFocusReturn();
    primaryRef.current?.focus();
    return giveFocusBack;
  }, []);

  // The entry on stage stays in sight in the list while Next and Back walk
  // past the ones showing — fifteen entries do not fit in either the rail's
  // column or the row the list becomes in a narrow window. Only the list
  // scrolls: `scrollIntoView` is free to scroll the rail around it as well.
  const railRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const rail = railRef.current;
    const item = rail?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!rail || !item) {
      return;
    }
    const style = getComputedStyle(rail);
    const inset = {
      top: parseFloat(style.paddingTop),
      bottom: parseFloat(style.paddingBottom),
      left: parseFloat(style.paddingLeft),
      right: parseFloat(style.paddingRight),
    };
    const outer = rail.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    if (box.top < outer.top + inset.top) {
      rail.scrollTop -= outer.top + inset.top - box.top;
    } else if (box.bottom > outer.bottom - inset.bottom) {
      rail.scrollTop += box.bottom - (outer.bottom - inset.bottom);
    }
    if (box.left < outer.left + inset.left) {
      rail.scrollLeft -= outer.left + inset.left - box.left;
    } else if (box.right > outer.right - inset.right) {
      rail.scrollLeft += box.right - (outer.right - inset.right);
    }
  }, [index]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isCovered) {
        return;
      }
      if (event.key === 'Escape') {
        close();
      } else if (event.key === 'ArrowRight' && !isLast) {
        goNext();
      } else if (event.key === 'ArrowLeft') {
        goBack();
      } else if (event.key === 'Tab') {
        moveTabStop(surfaceRef.current, event);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close, goNext, goBack, isLast, isCovered]);

  // Leaving for somewhere a slide sent you is not being done with the tour:
  // it closes as if the tick were off, the way `onOpenTab` treats a tab.
  const actions = useMemo<ISlideActions>(
    () => ({
      openTab: onOpenTab,
      openPlayer: () => {
        onClose(false);
        setWindowMode('player').catch(() => undefined);
      },
      openGuide: () => {
        onClose(false);
        requestHelpGuide();
      },
      openOutOfSight: () => {
        onClose(false);
        requestOutOfSight();
      },
      showSlide: (id: string) => {
        const at = slides.findIndex((entry) => entry.id === id);
        if (at >= 0) {
          setIndex(at);
        }
      },
    }),
    [onOpenTab, onClose, slides],
  );

  const slide = slides[index];
  const Body = SLIDE_BODIES[slide.id];

  return (
    <div
      className="feature-tour-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isCovered) {
          close();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="feature-tour"
        icon={<MenuIcon name="gift" />}
        eyebrow={t('tour.eyebrow')}
        title={t(isVisuals ? 'tour.visualsTitle' : 'tour.title')}
        titleId="feature-tour-title"
        badge={<span className="dialog-frame__badge">v{version}</span>}
        closeLabel={t('tour.close')}
        onClose={close}
        rail={
          <>
            <nav
              ref={railRef}
              className="feature-tour__rail"
              aria-label={t('tour.rail')}
            >
              {slides.map((entry, entryIndex) => {
                // A heading above the first entry of each group: every
                // release still shown as new under its own number, newest
                // first, then what has been here all along.
                const startsGroup =
                  entryIndex === 0 ||
                  entry.release !== slides[entryIndex - 1].release;
                let heading: string | null = null;
                if (startsGroup) {
                  heading = entry.release
                    ? t('tour.rail.newIn', { version: entry.release })
                    : t(
                        isVisuals
                          ? 'tour.rail.alwaysVisuals'
                          : 'tour.rail.always',
                      );
                }
                return (
                  <Fragment key={entry.id}>
                    {heading && (
                      <span className="feature-tour__rail-heading">
                        {heading}
                      </span>
                    )}
                    <button
                      type="button"
                      className={`feature-tour__rail-item${
                        entryIndex === index ? ' is-active' : ''
                      }`}
                      aria-current={entryIndex === index ? 'step' : undefined}
                      onClick={() => setIndex(entryIndex)}
                    >
                      <span className="feature-tour__rail-number">
                        {entryIndex + 1}
                      </span>
                      <span className="feature-tour__rail-text">
                        <span className="feature-tour__rail-title">
                          {t(entry.titleKey)}
                          {entry.release && (
                            <span className="feature-tour__rail-new">
                              {t('tour.newBadge')}
                            </span>
                          )}
                        </span>
                        <span className="feature-tour__rail-subtitle">
                          {t(entry.subtitleKey)}
                        </span>
                      </span>
                    </button>
                  </Fragment>
                );
              })}
            </nav>
            {/* At the rail's foot, under the list it closes: an ask, not a
                step of the tour, so it keeps out of the buttons' way. */}
            {hasCoffee && (
              <a
                className="feature-tour__contribute"
                href={SUPPORT_CONFIG.coffeeUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                <MenuIcon name="support" />
                {t('tour.contribute')}
              </a>
            )}
          </>
        }
        footer={
          <>
            <div className="dialog-frame__note feature-tour__options">
              {/* The Visualizers' What's New never opens by itself, so it
                  has nothing to stop showing. */}
              {!isVisuals && (
                <label
                  className="feature-tour__tick"
                  htmlFor="feature-tour-tick"
                >
                  <input
                    id="feature-tour-tick"
                    type="checkbox"
                    checked={dontShowAgain}
                    onChange={(event) => setDontShowAgain(event.target.checked)}
                  />
                  <span>{t('tour.dontShowAgain')}</span>
                </label>
              )}

              <button
                type="button"
                className="feature-tour__notes"
                onClick={onShowReleaseNotes}
              >
                {t('tour.releaseNotes')}
              </button>
            </div>

            <div className="dialog-frame__actions feature-tour__nav">
              <span className="feature-tour__count">
                {t('tour.stepOf', {
                  current: index + 1,
                  total: slides.length,
                })}
              </span>
              <button
                type="button"
                className="button small subtle"
                disabled={index === 0}
                onClick={goBack}
              >
                {t('tour.back')}
              </button>
              <button
                ref={primaryRef}
                type="button"
                className="button small"
                onClick={goNext}
              >
                {isLast ? t('tour.done') : t('tour.next')}
              </button>
            </div>
          </>
        }
      >
        {/* Keyed on the slide so a change of slide remounts the stage and
            replays its entrance, rather than swapping text in place. */}
        <section key={slide.id} className="feature-tour__stage">
          <Body actions={actions} />
        </section>
      </DialogFrame>
    </div>
  );
}
