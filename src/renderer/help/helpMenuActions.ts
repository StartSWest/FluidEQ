/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PRODUCT_NAME } from 'common/branding';
import type { Translate } from 'common/i18n';
import { isFluidEngineBuiltIn } from 'common/platformCapabilities';
import type { MenuIconName } from '../icons/MenuIcon';
import { openAppNews } from '../plus/appNewsStore';
import windowCapabilities from '../utils/windowCapabilities';

/** What each of Help's entries opens; the app shell owns every one of them. */
export interface IHelpHandlers {
  onTour: () => void;
  /** Every version's notes, the window What's New opens from its button. */
  onReleaseNotes: () => void;
  onTroubleshoot: () => void;
  onReport: () => void;
  /** Shows the Forum — the project's GitHub Discussions — in the workspace. */
  onForum: () => void;
  /** The maker's note, the one that otherwise comes by itself weekly. */
  onSupport: () => void;
  onAbout: () => void;
}

export interface IHelpAction {
  /** Fixing audio is the actions menu's own row too, so it knows to skip it. */
  id:
    | 'guide'
    | 'whatsNew'
    | 'releaseNotes'
    | 'appNews'
    | 'fixAudio'
    | 'report'
    | 'forum'
    | 'support'
    | 'about';
  label: string;
  run: () => void;
  icon: MenuIconName;
}

/**
 * Help's entries, for the Help menu and for the actions menu beside it, which
 * takes them in when the titlebar has no room left for Help's own button
 * (`useTitlebarRoom`). One list, so the two can never offer different help.
 *
 * The Forum sits with the other ways to get help, after reporting a problem:
 * the place to ask people rather than the app. Every row wears a picture of
 * its own — five of the six used to share the circled i — and fixing audio
 * wears the spanner it wears in the actions menu, because it is the same
 * action.
 */
const helpMenuActions = (
  t: Translate,
  {
    onTour,
    onReleaseNotes,
    onTroubleshoot,
    onReport,
    onForum,
    onSupport,
    onAbout,
  }: IHelpHandlers,
  onGuide: () => void,
): IHelpAction[] => [
  { id: 'guide', label: t('help.title'), run: onGuide, icon: 'guide' },
  { id: 'whatsNew', label: t('app.menu.whatsNew'), run: onTour, icon: 'gift' },
  // Under What's New, which shows a version's highlights: these are every
  // change of every version (Ivan, 2026-11-04: "a link to release notes in
  // the menu under whats new"), reachable before only from What's New's own
  // button. Named as that button is.
  {
    id: 'releaseNotes',
    label: t('tour.releaseNotes'),
    run: onReleaseNotes,
    icon: 'notes',
  },
  {
    id: 'appNews',
    label: t('announce.news.title'),
    run: openAppNews,
    icon: 'gift',
  },
  // Not where the engine is part of the app (macOS): every step the
  // troubleshooter offers is a repair of Windows' engine.
  ...(isFluidEngineBuiltIn(windowCapabilities())
    ? []
    : [
        {
          id: 'fixAudio',
          label: t('app.menu.fixAudio'),
          run: onTroubleshoot,
          icon: 'wrench',
        } as const,
      ]),
  {
    id: 'report',
    label: t('app.menu.reportProblem'),
    run: onReport,
    icon: 'flag',
  },
  { id: 'forum', label: t('tabs.forum'), run: onForum, icon: 'forum' },
  // The maker's note on demand (Ivan, 2026-12-08: "it will show auto every
  // week but also there as a link"), beside About, which names who makes it.
  {
    id: 'support',
    label: t('app.menu.support'),
    run: onSupport,
    icon: 'support',
  },
  {
    id: 'about',
    label: t('app.menu.about', { product: PRODUCT_NAME }),
    run: onAbout,
    icon: 'info',
  },
];

export default helpMenuActions;
