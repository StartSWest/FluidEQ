/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { isIP } from 'net';
import { modelImageSize } from '../../common/worldModelImages';

/**
 * A picture Higgsfield finished, fetched by main so the chat can show it
 * (`higgsfieldJobs.ts`). The window loads nothing from outside itself (its
 * CSP allows only its own files, data: and blob: pictures), and the address
 * came in a tool's answer, so main fetches it on these terms only:
 *
 * - a public https address: no other scheme, no user or password in it,
 *   never this computer or the local network by name or by number;
 * - redirects followed by hand, a few at most, each to an address that
 *   passes the same test: never down to http, never inward;
 * - a PNG, JPEG or WebP, by what the answer says it is, and its first
 *   bytes a header of that same kind that decodes to a size;
 * - no larger than `MAX_MADE_PICTURE_BYTES`, by what it says and by what
 *   arrives: it is read in pieces and dropped the moment it passes;
 * - until the chat lets it go: Stop, or its Claude Code ending, aborts
 *   the signal it is handed (`chatPicturesFlow.ts`). Never a time limit:
 *   FluidEQ forbids timers and deadlines outright, since a duration guesses
 *   at another machine's speed. The size cap bounds what arrives, and
 *   Node's own fetch drops a connection that stays silent for minutes.
 *
 * The bytes stay in memory: the chat keeps the picture as it keeps every
 * other one, made small and saved with the chat under the app's own data
 * (`chatPicture.ts`, `chatTranscript.ts`), and nothing is written beside
 * the scene. Bringing a scene's art in stays Claude's (the
 * fluideq-higgsfield skill).
 */

/** Higgsfield's 4K PNGs are 20 to 30 MB; nothing it makes is twice that. */
export const MAX_MADE_PICTURE_BYTES = 64 * 1024 * 1024;
const MOST_REDIRECTS = 3;
const PICTURE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

/** Names that are this computer or its network, never the internet's. */
const INWARD_NAME =
  /(^localhost$|\.localhost$|\.local$|\.internal$|\.lan$|\.home\.arpa$)/;

/** The address as main may fetch it, or undefined when it may not. */
export const madePictureAddress = (raw: string): URL | undefined => {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    // A number is never Higgsfield's CDN, and may be anything inside.
    isIP(host) !== 0 ||
    // One word alone is a name on the local network.
    !host.includes('.') ||
    INWARD_NAME.test(host)
  ) {
    return undefined;
  }
  return url;
};

export interface IMadePictureFetchDeps {
  fetch?: (input: string, init: RequestInit) => Promise<Response>;
  /** What ends the fetch: the chat letting it go. It has no other limit. */
  signal: AbortSignal;
}

const isRedirect = (status: number) =>
  status === 301 ||
  status === 302 ||
  status === 303 ||
  status === 307 ||
  status === 308;

/**
 * The body, unless it passes the cap; read in pieces into memory, dropped
 * past it. Not `arrayBuffer()`, which takes whatever a server without a
 * Content-Length sends before the cap can be judged; and never `pipeline`
 * to a file, which crashes inside Node's HTTP parser when the disk is
 * slower than the socket. Nothing here touches the disk.
 */
const readCapped = async (
  answer: Response,
): Promise<Uint8Array | undefined> => {
  if (!answer.body) {
    return undefined;
  }
  const reader = answer.body.getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    // Each piece waits on the one before: a stream is read in order.
    // eslint-disable-next-line no-await-in-loop
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > MAX_MADE_PICTURE_BYTES) {
      await reader.cancel();
      return undefined;
    }
    pieces.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  pieces.forEach((piece) => {
    bytes.set(piece, at);
    at += piece.byteLength;
  });
  return bytes;
};

/**
 * The picture at `address`, as its bytes, or undefined when it may not be
 * fetched, is not a picture, is too large, or could not be had. Never
 * throws.
 */
export const fetchMadePicture = async (
  address: string,
  { fetch = globalThis.fetch, signal }: IMadePictureFetchDeps,
): Promise<Uint8Array | undefined> => {
  try {
    let url = madePictureAddress(address);
    for (let hop = 0; url && hop <= MOST_REDIRECTS; hop += 1) {
      // Each hop is asked only once the one before has said where to go.
      // eslint-disable-next-line no-await-in-loop
      const answer = await fetch(url.href, {
        redirect: 'manual',
        signal,
        credentials: 'omit',
      });
      if (isRedirect(answer.status)) {
        const onward = answer.headers.get('location');
        // eslint-disable-next-line no-await-in-loop
        await answer.body?.cancel();
        url = onward
          ? madePictureAddress(new URL(onward, url).href)
          : undefined;
      } else {
        if (!answer.ok) {
          // eslint-disable-next-line no-await-in-loop
          await answer.body?.cancel();
          return undefined;
        }
        const type = (answer.headers.get('content-type') ?? '')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const said = Number(answer.headers.get('content-length') ?? '0');
        if (!PICTURE_TYPES.has(type) || said > MAX_MADE_PICTURE_BYTES) {
          // eslint-disable-next-line no-await-in-loop
          await answer.body?.cancel();
          return undefined;
        }
        // eslint-disable-next-line no-await-in-loop
        const bytes = await readCapped(answer);
        return bytes && modelImageSize(bytes, type) ? bytes : undefined;
      }
    }
    return undefined;
  } catch {
    // Offline, refused, cut off or let go: no picture to show.
    return undefined;
  }
};
