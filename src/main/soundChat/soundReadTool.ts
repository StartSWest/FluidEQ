/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type {
  TSoundAnswer,
  TSoundAskWhat,
} from '../../common/soundChat/soundChat';
import type { IMcpToolResult } from '../studioAgent/mcpProtocol';
import type { ISoundTrack } from './soundTools';

/**
 * `read_sound`: the window's reading of the sound, with what the Library
 * knows of the song playing added to its `music` - the album's name, the
 * genre, the year - which the player's own note of the song does not carry.
 * Asked "let's tune the current album", Ivan's Codex answered "which album?"
 * (2026-12-15): nothing it could read named what was playing.
 */

export interface ISoundReadToolDeps {
  ask(what: TSoundAskWhat): Promise<TSoundAnswer>;
  track(id: string): ISoundTrack | undefined;
  said(value: unknown): IMcpToolResult;
  failed(reason: string): IMcpToolResult;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The Library's tags of the song `music.track` names, beside it. */
export const withLibraryTags = (
  read: unknown,
  track: ISoundReadToolDeps['track'],
): unknown => {
  if (!isRecord(read) || !isRecord(read.music)) {
    return read;
  }
  const { music } = read;
  const found =
    typeof music.track === 'string' ? track(music.track) : undefined;
  if (!found) {
    return read;
  }
  return {
    ...read,
    music: {
      ...music,
      ...(found.album ? { albumName: found.album } : {}),
      ...(found.genre ? { genre: found.genre } : {}),
      ...(found.year ? { year: found.year } : {}),
    },
  };
};

const createReadSound =
  ({ ask, track, said, failed }: ISoundReadToolDeps) =>
  async (): Promise<IMcpToolResult> => {
    const answer = await ask({ what: 'read' });
    return answer.ok
      ? said(withLibraryTags(answer.value, track))
      : failed(answer.reason);
  };

export default createReadSound;
