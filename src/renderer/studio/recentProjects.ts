/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which projects the Studio's list leads with: the ones last worked on
 * (Ivan, 2026-12-10: "I want to show recents on top so any new projects user
 * working and not published for example goes top so they are easy to find").
 *
 * A handful under a heading of their own, and everything else where it was:
 * a list of dozens in the order somebody last touched them is no list to
 * find a name in, and one in folder order alone buried this morning's
 * project at row 46. "Worked on" is the scene's own files being written
 * (`main/memberScenes/projectGlance.ts`), never the project being opened, so
 * walking the list with the arrows does not reorder it underfoot.
 */

/** As many as are seen with the menu just opened, at its smallest size. */
export const RECENT_PROJECTS = 5;

interface IWorked {
  id: string;
  workedAt?: number;
}

/**
 * The ids of the most recently worked on, newest first; none when there are
 * so few projects that the heading would hold most of them.
 */
export default function recentProjects(
  projects: readonly IWorked[],
): readonly string[] {
  if (projects.length <= RECENT_PROJECTS + 1) {
    return [];
  }
  return projects
    .flatMap(({ id, workedAt }) =>
      workedAt === undefined ? [] : [{ id, workedAt }],
    )
    .sort((a, b) => b.workedAt - a.workedAt)
    .slice(0, RECENT_PROJECTS)
    .map(({ id }) => id);
}
