/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A theme's device writes the Room's line itself, by the app's own key. With a
 * recorded room playing that line has to say what rests: it stood in a notice
 * over the device's dials instead, and covered their names (2026-12-24). And
 * no length: the devices wrote the resting dials' metres as the room's own.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { DSP_DEFAULTS, IRoomSettings } from '../../../common/dsp/chain';
import { LIBRARY_ROOMS } from '../../../common/dsp/recordedRooms';
import en from '../../../common/i18n/en';
import type { TranslationKey } from '../../../common/i18n/en';
import {
  createDeviceDesk,
  wordsAsked,
  type IDeviceDesk,
} from '../../../renderer/device/deviceDesk';
import { DeviceDeskProvider } from '../../../renderer/device/deviceStage';
import DspRoomDevice from '../../../renderer/dsp/DspRoomDevice';
import { ROOM_FEED_NOTES, roomFeedOf } from '../../../renderer/dsp/roomView';
import type { TRoomLive } from '../../../renderer/dsp/useRoomLive';

const ASKED = {
  drag: 'dsp.room.dragHint',
  fedFront: 'dsp.room.fedFrontStage',
  title: 'dsp.room.title',
  unit: 'dB',
};
const say = (key: TranslationKey) => en[key];

const page = (
  desk: IDeviceDesk,
  room: IRoomSettings,
  state: TRoomLive = 'music',
) => (
  <DeviceDeskProvider value={desk}>
    <DspRoomDevice
      room={room}
      state={state}
      feed={roomFeedOf(state)}
      picked={undefined}
      onPick={jest.fn()}
      onAngle={jest.fn()}
      onDragStart={jest.fn()}
      onShape={jest.fn()}
      onCommit={jest.fn()}
    />
  </DeviceDeskProvider>
);

const own: IRoomSettings = { ...DSP_DEFAULTS.room, enabled: true };
const recorded: IRoomSettings = { ...own, recording: LIBRARY_ROOMS[0].key };

describe('the line a theme\u2019s device writes in the Room', () => {
  it('says what rests while a recorded room plays, and its own words after', () => {
    const desk = createDeviceDesk();
    const { rerender, unmount } = render(page(desk, own));
    expect(wordsAsked(ASKED, desk.instead, say)).toEqual({
      drag: en['dsp.room.dragHint'],
      fedFront: en['dsp.room.fedFrontStage'],
      title: en['dsp.room.title'],
      unit: 'dB',
    });

    const heard = jest.fn();
    desk.onSaid(heard);
    rerender(page(desk, recorded));
    // The board tells the device only when the desk says there is something.
    expect(heard).toHaveBeenCalled();
    const rests = en['dsp.room.recorded.resting'];
    expect(wordsAsked(ASKED, desk.instead, say)).toEqual({
      drag: rests,
      fedFront: rests,
      title: en['dsp.room.title'],
      unit: 'dB',
    });
    ROOM_FEED_NOTES.forEach((key) =>
      expect(desk.instead.get(key)).toBe('dsp.room.recorded.resting'),
    );

    rerender(page(desk, own));
    expect(desk.instead.size).toBe(0);
    rerender(page(desk, recorded));
    act(() => unmount());
    expect(desk.instead.size).toBe(0);
  });

  it('is told a recorded room from the app\u2019s own, and names no length of it', () => {
    const desk = createDeviceDesk();
    const speaker = () =>
      screen.getByRole('button', {
        hidden: true,
        name: new RegExp(`^${en['dsp.room.speakerName.FL']}, `),
      });
    const { rerender } = render(page(desk, own));
    expect(desk.controls.get('room.recorded')?.value).toBe(false);
    expect(speaker()).toHaveAccessibleName(/°, \d\.\d m$/);
    rerender(page(desk, recorded));
    expect(desk.controls.get('room.recorded')?.value).toBe(true);
    expect(speaker()).toHaveAccessibleName(/°$/);
  });

  it('says a recording is missing where it knows of a head alone', () => {
    const desk = createDeviceDesk();
    const told = () => desk.controls.get('room.state')?.value;
    const { rerender } = render(page(desk, recorded, 'no-recording'));
    // A state a device does not know it says as an engine that is not there.
    expect(told()).toBe('no-head');
    expect(
      wordsAsked({ live: 'dsp.room.live.noHead' }, desk.instead, say),
    ).toEqual({ live: en['dsp.room.recorded.missing'] });

    rerender(page(desk, own, 'no-head'));
    expect(told()).toBe('no-head');
    expect(
      wordsAsked({ live: 'dsp.room.live.noHead' }, desk.instead, say),
    ).toEqual({ live: en['dsp.room.live.noHead'] });
  });
});
