/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * FluidEQ's power switch pressed from outside its window, by the on/off key
 * or the tray: main has the position, makes the change the window's own
 * switch asks for (`SET_ENABLE`), and tells the window. A change that is
 * refused changes nothing and says nothing, and a second press while the
 * first is being written is dropped, where it used to read the window's
 * copy of the position and could put it back.
 */

import ChannelEnum from '../../../common/channels';
import { loadLocale } from '../../../common/i18n';
import { ErrorCode } from '../../../common/errors';
import { powerPicture } from '../../../common/power';
import { createPowerSwitch, powerCard } from '../../../main/powerSwitch';
import type { TReplySink } from '../../../main/updateReply';

type TUpdate = (event: TReplySink, channel: string) => Promise<void>;

const aSwitch = (isEnabled: boolean, update?: TUpdate) => {
  const state = { isEnabled };
  /** The position each update found, as the files would be written from it. */
  const written: boolean[] = [];
  const channels: string[] = [];
  const handleUpdate = jest.fn<Promise<void>, [TReplySink, string]>(
    async (event, channel) => {
      written.push(state.isEnabled);
      channels.push(channel);
      await update?.(event, channel);
    },
  );
  const tellWindow = jest.fn();
  return {
    state,
    written,
    channels,
    tellWindow,
    power: createPowerSwitch({ state, handleUpdate, tellWindow }),
  };
};

describe('the power switch pressed from outside the window', () => {
  it('turns FluidEQ off, through the update every change goes through, and tells the window', async () => {
    const { power, state, written, channels, tellWindow } = aSwitch(true);

    expect(await power.toggle()).toBe(false);

    expect(state.isEnabled).toBe(false);
    // Written from the new position, on the window's own switch's channel.
    expect(written).toEqual([false]);
    expect(channels).toEqual([ChannelEnum.SET_ENABLE]);
    expect(tellWindow.mock.calls).toEqual([[false]]);
  });

  it('turns it on again, the same way', async () => {
    const { power, state, tellWindow } = aSwitch(false);

    expect(await power.toggle()).toBe(true);
    expect(await power.toggle()).toBe(false);

    expect(state.isEnabled).toBe(false);
    expect(tellWindow.mock.calls).toEqual([[true], [false]]);
  });

  it('changes nothing and says nothing when the change is refused', async () => {
    const { power, state, tellWindow } = aSwitch(true, async (event, channel) =>
      event.reply(channel, { errorCode: ErrorCode.FAILURE }),
    );

    expect(await power.toggle()).toBeUndefined();

    expect(state.isEnabled).toBe(true);
    expect(tellWindow).not.toHaveBeenCalled();
  });

  it('changes nothing when the update throws', async () => {
    const { power, state, tellWindow } = aSwitch(false, async () => {
      throw new Error('the writer failed');
    });

    expect(await power.toggle()).toBeUndefined();

    expect(state.isEnabled).toBe(false);
    expect(tellWindow).not.toHaveBeenCalled();
  });

  it('drops a second press while the first is being written, and takes the next', async () => {
    let finish: () => void = () => undefined;
    const writing = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const { power, state, written } = aSwitch(true, () => writing);

    const first = power.toggle();
    // Pressed again before the first has landed: it would have read "off"
    // and switched FluidEQ straight back on.
    expect(await power.toggle()).toBeUndefined();
    finish();
    expect(await first).toBe(false);
    expect(written).toEqual([false]);

    // THE CONTROL: with nothing in flight, the same press is a press.
    expect(await power.toggle()).toBe(true);
    expect(state.isEnabled).toBe(true);
  });
});

describe('the card that says which way the on/off key went', () => {
  it('says on or off in the listener’s language', async () => {
    expect(powerCard(true, 'en', {}).what).toBe('FluidEQ on');
    expect(powerCard(false, 'en', {}).what).toBe('FluidEQ off');
    expect(powerCard(false, 'en', {}).game).toBe('Nothing is processed');
    // Another language's words, once main holds that language: it loads the
    // window's before it takes it for its own (`ipc/window.ts`).
    await loadLocale('es');
    expect(powerCard(false, 'es', {}).what).toBe('FluidEQ apagado');
    expect(powerCard(false, 'es', {}).game).toBe('No se procesa nada');
  });

  it('wears the colours the window last said, and its power symbol in them', () => {
    const colours = { accent: '#ff8800', base: '#101010', muted: '#777777' };
    const card = powerCard(true, 'en', { ...colours, word: undefined });

    // Strictly: a colour the window never said is left out, not sent empty.
    expect(card.colors).toStrictEqual(colours);
    expect(card.icon).toBe(powerPicture(true, colours));
    expect(decodeURIComponent(card.icon ?? '')).toContain('fill="#ff8800"');
    // Off is drawn in the quiet ink, with no accent in it.
    const off = decodeURIComponent(powerCard(false, 'en', colours).icon ?? '');
    expect(off).toContain('stroke="#777777"');
    expect(off).not.toContain('#ff8800');
  });
});
