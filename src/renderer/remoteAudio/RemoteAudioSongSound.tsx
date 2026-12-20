/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Translate } from '../../common/i18n';
import type {
  ILinkedSongSound,
  TRemoteSoundKind,
} from '../../common/remoteSongSound';
import type { TSavedSound } from '../../common/songSound';
import { remoteSongIdentity } from '../../common/songIdentity';
import type { ISongSoundNow } from '../audio/songSoundSession';
import { playingPresetName } from '../audio/songCardSound';
import { useTranslation } from '../utils/I18nContext';
import type { IRemoteAudioLink } from './remoteAudioState';

/**
 * The line on a lane that says a song travels with its sound (Ivan,
 * 2026-12-09: "also show in the shared audio page if the song is transmiting
 * a preset"): on the row of a computer whose song arrives with one, which
 * sound and whether it plays here or this computer's own does; on this
 * computer's row, the sound its own song goes out with.
 *
 * In the lane's quietest line, the one the lag readout uses — a label and
 * the preset set apart in the first ink — wrapping under the song on the
 * narrow card rather than cutting it.
 */

/** Whether a linked computer's sound plays here, as Auto EQ decided. */
export type TLinkedSoundVerdict = 'plays' | 'own';

/** The sound's name: its chain's, a factory chain's, or its EQ alone. */
export const songSoundName = (
  sound: TSavedSound,
  presetName: string | undefined,
  t: Translate,
): string => {
  if (presetName) {
    return presetName;
  }
  return sound.presetId === ''
    ? t('remoteAudio.sound.eqOnly')
    : playingPresetName(sound.presetId, t);
};

/**
 * What Auto EQ made of the sound a computer's song arrived with — but only
 * while that song is the one Auto EQ is deciding for: a computer whose song
 * is not on this computer's bar has its sound shown and nothing said about
 * it playing.
 */
export const linkedSoundVerdict = (
  link: Pick<IRemoteAudioLink, 'name' | 'nowPlaying' | 'linkedSound'>,
  now: Pick<ISongSoundNow, 'identity' | 'owner'>,
): TLinkedSoundVerdict | undefined => {
  if (!link.linkedSound || !link.nowPlaying || !now.identity) {
    return undefined;
  }
  const arriving = remoteSongIdentity(link.name, link.nowPlaying);
  if (arriving?.key !== now.identity.key) {
    return undefined;
  }
  if (now.owner === 'linked') {
    return 'plays';
  }
  return now.owner === 'song' || now.owner === 'album' ? 'own' : undefined;
};

const LABELS = {
  in: {
    song: 'remoteAudio.sound.inSong',
    album: 'remoteAudio.sound.inAlbum',
  },
  out: {
    song: 'remoteAudio.sound.outSong',
    album: 'remoteAudio.sound.outAlbum',
  },
} as const;

const RemoteAudioSongSound = ({
  direction,
  kind,
  name,
  verdict,
}: {
  direction: 'in' | 'out';
  kind: TRemoteSoundKind;
  name: string;
  verdict?: TLinkedSoundVerdict;
}) => {
  const { t } = useTranslation();
  return (
    <div
      className="remote-audio__lag remote-audio__lag--sound"
      title={t(
        direction === 'in'
          ? 'remoteAudio.sound.inHint'
          : 'remoteAudio.sound.outHint',
      )}
    >
      <span>
        {t(LABELS[direction][kind])} <strong title={name}>{name}</strong>
      </span>
      {verdict && (
        <span>
          {t(
            verdict === 'plays'
              ? 'remoteAudio.sound.playsHere'
              : 'remoteAudio.sound.ownPlays',
          )}
        </span>
      )}
    </div>
  );
};

/** The incoming line, from what a link's row already holds. */
export const LinkedSongSoundLine = ({
  sound,
  verdict,
}: {
  sound: ILinkedSongSound;
  verdict?: TLinkedSoundVerdict;
}) => {
  const { t } = useTranslation();
  return (
    <RemoteAudioSongSound
      direction="in"
      kind={sound.kind}
      name={songSoundName(sound.sound, sound.preset?.name, t)}
      verdict={verdict}
    />
  );
};

export default RemoteAudioSongSound;
