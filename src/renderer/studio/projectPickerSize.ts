import type { IMenuFrame } from '../widgets/menuFrame';
import { type IMenuSizeLimits, storedSizing } from '../widgets/menuResize';

/**
 * The Studio project picker's window, as its reader sized it (Ivan,
 * 2026-11-29: "allow resize that projects menu too on the corner right to
 * bottom"): remembered under `WINDOW_KEY`, which Reset settings clears
 * (`settingsReset.ts`).
 *
 * The smallest is the picker as it always opened - 350px across, and a list
 * capped at 520px - so nobody can make it worse than it was. The largest is
 * the room the app window leaves it: wider shows more of each folder's path
 * (a OneDrive path is most of a row), taller more of a list of dozens. It
 * stays as tall as its content (`fitContent`), so a member with two projects
 * sees the same short menu as before.
 */
export const WINDOW_KEY = 'fluideq.studio.projectPicker.window';

const LIMITS: IMenuSizeLimits = {
  minWidth: 350,
  maxWidth: Number.POSITIVE_INFINITY,
  minHeight: 520,
  maxHeight: Number.POSITIVE_INFINITY,
};

const FIRST: IMenuFrame = { width: 350, nudge: 0, side: 'down', height: 520 };

export const PROJECT_PICKER_SIZING = storedSizing(WINDOW_KEY, LIMITS, FIRST);
