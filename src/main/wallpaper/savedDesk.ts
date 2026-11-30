import { nextUserClaimedAt } from '../../common/desktopShare/protocol';
import {
  MAX_WALLPAPER_DISPLAYS,
  type IWallpaperChoice,
  type IWallpaperDisplay,
} from '../../common/wallpaper';
import {
  savedMonitorOf,
  UNDATED,
  type ISavedClear,
  type ISavedDate,
  type ISavedMonitor,
  type ISavedScreen,
  type IWallpaperArrangement,
} from './arrangement';

/**
 * What each monitor was set to show, and what the person stopped, each with
 * when and in which app it was chosen (desktop sharing's `claimedAt` and
 * `chosenIn`, FluidWallpapers' one-engine design §5.3.1): when FluidEQ and
 * FluidWallpapers both remember something for a monitor, the newer choice is
 * the one the monitor plays.
 */
const createSavedDesk = ({
  remembered,
  highestSeen,
}: {
  remembered: Pick<IWallpaperArrangement, 'screens' | 'cleared'>;
  /** The newest date the other app has said, if any. */
  highestSeen: () => number;
}) => {
  // What each monitor was set to show, by the id it is connected under now.
  // A failure or an unplugged cable leaves it here; only Stop takes it away.
  const saved = new Map<number, ISavedScreen>(
    remembered.screens.map((entry) => [entry.displayId, entry]),
  );
  // The monitors the person stopped, and when: kept so a scene the other app
  // still remembers for one does not come back over the stop.
  const cleared = new Map<number, ISavedClear>(
    remembered.cleared.map((entry) => [entry.displayId, entry]),
  );

  return {
    saved,
    cleared: (): ISavedClear[] => [...cleared.values()],

    /**
     * What a monitor shows now, kept. Dated as `date` says — the person's
     * choice — and otherwise with the date the monitor's choice already had:
     * a scene the graph moved it to, or one brought back, was chosen when the
     * person chose to have it there.
     */
    remember: (
      display: IWallpaperDisplay,
      choice: IWallpaperChoice,
      date: ISavedDate = saved.get(display.id) ?? UNDATED,
    ) => {
      cleared.delete(display.id);
      saved.set(display.id, {
        displayId: display.id,
        choice,
        claimedAt: date.claimedAt,
        chosenIn: date.chosenIn,
        monitor: savedMonitorOf(display),
      });
    },

    /**
     * When the person chose, now: newer than anything either app has said,
     * so a clock set back still makes it the latest. `Date.now()` is read as
     * a value, never to schedule anything.
     */
    personNow: (): ISavedDate => ({
      claimedAt: nextUserClaimedAt(
        Date.now(),
        Math.max(
          0,
          highestSeen(),
          ...[...saved.values(), ...cleared.values()].map(
            (entry) => entry.claimedAt,
          ),
        ),
      ),
      chosenIn: 'fluideq',
    }),

    /**
     * Nothing on the monitor, by the person's choice at `date`. Bounded like
     * the monitors: past that, the oldest stop goes first.
     */
    stopped: (
      displayId: number,
      monitor: ISavedMonitor | undefined,
      date: ISavedDate,
    ) => {
      const kept = monitor ?? saved.get(displayId)?.monitor;
      saved.delete(displayId);
      if (!kept) {
        return;
      }
      cleared.set(displayId, {
        displayId,
        monitor: kept,
        claimedAt: date.claimedAt,
        chosenIn: date.chosenIn,
      });
      [...cleared.values()]
        .sort((a, b) => b.claimedAt - a.claimedAt)
        .slice(MAX_WALLPAPER_DISPLAYS)
        .forEach((entry) => cleared.delete(entry.displayId));
    },

    /** "Reset all settings": as a new install, not even the stops. */
    forgetStops: () => cleared.clear(),
  };
};

export default createSavedDesk;
