import {
  createHmac,
  randomBytes as nodeRandomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { PIPE_TAG_CONTEXT } from '../../common/desktopShare/protocol';

/**
 * The channel's cryptography (spec §5.2): nonces, take ids, the HMAC-SHA256
 * proofs over `proofTranscript`'s strings, and the pipe's tag.
 *
 * SHARED WITH FLUIDEQ: copied byte for byte into FluidEQ at the same path.
 * Node only; no Electron.
 */

export type TRandomBytes = (size: number) => Uint8Array;

const base64Url = (bytes: Uint8Array): string =>
  Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString(
    'base64url',
  );

/** 32 random bytes, base64url without padding: 43 characters. */
export const newNonce = (randomBytes: TRandomBytes = nodeRandomBytes): string =>
  base64Url(randomBytes(32));

/** 16 random bytes, base64url without padding: 22 characters. */
export const newTakeId = (
  randomBytes: TRandomBytes = nodeRandomBytes,
): string => base64Url(randomBytes(16));

/** HMAC-SHA256 of the UTF-8 transcript, keyed with the raw key bytes. */
export const proofOf = (key: Uint8Array, transcript: string): string =>
  createHmac('sha256', key).update(transcript, 'utf8').digest('base64url');

/** Whether `proof` is the transcript's proof, compared in constant time. */
export function proofMatches(
  key: Uint8Array,
  transcript: string,
  proof: string,
): boolean {
  const expected = Buffer.from(proofOf(key, transcript), 'utf8');
  const given = Buffer.from(proof, 'utf8');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * The pipe name's tag (spec §5.2.1): the first 16 hex characters of
 * HMAC-SHA256(key, `PIPE_TAG_CONTEXT`). Only a process that can read the
 * key can know the name, so another Windows user cannot squat it.
 */
export const pipeTagOf = (key: Uint8Array): string =>
  createHmac('sha256', key)
    .update(PIPE_TAG_CONTEXT, 'utf8')
    .digest('hex')
    .slice(0, 16);
