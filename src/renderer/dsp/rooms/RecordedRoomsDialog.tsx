/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  LIBRARY_ROOMS,
  libraryRoomOf,
} from '../../../common/dsp/recordedRooms';
import type {
  TRoomPickAnswer,
  TRoomPickKind,
  TRoomRefusal,
} from '../../../common/dsp/roomImport';
import type { TranslationKey } from '../../../common/i18n/en';
import DialogFrame from '../../components/DialogFrame';
import MenuIcon from '../../icons/MenuIcon';
import {
  keepOwnRoom,
  pickOwnRoom,
  readOwnRooms,
  removeOwnRoom,
} from '../../utils/equalizerApi';
import { useTranslation } from '../../utils/I18nContext';
import SegmentedControl from '../../widgets/SegmentedControl';
import { setOwnRooms, useOwnRooms } from './ownRoomsStore';
import { recordedAngles } from './recordedRoom';
import RoomDetail, { speakerCount } from './RoomDetail';
import RoomImport from './RoomImport';
import RoomPlan from './RoomPlan';

export type TRoomsTab = 'mine' | 'library';

const REFUSALS: Readonly<Record<TRoomRefusal, TranslationKey>> = {
  'one-ear': 'dsp.room.recorded.refused.oneEar',
  'unknown-channels': 'dsp.room.recorded.refused.channels',
  'mixed-files': 'dsp.room.recorded.refused.mixed',
  'no-front-pair': 'dsp.room.recorded.refused.noFront',
  'no-room': 'dsp.room.recorded.refused.noRoom',
  'too-deep': 'dsp.room.recorded.refused.noRoom',
  'unsafe-path': 'dsp.room.recorded.refused.network',
  'missing-file': 'dsp.room.recorded.refused.missingFile',
  'no-files': 'dsp.room.recorded.refused.noFiles',
  'too-many-files': 'dsp.room.recorded.refused.tooLarge',
  'file-too-large': 'dsp.room.recorded.refused.tooLarge',
};

interface IRecordedRoomsDialogProps {
  opensAt: TRoomsTab;
  /** The recorded room that plays, or 0. */
  playing: number;
  onUse: (key: number) => void;
  /** The room that plays was taken away: the page needs another. */
  onGone: () => void;
  onClose: () => void;
}

/**
 * Recorded rooms, in two lists on one dialog: the ones the app brings, each
 * with who recorded it, and the listener's own, brought from their disk.
 */
