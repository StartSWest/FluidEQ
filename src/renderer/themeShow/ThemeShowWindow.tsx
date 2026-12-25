/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';
import type { IMenuFrame } from '../widgets/menuFrame';
import { type IMenuSizeLimits, storedSizing } from '../widgets/menuResize';
import ResizableMenu from '../widgets/ResizableMenu';
import ThemeShowPanel from './ThemeShowPanel';

/**
 * The show's panel as a window its reader sizes, with the grips of the look
 * picker and the Studio's projects (Ivan, 2026-12-25: "add resize handlers
 * like the other handles we use for resizing dropmenus in the app"): wider
 * for a larger picture, taller for more of a list of sixty themes. It opens at
 * the size it always had, is remembered under `THEME_SHOW_WINDOW_KEY`, which
 * Reset settings clears (`settingsReset.ts`), and is only as tall as what is
 * in it.
 */
export const THEME_SHOW_WINDOW_KEY = 'fluideq.themeShow.window';

const LIMITS: IMenuSizeLimits = {
  minWidth: 340,
  maxWidth: 760,
  minHeight: 500,
  maxHeight: Number.POSITIVE_INFINITY,
};

const FIRST: IMenuFrame = { width: 376, nudge: 0, side: 'down', height: 624 };

const SIZING = storedSizing(THEME_SHOW_WINDOW_KEY, LIMITS, FIRST);

export default function ThemeShowWindow({
  anchor,
  isOpen,
}: {
  anchor: HTMLElement | null;
  isOpen: boolean;
}) {
  const { t } = useTranslation();
  return (
    <ResizableMenu
      anchor={anchor}
      isOpen={isOpen}
      role="dialog"
      className="theme-show-menu"
      ariaLabel={t('themeShow.title')}
      align="right"
      sizing={SIZING}
      edgeLabels={{
        top: t('graph.picker.edgeTop'),
        bottom: t('graph.picker.edgeBottom'),
        left: t('graph.picker.edgeLeft'),
        right: t('graph.picker.edgeRight'),
      }}
      fitContent
    >
      <ThemeShowPanel />
    </ResizableMenu>
  );
}
