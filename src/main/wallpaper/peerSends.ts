import log from 'electron-log';
import type {
  IWallpaperChoice,
  IWallpaperDisplay,
  IWallpaperScreen,
  TWallpaperError,
} from '../../common/wallpaper';
import type { ISavedDate } from './arrangement';
import type { IWallpaperSharing } from './sharing';

/**
 * The person's sets while FluidWallpapers' engine plays everything (its
 * engine-priority spec, §5): each monitor's scene goes to it, the monitor
 * shows starting until it answers, and FluidEQ starts nothing of its own.
 * Placed, the choice is kept as ours, dated as the person made it, so the
 * desk carries on the same when FluidWallpapers goes. Refused, the monitor
 * says why, in FluidEQ's words, until the person sets or stops it again;
 * FluidWallpapers keeps playing what it had there. The pipe breaking first
 * makes FluidEQ the engine again, and the set plays here as any set does.
 */

interface IPending {
  choice: IWallpaperChoice;
}

interface IRefusal {
  choice: IWallpaperChoice;
  error: TWallpaperError;
}

export interface IPeerSendsDeps {
  sharing: IWallpaperSharing;
  remember(
    display: IWallpaperDisplay,
    choice: IWallpaperChoice,
    date: ISavedDate,
  ): void;
  save(): void;
  publish(): void;
}

export const createPeerSends = (deps: IPeerSendsDeps) => {
  const pending = new Map<number, IPending>();
  const refused = new Map<number, IRefusal>();

  /** Nothing said about these monitors any more: set again, or stopped. */
  const forget = (displayIds: readonly number[]) => {
    displayIds.forEach((id) => {
      pending.delete(id);
      refused.delete(id);
    });
  };

  return {
    /**
     * Sends one monitor's choice. `here` plays it on FluidEQ's own engine,
     * for when FluidWallpapers went before it answered.
     */
    send: (
      display: IWallpaperDisplay,
      choice: IWallpaperChoice,
      date: ISavedDate,
      here: () => void,
    ) => {
      forget([display.id]);
      const mine: IPending = { choice };
      pending.set(display.id, mine);
      deps.sharing
        .send({ display, choice, claimedAt: date.claimedAt })
        .then((outcome) => {
          // A newer set or a stop of this monitor answers for it now.
          if (pending.get(display.id) !== mine) {
            return undefined;
          }
          pending.delete(display.id);
          if (outcome === 'placed') {
            deps.remember(display, choice, date);
            deps.save();
          } else if (outcome === 'gone') {
            here();
          } else {
            refused.set(display.id, {
              choice,
              error:
                outcome === 'not-playable'
                  ? 'peer-not-playable'
                  : 'peer-failed',
            });
          }
          deps.publish();
          return undefined;
        })
        .catch((error: unknown) =>
          log.warn(`Desktop background: the scene was not sent: ${error}`),
        );
    },

    forget,

    /** Every monitor as the window shows it, with what is said about ours. */
    screens: (shown: readonly IWallpaperScreen[]): IWallpaperScreen[] => [
      ...shown.filter(
        (screen) =>
          !pending.has(screen.displayId) && !refused.has(screen.displayId),
      ),
      ...[...pending].map(([displayId, { choice }]): IWallpaperScreen => ({
        displayId,
        ...choice,
        phase: 'starting',
      })),
      ...[...refused].map(
        ([displayId, { choice, error }]): IWallpaperScreen => ({
          displayId,
          ...choice,
          phase: 'error',
          error,
        }),
      ),
    ],
  };
};
