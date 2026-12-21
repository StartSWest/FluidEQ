import fs from 'fs';
import type { IAccountConfig } from '../../common/accountConfig';
import {
  MAX_MEMBER_SCENE_FILE_BYTES,
  parseMemberScenePayload,
  type IMemberScenePayload,
} from '../../common/memberSceneFile';
import {
  isScenePackEnvelope,
  type IScenePack,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import storedScenePack from '../../common/sceneStoredPack';
import { worldKeptWhole } from '../../common/sceneWorldKept';
import { scenePartsOf } from '../plus/scenePartStore';
import { verifyMemberSceneEnvelope } from '../scenePackVerify';

/**
 * Sharing a member's scene: the server signs it on the way out, and the member
 * key verifies it on the way in.
 *
 * Signing is a round trip on purpose. It is the one step a modified app cannot
 * do without a paying account, which is what makes "only Plus members can
 * export" hold outside the official build. Offline, export says so; nothing
 * else in the Studio needs the network.
 */

export type TExportFailure =
  | 'offline'
  | 'signed-out'
  /** A server before the free Studio: only Plus members could export. */
  | 'not-entitled'
  /** The address is not confirmed yet, which sharing needs. */
  | 'unconfirmed'
  | 'banned'
  /**
   * A block the admin chose keeps this scene, or every scene of its maker,
   * from being signed until `blockedUntil` (server migration 0105).
   */
  | 'blocked-scene'
  | 'blocked-account'
  | 'terms'
  | 'rate-limited'
  | 'refused'
  /** Most of the scene is one of FluidEQ's own, which is only to learn from. */
  | 'official-copy'
  | 'server';

export type TSignOutcome =
  | { ok: true; envelope: IScenePackEnvelope }
  | { ok: false; reason: TExportFailure; blockedUntil?: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The refusal's word, and a block's end and scope when it carries one. */
const refusalOf = async (
  response: Response,
): Promise<{ word: string; blockedUntil?: string; blockScope?: unknown }> => {
  try {
    const body: unknown = await response.json();
    if (!isRecord(body)) {
      return { word: '' };
    }
    return {
      word: typeof body.error === 'string' ? body.error : '',
      ...(typeof body.blockedUntil === 'string' &&
      Number.isFinite(Date.parse(body.blockedUntil))
        ? { blockedUntil: body.blockedUntil, blockScope: body.blockScope }
        : {}),
    };
  } catch {
    return { word: '' };
  }
};

export const signMemberScene = async ({
  config,
  accessToken,
  pack,
  termsVersion,
  fetchImpl = fetch,
}: {
  config: IAccountConfig;
  accessToken: string;
  pack: IScenePack;
  termsVersion: number;
  fetchImpl?: typeof fetch;
}): Promise<TSignOutcome> => {
  let response: Response;
  try {
    response = await fetchImpl(`${config.apiUrl}/sign-member-scene`, {
      method: 'POST',
      headers: {
        apikey: config.supabaseAnonKey,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      // The service reads every control from `params` alone.
      body: JSON.stringify({ termsVersion, pack: storedScenePack(pack) }),
    });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (response.status === 401) {
    return { ok: false, reason: 'signed-out' };
  }
  if (!response.ok) {
    const { word, blockedUntil, blockScope } = await refusalOf(response);
    if (response.status === 403 && word === 'banned' && blockedUntil) {
      return {
        ok: false,
        reason: blockScope === 'scene' ? 'blocked-scene' : 'blocked-account',
        blockedUntil,
      };
    }
    if (response.status === 409 && word === 'terms_outdated') {
      return { ok: false, reason: 'terms' };
    }
    if (response.status === 403 && word === 'banned') {
      return { ok: false, reason: 'banned' };
    }
    if (response.status === 403 && word === 'unconfirmed') {
      return { ok: false, reason: 'unconfirmed' };
    }
    if (response.status === 403) {
      return { ok: false, reason: 'not-entitled' };
    }
    if (response.status === 429) {
      return { ok: false, reason: 'rate-limited' };
    }
    if (response.status === 422 && word === 'official_copy') {
      return { ok: false, reason: 'official-copy' };
    }
    if (response.status === 422 || response.status === 413) {
      return { ok: false, reason: 'refused' };
    }
    return { ok: false, reason: 'server' };
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, reason: 'server' };
  }
  const envelope = isRecord(body) ? body.envelope : undefined;
  // What came back must be a member file the app itself would import — a
  // server answering with something else is not a success.
  if (!isScenePackEnvelope(envelope)) {
    return { ok: false, reason: 'server' };
  }
  const payload = verifyMemberSceneEnvelope(envelope);
  if (!payload) {
    return { ok: false, reason: 'server' };
  }
  // The server signs the world its own reader rebuilt. One that does not
  // know a kind of object signs the rest without a word, and a file written
  // from it would lose that object for good: what was sent is counted
  // against what came back, and nothing is written short.
  if (!worldKeptWhole(storedScenePack(pack).world, signedWorldOf(payload))) {
    return { ok: false, reason: 'refused' };
  }
  return { ok: true, envelope };
};

/** The world inside a signed payload, as the JSON holds it. */
const signedWorldOf = (payload: string): unknown => {
  try {
    const parsed: unknown = JSON.parse(payload);
    return isRecord(parsed) && isRecord(parsed.pack)
      ? parsed.pack.world
      : undefined;
  } catch {
    return undefined;
  }
};

export type TReadFailure = 'unreadable' | 'changed';

export type TReadOutcome =
  | { ok: true; envelope: IScenePackEnvelope; payload: IMemberScenePayload }
  | { ok: false; reason: TReadFailure };

/**
 * What a member file says, once its signature verifies against the member key
 * and its pack passes every rule; nothing otherwise. The one door every shared
 * scene comes in through, whether from a file or from the gallery.
 */
export const openMemberEnvelope = (
  envelope: IScenePackEnvelope,
): IMemberScenePayload | null => {
  const payload = verifyMemberSceneEnvelope(envelope);
  return payload ? parseMemberScenePayload(payload, scenePartsOf) : null;
};

/**
 * A scene file somebody sent, or why it cannot be opened.
 *
 * "Unreadable" is not a scene file at all — a screenshot picked by mistake.
 * "Changed" is a scene file whose signature does not verify against the
 * member key: edited after export, or never exported through FluidEQ. The
 * difference matters to the sentence the member reads, not to what happens:
 * neither is imported.
 */
export const readMemberSceneFile = async (
  filePath: string,
): Promise<TReadOutcome> => {
  let text: string;
  try {
    const stats = await fs.promises.stat(filePath);
    if (!stats.isFile() || stats.size > MAX_MEMBER_SCENE_FILE_BYTES) {
      return { ok: false, reason: 'unreadable' };
    }
    text = await fs.promises.readFile(filePath, 'utf8');
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
  let envelope: unknown;
  try {
    envelope = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
  if (!isScenePackEnvelope(envelope)) {
    return { ok: false, reason: 'unreadable' };
  }
  const parsed = openMemberEnvelope(envelope);
  if (!parsed) {
    return { ok: false, reason: 'changed' };
  }
  return { ok: true, envelope, payload: parsed };
};
