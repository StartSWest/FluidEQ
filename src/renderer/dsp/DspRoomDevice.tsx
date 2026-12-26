/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useSyncExternalStore, type KeyboardEvent } from 'react';
import {
  DSP_DEFAULTS,
  IRoomSettings,
  ROOM_SPEAKERS,
} from '../../common/dsp/chain';
import { roomSolo, withSolo, withoutSolo } from '../../common/dsp/roomSpeakers';
import {
  DeviceHand,
  useDeviceControl,
  useDeviceDrag,
  useDevicePlace,
  useDeviceReader,
  useDeviceSentence,
} from '../device/deviceStage';
import startRoomReader from '../device/readers/room';
import { useTranslation } from '../utils/I18nContext';
import DeviceKnob from './DeviceKnob';
import { metres, wrapAngle } from './roomGraphGeometry';
import {
  ROOM_PICKS,
  roomSpeakerNameKey,
  type TRoomPick,
} from './roomSpeakerNames';
import { ROOM_FEED_NOTES, type IRoomFeed } from './roomView';
import {
  readSystemDspChainResult,
  subscribeSystemDspChainResult,
} from './systemChain';
import type { TRoomLive } from './useRoomLive';

interface IDspRoomDeviceProps {
  room: IRoomSettings;
  state: TRoomLive;
  feed: IRoomFeed;
  picked: TRoomPick | undefined;
  onPick: (which: TRoomPick | undefined) => void;
  onAngle: (speaker: number, angleDeg: number, mirrored: boolean) => void;
  onDragStart: () => void;
  onShape: (next: Partial<IRoomSettings>) => void;
  onCommit: () => void;
}

const SPEAKERS = Array.from({ length: ROOM_SPEAKERS }, (_unused, at) => at);
/** Degrees a key walks the picked speaker, as on the page's own picture. */
const KEY_TURNS: Record<string, number | undefined> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  PageDown: -10,
  PageUp: 10,
};

/**
 * The devices were drawn before there were recorded rooms, and say a state
 * they do not know as an engine that is not there. A room without its
 * recording is drawn as one without its head, in its own words.
 */
const NO_HEAD_LINE = ['dsp.room.live.noHead'] as const;

/** What a device's own line can say of the speakers. */
const DEVICE_LINES = [...ROOM_FEED_NOTES, 'dsp.room.dragHint'] as const;

const withOne = <T,>(list: readonly T[], at: number, value: T): T[] =>
  list.map((entry, index) => (index === at ? value : entry));

const pickOf = (part: unknown): TRoomPick | undefined => {
  const id = (part as { id?: unknown } | null | undefined)?.id;
  return ROOM_PICKS.find((which) => which === id);
};

/**
 * The Room where a theme's device draws the page: the room it stands for,
 * the speakers walked round on its own picture, their one stop for the
 * keyboard, the angle turned by hand, and a strip for each speaker where the
 * device is a desk with one for each. The page's other controls find their
 * places by themselves.
 */
