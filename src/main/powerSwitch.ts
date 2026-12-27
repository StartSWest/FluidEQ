/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import ChannelEnum from '../common/channels';
import { type LocaleCode, translate } from '../common/i18n';
import { powerPicture } from '../common/power';
import type { IGameToast } from './gameToast';
import { isErrorReply, type TReplySink } from './updateReply';

/**
 * FluidEQ's power switch, pressed from outside its window: the on/off key
 * and the tray.
 *
 * Main has the position (`state.isEnabled`) and writes what it means, so
 * the press is decided here. It used to be sent to the window, which read
 * its own copy of the position and asked main for the other one: a key that
 * did nothing while the window was reloading, hung or put away, and a press
 * that went the wrong way when the window's copy was behind. The window's
 * own switch still asks main the same way it always did (`SET_ENABLE`), and
 * is told of every press that was not its own.
 */
export interface IPowerSwitchParts {
  /** The state whose `isEnabled` is the switch. */
  state: { isEnabled: boolean };
  /** What every change of state goes through (`updatePath.ts`). */
  handleUpdate: (
    event: TReplySink,
    channel: ChannelEnum | string,
  ) => Promise<void>;
  /** The window, if there is one, shows the switch where it is now. */
  tellWindow: (isOn: boolean) => void;
}

export interface IPowerSwitch {
  /**
   * The switch, pressed. Its new position, or undefined when nothing
   * changed: the change was refused (no engine to write to), or another
   * press is still being written.
   */
  toggle: () => Promise<boolean | undefined>;
}

export const createPowerSwitch = ({
  state,
  handleUpdate,
  tellWindow,
}: IPowerSwitchParts): IPowerSwitch => {
  let isSwitching = false;
  return {
    toggle: async () => {
      // One at a time: a second press while the first is being written would
      // read the position that press is leaving, and put it back.
      if (isSwitching) {
        return undefined;
      }
      isSwitching = true;
      const before = state.isEnabled;
      let wasRefused = false;
      const sink: TReplySink = {
        reply: (_channel, ...args) => {
          if (isErrorReply(args[0])) {
            wasRefused = true;
          }
        },
      };
      try {
        state.isEnabled = !before;
        await handleUpdate(sink, ChannelEnum.SET_ENABLE);
      } catch (error) {
        log.error('The power switch could not be written', error);
        wasRefused = true;
      } finally {
        isSwitching = false;
      }
      if (wasRefused) {
        // Nothing was written, so nothing is said to have changed.
        state.isEnabled = before;
        return undefined;
      }
      tellWindow(!before);
      return !before;
    },
  };
};

/**
 * The card that says which way the on/off key went, on top of whatever is
 * in front (Ivan, 2026-11-04: "so when they are on gaming it shows on top
 * and they can tell which state it is"). In the listener's language and the
 * window's colours as it last said them: there may be no window to ask.
 */
export const powerCard = (
  isOn: boolean,
  locale: LocaleCode,
  colours: Partial<Record<string, string>>,
): IGameToast => {
  const colors: Record<string, string> = {};
  Object.entries(colours).forEach(([name, value]) => {
    if (typeof value === 'string') {
      colors[name] = value;
    }
  });
  return {
    what: translate(
      locale,
      isOn ? 'engineKey.toast.on' : 'engineKey.toast.off',
    ),
    game: translate(
      locale,
      isOn ? 'engineKey.toast.onDetail' : 'engineKey.toast.offDetail',
    ),
    icon: powerPicture(isOn, colors),
    colors,
  };
};