const RecordedRoomsDialog = ({
  opensAt,
  playing,
  onUse,
  onGone,
  onClose,
}: IRecordedRoomsDialogProps) => {
  const { t } = useTranslation();
  const own = useOwnRooms();
  const [tab, setTab] = useState<TRoomsTab>(opensAt);
  const [chosen, setChosen] = useState(playing);
  const [picked, setPicked] = useState<TRoomPickAnswer>({ kind: 'cancelled' });
  const [failure, setFailure] = useState('');

  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => closeOnEscape(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** What a request to main failed with, said in the dialog. */
  const saying = async (work: () => Promise<void>) => {
    setFailure('');
    try {
      await work();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    }
  };
  const pick = (kind: TRoomPickKind) =>
    saying(async () => {
      const answer = await pickOwnRoom(kind);
      // A dialog closed with nothing chosen leaves what was there.
      if (answer.kind !== 'cancelled') {
        setPicked(answer);
      }
    });
  const remove = (key: number) =>
    saying(async () => {
      setOwnRooms(await removeOwnRoom(key));
      if (key === playing) {
        onGone();
      }
    });

  const list = tab === 'library' ? LIBRARY_ROOMS : own;
  const isImporting = tab === 'mine' && picked.kind !== 'cancelled';
  const library =
    tab === 'library' ? (libraryRoomOf(chosen) ?? LIBRARY_ROOMS[0]) : undefined;
  const mine =
    tab === 'mine' && !isImporting
      ? (own.find((room) => room.key === chosen) ?? own[0])
      : undefined;
  const shown = library ?? mine;

  let refusal = failure;
  if (tab === 'mine' && refusal === '') {
    if (picked.kind === 'refused') {
      refusal = t(REFUSALS[picked.reason]);
    } else if (picked.kind === 'unreadable') {
      refusal = picked.message;
    }
  }

  return createPortal(
    <div
      className="dsp-import-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <DialogFrame
        className="recorded-rooms"
        icon={<MenuIcon name="surround" />}
        title={t('dsp.room.recorded.title')}
        titleId="recorded-rooms-title"
        description={t('dsp.room.recorded.hint')}
        onClose={onClose}
        closeLabel={t('support.close')}
        rail={
          <div className="recorded-rooms__rail">
            <SegmentedControl
              name={t('dsp.room.recorded.title')}
              value={tab}
              options={[
                { value: 'mine', label: t('dsp.room.recorded.mine') },
                { value: 'library', label: t('dsp.room.recorded.library') },
              ]}
              onChange={(next) => {
                setTab(next === 'mine' ? 'mine' : 'library');
                setFailure('');
              }}
            />
            <ul className="recorded-rooms__list">
              {list.map((room) => (
                <li key={room.key}>
                  <button
                    type="button"
                    className="recorded-rooms__row"
                    aria-pressed={shown?.key === room.key}
                    onClick={() => {
                      setChosen(room.key);
                      setPicked({ kind: 'cancelled' });
                    }}
                  >
                    <RoomPlan
                      speakers={recordedAngles(
                        room.key,
                        'ownEars' in room ? room.speakers : undefined,
                      )}
                    />
                    <span>
                      <strong>{room.name}</strong>
                      <small>
                        {'place' in room
                          ? room.place
                          : speakerCount(t, room.speakers.length)}
                      </small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        }
        footer={
          tab === 'mine' ? (
            <div className="dialog-frame__actions">
              <button
                type="button"
                className="button small subtle"
                onClick={() => pick('folder')}
              >
                {t('dsp.room.recorded.pickFolder')}
              </button>
              <button
                type="button"
                // Loud while bringing a room is the thing to do; once there
                // is one to use or to save, that button is the loud one.
                className={`button small${
                  own.length === 0 && picked.kind !== 'opened' ? '' : ' subtle'
                }`}
                onClick={() => pick('files')}
              >
                {t('dsp.room.recorded.pickFiles')}
              </button>
            </div>
          ) : undefined
        }
      >
        {refusal !== '' ? (
          <p className="recorded-room__refusal" role="alert">
            {refusal}
          </p>
        ) : undefined}
        {tab === 'mine' && picked.kind === 'opened' ? (
          <RoomImport
            key={picked.preview.token}
            preview={picked.preview}
            onKeep={async (name, ownEars) => {
              const room = await keepOwnRoom(
                picked.preview.token,
                name,
                ownEars,
              );
              setOwnRooms(await readOwnRooms());
              setChosen(room.key);
              setPicked({ kind: 'cancelled' });
              onUse(room.key);
              return room;
            }}
          />
        ) : undefined}
        {library !== undefined ? (
          <RoomDetail
            library={library}
            isPlaying={library.key === playing}
            onUse={() => onUse(library.key)}
          />
        ) : undefined}
        {mine !== undefined ? (
          <RoomDetail
            own={mine}
            isPlaying={mine.key === playing}
            onUse={() => onUse(mine.key)}
            onRemove={() => remove(mine.key)}
          />
        ) : undefined}
        {tab === 'mine' && shown === undefined && picked.kind !== 'opened' ? (
          <div className="recorded-rooms__empty">
            <RoomPlan speakers={[]} />
            <strong>{t('dsp.room.recorded.empty')}</strong>
            <p>{t('dsp.room.recorded.pickHint')}</p>
          </div>
        ) : undefined}
      </DialogFrame>
    </div>,
    document.body,
  );
};

export default RecordedRoomsDialog;