const DspRoomDevice = ({
  room,
  state: live,
  feed,
  picked,
  onPick,
  onAngle,
  onDragStart,
  onShape,
  onCommit,
}: IDspRoomDeviceProps) => {
  const { t } = useTranslation();
  const isMissing = live === 'no-recording';
  const state = isMissing ? 'no-head' : live;
  const now = useRef(state);
  now.current = state;
  const moved = useRef(false);
  const isOff = !room.enabled;
  /** A recorded room's speakers can be picked, and stand where they stood. */
  const isFixed = isOff || room.recording !== 0;
  const result = useSyncExternalStore(
    subscribeSystemDspChainResult,
    readSystemDspChainResult,
  );
  useDeviceReader(() => startRoomReader(() => now.current));
  useDeviceControl('room.angles', { value: room.angles });
  useDeviceControl('room.distances', { value: room.distances });
  useDeviceControl('room.levels', { value: room.levels });
  useDeviceControl('room.mutes', { value: room.mutes });
  useDeviceControl('room.renderer', { value: room.rendererVersion });
  // A drawing writes no length of a recorded room: the dials' figures would
  // be read as the real room's, which nobody wrote down.
  useDeviceControl('room.recorded', { value: room.recording !== 0 });
  // The still part of the picture shows who is fed: said as a value too, it
  // is drawn again when the stream changes.
  useDeviceControl('room.state', { value: state });
  useDeviceControl('room.updateRequired', {
    value: room.enabled && result === 'update-required',
  });
  useDeviceControl('speaker.pick', { value: picked ?? null });
  // A recorded room's dials rest and its speakers stay: the device's own line
  // says so, where it would say how to move them or which of them play.
  useDeviceSentence(
    DEVICE_LINES,
    room.recording === 0 ? undefined : 'dsp.room.recorded.resting',
  );
  useDeviceSentence(
    NO_HEAD_LINE,
    isMissing ? 'dsp.room.recorded.missing' : undefined,
  );

  useDeviceDrag('speakers', {
    takes: 'id',
    onTake: (part) => {
      if (!isOff) {
        onPick(pickOf(part));
      }
    },
    onDrag: (value, part, isAlone) => {
      const which = pickOf(part);
      const angle = (value as { angle?: unknown } | null)?.angle;
      if (
        isFixed ||
        typeof which !== 'number' ||
        !feed.fed[which] ||
        typeof angle !== 'number' ||
        !Number.isFinite(angle)
      ) {
        return;
      }
      if (!moved.current) {
        moved.current = true;
        onDragStart();
      }
      onAngle(which, wrapAngle(Math.round(angle)), !isAlone);
    },
    onEnd: () => {
      if (moved.current) {
        moved.current = false;
        onCommit();
      }
    },
  });

  const which = picked ?? 0;
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const at = ROOM_PICKS.indexOf(which);
      onPick(ROOM_PICKS[(at + step + ROOM_PICKS.length) % ROOM_PICKS.length]);
      return;
    }
    const turn = KEY_TURNS[event.key];
    if (
      turn !== undefined &&
      !isFixed &&
      typeof which === 'number' &&
      feed.fed[which]
    ) {
      event.preventDefault();
      onPick(which);
      onAngle(
        which,
        wrapAngle(room.angles[which] + turn),
        !(event.shiftKey || event.ctrlKey || event.metaKey),
      );
      onCommit();
    }
  };
  const spoken = [
    t(roomSpeakerNameKey(which)),
    ...(typeof which === 'number' ? [`${room.angles[which]}°`] : []),
    // Nobody wrote down how far a recorded room's speakers stood.
    ...(typeof which === 'number' && room.recording === 0
      ? [metres(room.distances[which])]
      : []),
  ].join(', ');

  const solo = roomSolo(room.mutes);
  const angleName = t('dsp.room.speaker.angle');
  const distanceName = t('dsp.room.speaker.distance');
  const levelName = t('dsp.room.speaker.level');
  const hasStrips = useDevicePlace('speaker.0.level') !== undefined;

  return (
    <>
      <DeviceHand id="speakers">
        <button
          type="button"
          aria-label={spoken}
          aria-pressed={picked !== undefined}
          disabled={isOff}
          onClick={() => onPick(which)}
          onKeyDown={onKeyDown}
        />
      </DeviceHand>
      <DeviceKnob
        id="speaker.angle"
        label={angleName}
        value={typeof which === 'number' ? room.angles[which] : 0}
        min={-180}
        max={180}
        step={1}
        unit="°"
        isDisabled={isFixed || typeof picked !== 'number'}
        onChange={(angle) => {
          if (typeof picked === 'number') {
            onShape({ angles: withOne(room.angles, picked, angle) });
          }
        }}
        onCommit={onCommit}
      />
      {hasStrips
        ? SPEAKERS.map((at) => {
            const name = t(roomSpeakerNameKey(at));
            const isSoloed = solo === at;
            return (
              <div key={at}>
                <DeviceHand
                  id={`speaker.${at}.pick`}
                  control={{ value: picked === at }}
                >
                  <button
                    type="button"
                    aria-label={name}
                    aria-pressed={picked === at}
                    disabled={isOff}
                    onClick={() => onPick(at)}
                  />
                </DeviceHand>
                <DeviceKnob
                  id={`speaker.${at}.angle`}
                  label={`${name} · ${angleName}`}
                  value={room.angles[at]}
                  min={-180}
                  max={180}
                  step={1}
                  unit="°"
                  isDisabled={isFixed}
                  onChange={(angle) => {
                    onPick(at);
                    onShape({ angles: withOne(room.angles, at, angle) });
                  }}
                  onCommit={onCommit}
                />
                <DeviceKnob
                  id={`speaker.${at}.distance`}
                  label={`${name} · ${distanceName}`}
                  value={room.distances[at]}
                  min={0.5}
                  max={6}
                  step={0.1}
                  unit="m"
                  defaultValue={room.distanceM}
                  isDisabled={isFixed}
                  onChange={(distance) => {
                    onPick(at);
                    onShape({
                      distances: withOne(room.distances, at, distance),
                    });
                  }}
                  onCommit={onCommit}
                />
                <DeviceKnob
                  id={`speaker.${at}.level`}
                  label={`${name} · ${levelName}`}
                  value={room.levels[at]}
                  min={-24}
                  max={12}
                  step={0.5}
                  unit="dB"
                  defaultValue={0}
                  isDisabled={isOff}
                  onChange={(level) => {
                    onPick(at);
                    onShape({ levels: withOne(room.levels, at, level) });
                  }}
                  onCommit={onCommit}
                />
                <DeviceHand
                  id={`speaker.${at}.mute`}
                  control={{ value: room.mutes[at] }}
                >
                  <button
                    type="button"
                    aria-label={`${name} · ${t('dsp.room.speaker.mute')}`}
                    aria-pressed={room.mutes[at]}
                    disabled={isOff}
                    onClick={() => {
                      onPick(at);
                      onShape({
                        mutes: withOne(room.mutes, at, !room.mutes[at]),
                      });
                      onCommit();
                    }}
                  />
                </DeviceHand>
                <DeviceHand
                  id={`speaker.${at}.solo`}
                  control={{
                    value: isSoloed,
                    text: { off: !isSoloed && !feed.fed[at] },
                  }}
                >
                  <button
                    type="button"
                    aria-label={`${name} · ${t('dsp.room.speaker.solo')}`}
                    aria-pressed={isSoloed}
                    disabled={isOff || (!isSoloed && !feed.fed[at])}
                    onClick={() => {
                      onPick(at);
                      onShape({
                        mutes: isSoloed
                          ? withoutSolo(room.mutes)
                          : withSolo(room.mutes, at),
                      });
                      onCommit();
                    }}
                  />
                </DeviceHand>
              </div>
            );
          })
        : undefined}
      {hasStrips ? (
        <>
          <DeviceHand
            id="speaker.sub.pick"
            control={{ value: picked === 'sub' }}
          >
            <button
              type="button"
              aria-label={t(roomSpeakerNameKey('sub'))}
              aria-pressed={picked === 'sub'}
              disabled={isOff}
              onClick={() => onPick('sub')}
            />
          </DeviceHand>
          <DeviceKnob
            id="speaker.sub.level"
            label={`${t(roomSpeakerNameKey('sub'))} · ${levelName}`}
            value={room.subDb}
            min={-12}
            max={12}
            step={0.5}
            unit="dB"
            defaultValue={DSP_DEFAULTS.room.subDb}
            isDisabled={isOff || !feed.subFed}
            onChange={(subDb) => {
              onPick('sub');
              onShape({ subDb });
            }}
            onCommit={onCommit}
          />
          <DeviceHand
            id="speaker.sub.mute"
            control={{
              value: room.mutes[ROOM_SPEAKERS],
              text: { off: !feed.subFed },
            }}
          >
            <button
              type="button"
              aria-label={`${t(roomSpeakerNameKey('sub'))} · ${t(
                'dsp.room.speaker.mute',
              )}`}
              aria-pressed={room.mutes[ROOM_SPEAKERS]}
              disabled={isOff || !feed.subFed}
              onClick={() => {
                onPick('sub');
                onShape({
                  mutes: withOne(
                    room.mutes,
                    ROOM_SPEAKERS,
                    !room.mutes[ROOM_SPEAKERS],
                  ),
                });
                onCommit();
              }}
            />
          </DeviceHand>
        </>
      ) : undefined}
    </>
  );
};

export default DspRoomDevice;
