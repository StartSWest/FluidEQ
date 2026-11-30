import type { Display } from 'electron';
import type {
  IWallpaperChoice,
  IWallpaperDisplay,
} from '../../common/wallpaper';
import {
  savedMonitorOf,
  type ISavedDate,
  type ISavedScreen,
} from './arrangement';
import type { createMonitorBackgrounds } from './backgrounds';
import type { IDeskPlan, TMonitors } from './sharing';

/**
 * What desktop sharing asks of the monitors beyond what the window does
 * (FluidWallpapers' one-engine design, §5.4-§5.7): play a whole planned desk
 * at once, and pause, resume or stop what FluidEQ's own helpers play when the
 * other app asks. Kept apart from the manager, which hands in its parts.
 */
export interface IDeskActionsDeps {
  backgrounds: ReturnType<typeof createMonitorBackgrounds>;
  saved: Map<number, ISavedScreen>;
  remember(
    display: IWallpaperDisplay,
    choice: IWallpaperChoice,
    date?: ISavedDate,
  ): void;
  stopped(
    displayId: number,
    monitor: ReturnType<typeof savedMonitorOf> | undefined,
    date: ISavedDate,
  ): void;
  personNow(): ISavedDate;
  /** Starts what a monitor was set to show, or says why it cannot. */
  restore(display: Display, choice: IWallpaperChoice): void;
  connected(): Display[];
  displays(): IWallpaperDisplay[];
  /** The monitors following the graph go where it is; true if any moved. */
  followGraph(): boolean;
  save(): void;
  publish(): void;
}

export const createDeskActions = (deps: IDeskActionsDeps) => {
  const { backgrounds, saved } = deps;

  /** The monitors named, or every one a helper of ours plays. */
  const heldOf = (monitors: TMonitors): number[] => {
    const held = backgrounds.surfaces().map((surface) => surface.displayId);
    return monitors === 'all'
      ? held
      : monitors.filter((id) => held.includes(id));
  };

  /** Plays on a monitor what was saved for it, unless it plays it already. */
  const playSaved = (target: Display, choice: IWallpaperChoice) => {
    const playing = backgrounds.surfaceOn(target.id);
    // The C++ host and the page cannot take each other's choices.
    if (
      playing?.lookId === choice.lookId &&
      backgrounds.drawsAlike(playing, choice)
    ) {
      playing.retune(choice);
    } else {
      deps.restore(target, choice);
    }
  };

  /**
   * The person's pause of monitors, kept with each one's choice, and their
   * helpers held still or let go at once. A monitor with nothing saved has
   * nothing to pause.
   */
  const pause = (ids: readonly number[], paused: boolean) => {
    const displays = deps.displays();
    let changed = false;
    ids.forEach((id) => {
      const entry = saved.get(id);
      const display = displays.find((each) => each.id === id);
      if (!entry || !display || (entry.choice.paused === true) === paused) {
        return;
      }
      const choice: IWallpaperChoice = { ...entry.choice };
      if (paused) {
        choice.paused = true;
      } else {
        delete choice.paused;
      }
      // A pause is how the chosen scene plays, not a new choice: its date
      // stays.
      deps.remember(display, choice, entry);
      backgrounds.surfaceOn(id)?.retune(choice);
      changed = true;
    });
    if (changed) {
      deps.save();
      deps.publish();
    }
  };

  return {
    pause,

    /**
     * Plays the desk as planned (a take granted, carry-on, adoption). While
     * the other app plays, placing refuses, so what is planned is only kept.
     */
    applyDesk: (plan: IDeskPlan) => {
      const connected = deps.connected();
      const displays = deps.displays();
      plan.forEach((step, id) => {
        const target = connected.find((each) => each.id === id);
        const display = displays.find((each) => each.id === id);
        if (!target || !display) {
          return;
        }
        switch (step.kind) {
          case 'ours': {
            const entry = saved.get(id);
            if (entry) {
              playSaved(target, entry.choice);
            }
            return;
          }
          case 'choice':
            deps.remember(display, step.choice, step.date);
            playSaved(target, step.choice);
            return;
          case 'stop':
            backgrounds.clear(id);
            deps.stopped(id, savedMonitorOf(display), step.date);
            return;
          default:
            // Nothing this library can play there now: what was saved
            // stays, and plays once it can.
            backgrounds.clear(id);
        }
      });
      deps.followGraph();
      deps.save();
      deps.publish();
    },

    /** The other app asked: pause or resume what FluidEQ plays there. */
    pauseHeld: (monitors: TMonitors, paused: boolean) =>
      pause(heldOf(monitors), paused),

    /** The other app asked: stop what FluidEQ plays there, dated now. */
    stopHeld: (monitors: TMonitors) => {
      const ids = heldOf(monitors);
      if (ids.length === 0) {
        return;
      }
      const at = deps.personNow();
      const displays = deps.displays();
      ids.forEach((id) => {
        backgrounds.clear(id);
        const display = displays.find((each) => each.id === id);
        deps.stopped(id, display && savedMonitorOf(display), at);
      });
      deps.save();
      deps.publish();
    },
  };
};
