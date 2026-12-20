/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import { isInsideAnchoredMenu } from './AnchoredMenu';

/**
 * The click a press away from a context menu would end in, taken before
 * anything under it hears it. Armed by that press and spent by its click. A
 * press that ends in no click (a drag off the row) would leave it armed for
 * an ordinary click later, so the next press takes it down: added while the
 * arming press is being dispatched, that listener does not hear the arming
 * press itself (DOM listeners added mid-dispatch wait for the next event).
 */
let swallowClick: ((event: MouseEvent) => void) | undefined;

const disarm = () => {
  if (swallowClick) {
    window.removeEventListener('click', swallowClick, true);
    window.removeEventListener('pointerdown', disarm, true);
    swallowClick = undefined;
  }
};

const armClickSwallow = () => {
  disarm();
  swallowClick = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    disarm();
  };
  window.addEventListener('click', swallowClick, true);
  window.addEventListener('pointerdown', disarm, true);
};

/**
 * Closes a context menu on a press elsewhere and on Escape, AS A BACKDROP
 * WOULD and with none drawn: the press that closes the menu does only that
 * (Ivan, 2026-12-06: "if I click outside it closes without making another
 * song play ... I don't want backdrop shadow but I want that behaviour").
 * Closed the way the app's other menus close (`useMenuDismiss`), a press on
 * another song in the list both closed the menu and played that song.
 *
 * The row the menu is about counts as elsewhere too: pressing it closes the
 * menu and plays nothing, as a backdrop over it would. Only the primary
 * button's press is held back: a right press elsewhere closes this menu and
 * opens that row's own, which is the right click's whole point, and it ends
 * in no click to take.
 */
const useContextMenuDismiss = (isOpen: boolean, close: () => void) => {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (isInsideAnchoredMenu(event.target)) {
        return;
      }
      if (event.button === 0) {
        armClickSwallow();
      }
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [close, isOpen]);
};

export default useContextMenuDismiss;
