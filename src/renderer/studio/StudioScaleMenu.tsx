/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import GraphScaleChoices from '../graph/GraphScaleChoices';
import { useViewMenuPlacement } from '../graph/GraphViewMenuFrame';
import { useTranslation } from '../utils/I18nContext';
import useExitAnimation from '../utils/useExitAnimation';

const NO_FOLDS: readonly string[] = [];

interface IAnchor {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface IStudioScaleMenuProps {
  /**
   * Whether the frequency range moves nothing here: the grid switched off,
   * or the Compact player shown, which draws no grid behind a scene.
   */
  isRangeIdle: boolean;
}

/**
 * The graph's scale on the stage's plate: which frequencies the graph spans
 * and how far its slope tips the spectrum, the same two rows as the graph's
 * View menu and the same setting (Ivan, 2026-12-08: "add slope and graph
 * options like we have on the graph same as we have for 10 Hz to 20k").
 *
 * One value each for the whole window (`graphScaleSettings.ts`): choosing
 * here chooses for the graph too, as a scene is made to be seen there. The
 * range moves the grid and the band the scene's towers stand on; the slope
 * tips what the scene hears (`sceneSlope.ts`).
 *
 * The list is laid over the window from an anchor standing exactly on the
 * button, not inside the stage: the stage clips what it holds, and on a
 * small Studio its 150-pixel picture cut the list off on two sides.
 */
export default function StudioScaleMenu({
  isRangeIdle,
}: IStudioScaleMenuProps) {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<IAnchor>();
  const isOpen = anchor !== undefined;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const exit = useExitAnimation(isOpen, 'menu-out', menuRef);
  const placement = useViewMenuPlacement(anchorRef, menuRef, isOpen, NO_FOLDS);
  const name = t('studio.scale.label');

  const open = () => {
    const button = buttonRef.current;
    if (!button) {
      return;
    }
    const box = button.getBoundingClientRect();
    setAnchor({
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
    });
  };

  // A press anywhere else closes it, as the graph's View menu closes, and so
  // do Escape and a change of the window's size, which moves the button out
  // from under the list.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const close = () => setAnchor(undefined);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !buttonRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        close();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', close);
    };
  }, [isOpen]);

  // Kept while the list folds away, so it folds from where it opened.
  const shownAnchor = useRef<IAnchor | undefined>(undefined);
  if (anchor) {
    shownAnchor.current = anchor;
  }
  const at = shownAnchor.current;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="studio-stage-controls__button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={name}
        title={`${name}\n${t('studio.scale.hint')}`}
        onClick={() => (isOpen ? setAnchor(undefined) : open())}
      >
        {/* The range row's own drawing, a rising run of bars, with the
            slope's line over it: the two choices inside. */}
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M2 14v-3M5.5 14V9M9 14V7M12.5 14V5" />
          <path d="M1.5 6.5l13-4.5" />
        </svg>
      </button>
      {exit.present &&
        at &&
        createPortal(
          <div
            ref={anchorRef}
            className="graph-view-menu studio-scale-menu"
            style={{
              left: at.left,
              top: at.top,
              width: at.width,
              height: at.height,
            }}
          >
            <div
              className={`graph-view-menu__list studio-scale-menu__list${
                placement.isAbove ? ' is-above' : ''
              }${placement.isLeftAligned ? ' is-left' : ''}`}
              ref={menuRef}
              style={{
                maxHeight: placement.maxHeight ?? 'none',
                overflowY: placement.maxHeight ? 'auto' : 'visible',
              }}
              role="menu"
              aria-label={name}
              data-closing={exit.closing ? '' : undefined}
              inert={exit.closing}
              onAnimationEnd={exit.onAnimationEnd}
            >
              <p className="studio-scale-menu__note">
                {t('studio.scale.note')}
              </p>
              <GraphScaleChoices isGridHidden={isRangeIdle} hasScene />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
