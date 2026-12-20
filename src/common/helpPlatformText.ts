/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { HELP_CHAPTERS, isLiveFigure, type HelpChapterId } from './helpGuide';

/**
 * The guide where the FluidEQ Engine is part of the app (macOS).
 *
 * The guide was written for Windows, and a chapter about something a Mac does
 * not have tells somebody to look for what is not in their window: what a
 * Windows PC needs and how its engine is set up, the Mic tab, FluidWallpapers
 * and Windows' Dynamic Lighting. Those are left out here. A line in the other
 * chapters that names Windows' things has a Mac wording (`macWording.ts`),
 * and a callout to a control only Windows' window has is dropped.
 */
const WINDOWS_ONLY_CHAPTERS: ReadonlySet<HelpChapterId> = new Set([
  'requirements',
  'engine',
  'mic',
  'desktop',
  'lighting',
]);

type TChapter = (typeof HELP_CHAPTERS)[number];

/**
 * The header drawn without its Mic tab. A control is found in the drawing by
 * selector, and a tab by its place in the row, so each one after the tab that
 * is gone stands a place earlier.
 */
const withoutMicTab = (
  figure: TChapter['figures'][number],
): TChapter['figures'][number] =>
  isLiveFigure(figure) && figure.live === 'header-left' && figure.controls
    ? {
        ...figure,
        controls: figure.controls
          .filter((control) => control.text !== 'help.window.mic')
          .map((control, index) => ({
            ...control,
            target: control.target.replace(
              /nth-of-type\(\d+\)$/,
              `nth-of-type(${index + 1})`,
            ),
          })),
      }
    : figure;

/**
 * Callouts to what only Windows' window has: the effects an output's maker
 * and Windows run on it beside the engine (2.7). The Output card is drawn
 * without them here (`soundPanelFigures.tsx`), so a callout to one would
 * point at nothing.
 */
const WINDOWS_ONLY_CALLOUTS: ReadonlySet<string> = new Set([
  'help.profiles.own',
  'help.profiles.spatial',
]);

const withoutWindowsCallouts = (
  figure: TChapter['figures'][number],
): TChapter['figures'][number] =>
  isLiveFigure(figure) &&
  figure.controls?.some((control) => WINDOWS_ONLY_CALLOUTS.has(control.text))
    ? {
        ...figure,
        controls: figure.controls.filter(
          (control) => !WINDOWS_ONLY_CALLOUTS.has(control.text),
        ),
      }
    : figure;

/** The chapters this platform's guide shows. */
const helpChaptersFor = (isEngineBuiltIn: boolean): typeof HELP_CHAPTERS =>
  isEngineBuiltIn
    ? HELP_CHAPTERS.filter(
        (chapter) => !WINDOWS_ONLY_CHAPTERS.has(chapter.id),
      ).map((chapter) => ({
        ...chapter,
        // The trouble chapter's picture is Windows' restart notice.
        figures:
          chapter.id === 'trouble'
            ? []
            : chapter.figures.map(withoutMicTab).map(withoutWindowsCallouts),
      }))
    : HELP_CHAPTERS;

export default helpChaptersFor;
