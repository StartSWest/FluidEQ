/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import { DSP_DEFAULTS, IRoomSettings } from '../../../common/dsp/chain';
import { ENGINE_RECORDED_ROOMS_SINCE } from '../../../common/dsp/engineLine';
import { LIBRARY_ROOMS } from '../../../common/dsp/recordedRooms';
import type { IOwnRoom, TRoomPickAnswer } from '../../../common/dsp/roomImport';
import en from '../../../common/i18n/en';
import DspRoomCard from '../../../renderer/dsp/DspRoomCard';
import type { TRoomLive } from '../../../renderer/dsp/useRoomLive';
import { forgetRoomSource } from '../../../renderer/dsp/roomProfileMemory';
import { setOwnRooms } from '../../../renderer/dsp/rooms/ownRoomsStore';

const DEN: IOwnRoom = {
  key: 700000001,
  name: 'Den',
  speakers: ['FL', 'FR'],
  ownEars: true,
};

let kept: IOwnRoom[] = [];
let answer: TRoomPickAnswer = { kind: 'cancelled' };
const keep = jest.fn();
jest.mock('../../../renderer/utils/equalizerApi', () => ({
  ...jest.requireActual('../../../renderer/utils/equalizerApi'),
  readOwnRooms: () => Promise.resolve(kept),
  pickOwnRoom: () => Promise.resolve(answer),
  keepOwnRoom: (...args: unknown[]) => keep(...args),
  removeOwnRoom: (key: number) => {
    kept = kept.filter((room) => room.key !== key);
    return Promise.resolve(kept);
  },
}));

const NEW_ENOUGH = '1.42.0.0';
let dllVersion = NEW_ENOUGH;
jest.mock('../../../renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => ({ engine: 'fluid', fluid: { dllVersion } }),
}));

let headset: string | undefined;
jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('../../../renderer/utils/FluidEqContext'),
  useFluidEqLayers: () => ({ headset }),
}));

const [bbc] = LIBRARY_ROOMS;

const Page = ({
  start,
  seen,
  state = '7.1',
}: {
  start: IRoomSettings;
  seen: (room: IRoomSettings) => void;
  state?: TRoomLive;
}) => {
  const [room, setRoom] = useState(start);
  return (
    <DspRoomCard
      room={room}
      live={{ state, channels: 8 }}
      onPatch={(next) => {
        seen(next);
        setRoom(next);
      }}
      onCommit={() => undefined}
      onToggle={() => undefined}
    />
  );
};

const renderPage = (next: Partial<IRoomSettings> = {}) => {
  const rooms: IRoomSettings[] = [];
  render(
    <Page
      start={{ ...DSP_DEFAULTS.room, enabled: true, ...next }}
      seen={(room) => rooms.push(room)}
    />,
  );
  return { last: () => rooms[rooms.length - 1] };
};

const openPicker = () =>
  fireEvent.click(screen.getByRole('button', { name: en['dsp.room.presets'] }));
const openDialog = (door: 'mine' | 'library') => {
  openPicker();
  fireEvent.click(
    screen.getByRole('button', { name: en[`dsp.room.recorded.${door}`] }),
  );
  return screen.getByRole('dialog');
};
const press = async (inside: HTMLElement, name: string) =>
  act(async () => {
    fireEvent.click(within(inside).getByRole('button', { name }));
  });

beforeEach(() => {
  kept = [];
  answer = { kind: 'cancelled' };
  dllVersion = NEW_ENOUGH;
  headset = undefined;
  keep.mockReset();
  window.localStorage.clear();
  forgetRoomSource();
  act(() => setOwnRooms([]));
});

