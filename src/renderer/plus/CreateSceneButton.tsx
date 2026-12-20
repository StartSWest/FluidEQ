/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import Glyph from '../community/Glyph';
import Chevron from '../icons/Chevron';
import useChatPopover from '../studio/chat/useChatPopover';
import { useTranslation } from '../utils/I18nContext';
import useDocumentShown from '../utils/useDocumentShown';
import AnchoredMenu from '../widgets/AnchoredMenu';
import '../styles/SceneChoice.scss';

/**
 * Scenes' Create scene, at the end of the gallery's row: the way to the
 * Studio, which has no row of its own in the Store's rail. One button for the
 * gallery and the Help's drawing of it, so the picture cannot show another.
 *
 * Its arrow opens the scenes the member MADE (Ivan, 2026-12-17: "your
 * scenes es la que tú has creado ... no es lo mismo las que yo he creado
 * ... que las que he comprado"), with how many: they left the bar's own
 * button for this menu, and the scenes bought are under Yours.
 *
 * It wears Tune with AI's light round its edge (`.button.is-beckoning`; Ivan,
 * 2026-12-16: "a animated border like in dps create with ai thing"), the same
 * way that key does: once each time the gallery opens, then put out on its
 * own animation's end. Lit all the time, that light was found to ask all the
 * time (Ivan, 2026-12-11, of Tune with AI).
 */
export default function CreateSceneButton({
  onCreate,
  onMine,
  mineCount,
}: {
  onCreate: () => void;
  /** Opens the scenes this member made; absent signed out. */
  onMine?: (() => void) | undefined;
  /**
   * How many scenes the member made (`useMyScenesCount`): `null` while it is
   * asked, absent when there is nobody to ask for.
   */
  mineCount?: number | null | undefined;
}) {
  const { t, locale } = useTranslation();
  const isShown = useDocumentShown();
  const menu = useChatPopover();
  const [hasBeckoned, setHasBeckoned] = useState(false);
  const isBeckoning = !hasBeckoned && isShown;
  return (
    <span className={`gallery-create-group${onMine ? ' has-menu' : ''}`}>
      <button
        type="button"
        className={`button small subtle gallery-create${isBeckoning ? ' is-beckoning is-beckoning-once' : ''}`}
        title={t('lookStore.scenes.createHint')}
        onClick={onCreate}
        onAnimationEnd={(event) => {
          if (
            event.animationName === 'button-beckon-once' ||
            event.animationName === 'button-beckon-fade'
          ) {
            setHasBeckoned(true);
          }
        }}
      >
        <Glyph name="studio" />
        {t('lookStore.scenes.create')}
      </button>
      {onMine && (
        <>
          <button
            ref={menu.setAnchor}
            type="button"
            className="button small subtle gallery-create__more"
            aria-label={t('plus.gallery.mine')}
            aria-haspopup="menu"
            aria-expanded={menu.isOpen}
            onClick={menu.toggle}
          >
            <Chevron />
          </button>
          <AnchoredMenu
            anchor={menu.anchor}
            isOpen={menu.isOpen}
            role="menu"
            className="scene-choice__menu gallery-create__menu"
            ariaLabel={t('plus.gallery.mine')}
            align="right"
          >
            <button
              type="button"
              role="menuitem"
              className="scene-choice__item"
              onClick={() => {
                menu.close();
                onCreate();
              }}
            >
              <Glyph name="studio" />
              <span className="scene-choice__name">
                {t('lookStore.scenes.create')}
              </span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="scene-choice__item"
              onClick={() => {
                menu.close();
                onMine();
              }}
            >
              <Glyph name="upload" />
              <span className="scene-choice__name">
                {t('plus.gallery.mine')}
              </span>
              {/* The space is for the item's name ("Your scenes 4"); a flex
                  row draws none. Two figures' room from the first frame, held
                  while it is asked, so the item never grows when it lands. */}
              {typeof mineCount === 'number' && ' '}
              {mineCount !== undefined && (
                <span
                  className="gallery-sorts__hint gallery-create__count"
                  aria-hidden={mineCount === null || undefined}
                >
                  {mineCount === null
                    ? ''
                    : new Intl.NumberFormat(locale).format(mineCount)}
                </span>
              )}
            </button>
          </AnchoredMenu>
        </>
      )}
    </span>
  );
}