describe('a recorded room in the picker', () => {
  it('plays as it was recorded, whatever the dials were at', () => {
    const { last } = renderPage({
      ambienceMix: 0.2,
      levels: [3, 0, 0, 0, 0, 0, 0],
    });
    openPicker();
    fireEvent.click(screen.getByText(bbc.name));
    expect(last()).toMatchObject({
      recording: bbc.key,
      enabled: true,
      rendererVersion: 2,
      earlyReflectionDb: 0,
      ambienceMix: 1,
      ambienceDecayS: 1.8,
      ambienceDampingHz: 12000,
      bassManagement: false,
      musicUpmix: false,
      levels: [0, 0, 0, 0, 0, 0, 0],
      angles: [-30, 30, 0, -90, 90, -135, 135],
    });
  });

  it('is left for a room of the app\u2019s own', () => {
    const { last } = renderPage({ recording: bbc.key, rendererVersion: 2 });
    openPicker();
    fireEvent.click(screen.getByText(en['dsp.room.profile.referenceV2']));
    expect(last().recording).toBe(0);
  });

  it('rests what the recording brings, and nothing else', () => {
    renderPage({
      recording: bbc.key,
      rendererVersion: 2,
      ambienceMix: 1,
      presetId: 'custom',
    });
    const dial = (
      key:
        | 'dsp.room.distance'
        | 'dsp.room.size'
        | 'dsp.room.walls'
        | 'dsp.room.quick.space'
        | 'dsp.room.quick.ambience'
        | 'dsp.room.tune.decay',
    ) => screen.getAllByRole('slider', { name: en[key] })[0];
    (['dsp.room.distance', 'dsp.room.size', 'dsp.room.walls'] as const).forEach(
      (key) => expect(dial(key)).toBeDisabled(),
    );
    (
      [
        'dsp.room.quick.space',
        'dsp.room.quick.ambience',
        'dsp.room.tune.decay',
      ] as const
    ).forEach((key) => expect(dial(key)).toBeEnabled());
    expect(
      screen.getByRole('button', { name: en['dsp.room.fitView.start'] }),
    ).toBeDisabled();
    expect(
      screen
        .getAllByRole('status')
        .some((one) => one.textContent === en['dsp.room.recorded.resting']),
    ).toBe(true);
  });

  /** What the plan says of the room, and of its centre speaker. */
  const plan = () => {
    const drawn = screen.getByRole('group', {
      name: en['dsp.room.graphLabel'],
    });
    const centre = within(drawn).getByRole('button', {
      name: new RegExp(`^${en['dsp.room.speakerName.C']}`),
    });
    return {
      figures: drawn.textContent?.match(/[\d.]+ m/g) ?? [],
      spoken: centre.getAttribute('aria-label'),
      hint: screen.getByText(en['dsp.room.dragHint']),
    };
  };

  it('draws how large a room of the app\u2019s is, and how to move a speaker', () => {
    renderPage();
    const { figures, spoken, hint } = plan();
    expect(figures).toHaveLength(2);
    expect(spoken).toMatch(/[\d.]+ m/);
    expect(hint).toBeVisible();
  });

  it('claims no size for a recorded one, and offers no speaker to drag', () => {
    renderPage({ recording: bbc.key, rendererVersion: 2 });
    const { figures, spoken, hint } = plan();
    // Nobody measured the real room, so no figure may be read as its size.
    expect(figures).toHaveLength(0);
    expect(spoken).not.toMatch(/[\d.]+ m/);
    // Still in its place, found and not shown: gone, it made the plan grow.
    expect(hint).not.toBeVisible();
  });

  it('says when the engine is too old to play it', () => {
    const [major, minor] = ENGINE_RECORDED_ROOMS_SINCE;
    dllVersion = `${major}.${minor - 1}.0.0`;
    renderPage({ recording: bbc.key, rendererVersion: 2 });
    expect(
      screen.getByText(en['dsp.room.recorded.engineOld']),
    ).toBeInTheDocument();
  });

  it('says nothing of the engine for the app\u2019s own rooms, or a new one', () => {
    renderPage({ recording: bbc.key, rendererVersion: 2 });
    expect(
      screen.queryByText(en['dsp.room.recorded.engineOld']),
    ).not.toBeInTheDocument();
  });
});

describe('a room whose recording is gone', () => {
  const showUnplayed = async (room: Partial<IRoomSettings>) => {
    // Main has written the rack with the Room off, and the engine says so.
    await act(async () => {
      render(
        <Page
          start={{ ...DSP_DEFAULTS.room, enabled: true, ...room }}
          seen={() => undefined}
          state="off"
        />,
      );
    });
  };
  const missing = () => screen.queryByText(en['dsp.room.recorded.missing']);
  const off = () => screen.queryByText(en['dsp.room.live.off']);

  it('is said to be missing, not off, once its file was thrown away', async () => {
    // Read while the file was there, thrown away since.
    act(() => setOwnRooms([DEN]));
    await showUnplayed({ recording: DEN.key, rendererVersion: 2 });
    expect(missing()).toBeInTheDocument();
    expect(off()).not.toBeInTheDocument();
  });

  it('is only off while the room is there, or is one of the app\u2019s', async () => {
    kept = [DEN];
    await showUnplayed({ recording: DEN.key, rendererVersion: 2 });
    expect(off()).toBeInTheDocument();
    expect(missing()).not.toBeInTheDocument();
    cleanup();
    await showUnplayed({ recording: bbc.key, rendererVersion: 2 });
    expect(off()).toBeInTheDocument();
    cleanup();
    await showUnplayed({});
    expect(off()).toBeInTheDocument();
  });
});

describe('the library', () => {
  it('names who recorded a room and on what terms, and plays it', async () => {
    const { last } = renderPage();
    const dialog = openDialog('library');
    fireEvent.click(within(dialog).getByText(LIBRARY_ROOMS[1].name));
    expect(
      within(dialog).getByRole('link', { name: LIBRARY_ROOMS[1].licence }),
    ).toHaveAttribute('href', LIBRARY_ROOMS[1].licenceUrl);
    expect(within(dialog).getByText(/Bernsch\u00fctz/)).toBeInTheDocument();
    await press(dialog, en['dsp.room.recorded.use']);
    expect(last().recording).toBe(LIBRARY_ROOMS[1].key);
  });
});

describe('a listener\u2019s own rooms', () => {
  const opened: TRoomPickAnswer = {
    kind: 'opened',
    preview: {
      token: 4,
      name: 'Studio B',
      speakers: [
        ['FL', 'left.wav'],
        ['FR', 'left.wav'],
      ],
      mirrored: ['FR'],
      leftOut: true,
    },
  };

  it('shows what it understood, then keeps and plays the room', async () => {
    const { last } = renderPage();
    const dialog = openDialog('mine');
    expect(
      within(dialog).getByText(en['dsp.room.recorded.empty']),
    ).toBeInTheDocument();
    answer = opened;
    await press(dialog, en['dsp.room.recorded.pickFiles']);
    expect(within(dialog).getAllByText('left.wav')).toHaveLength(2);
    expect(
      within(dialog).getByText(en['dsp.room.recorded.mirrored']),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(en['dsp.room.recorded.leftOut']),
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole('textbox'), {
      target: { value: 'My den' },
    });
    fireEvent.click(
      within(dialog).getByLabelText(en['dsp.room.recorded.ownEars']),
    );
    kept = [{ ...DEN, name: 'My den' }];
    keep.mockResolvedValue(kept[0]);
    await press(dialog, en['dsp.room.recorded.save']);
    expect(keep).toHaveBeenCalledWith(4, 'My den', true);
    expect(last().recording).toBe(DEN.key);
    expect(within(dialog).getAllByText('My den').length).toBeGreaterThan(0);
  });

  it('says why a file is no room, and keeps the dialog', async () => {
    renderPage();
    const dialog = openDialog('mine');
    answer = { kind: 'refused', reason: 'one-ear' };
    await press(dialog, en['dsp.room.recorded.pickFiles']);
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      en['dsp.room.recorded.refused.oneEar'],
    );
    answer = { kind: 'unreadable', message: 'That WAV file is truncated.' };
    await press(dialog, en['dsp.room.recorded.pickFolder']);
    expect(within(dialog).getByRole('alert')).toHaveTextContent('truncated');
  });

  it('warns of headphones corrected twice, only when they are', () => {
    act(() => setOwnRooms([DEN]));
    headset = 'sennheiser:hd650';
    renderPage();
    expect(
      within(openDialog('mine')).getByText(en['dsp.room.recorded.doubled']),
    ).toBeInTheDocument();
  });

  it('leaves the page in another room when the one playing is removed', async () => {
    act(() => setOwnRooms([DEN]));
    kept = [DEN];
    const { last } = renderPage({ recording: DEN.key, rendererVersion: 2 });
    const dialog = openDialog('mine');
    expect(
      within(dialog).queryByText(en['dsp.room.recorded.doubled']),
    ).not.toBeInTheDocument();
    await press(dialog, en['dsp.room.recorded.remove']);
    expect(last().recording).toBe(0);
    expect(
      within(dialog).getByText(en['dsp.room.recorded.empty']),
    ).toBeInTheDocument();
  });
});
