/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAccountSession } from '../account/session';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';

/**
 * THE LINE: the server says that something is new, so nobody has to ask (Ivan,
 * 2026-12-28: "que sea el servidor que empuje las nuevas cosas").
 *
 * One WebSocket for each FluidEQ whose window is shown and whose account is
 * signed in; none in the tray. FluidEQ only listens. The first word, as the
 * line opens, says how every list stands now, so what was pushed while nobody
 * listened is found there too (`listingWords.ts` compares).
 *
 * It is not Supabase's Realtime, which closes whoever says nothing for a
 * minute (`accountPush.ts`): the other end sleeps with the line open and wants
 * no heartbeat, which here would be a timer.
 *
 * NOTHING DEPENDS ON IT. Refused, full or off, `isLive` says no and the lists
 * go by their age, as they would with no line at all. One that had opened and
 * dropped is opened again at once, `MAX_REOPENS` times for each come-back; one
 * that never opened waits for the next (`comeBackSignals.ts`).
 */

/** "There are none for now." */
export const LINE_OFF = 4001;

export const MAX_REOPENS = 30;

/**
 * How long the server is not asked again for a line it did not give, and how
 * long a silent line is believed. A computer that slept, or changed network,
 * may hold one the other end let go of long ago, and hear nothing of it: when
 * somebody comes back to a line that has said nothing for this long, another
 * is opened, and the old one closed once the new one has spoken. By the
 * clock, looked at when they come back; nothing counts down.
 */
export const LINE_BELIEVED_MS = 15 * 60_000;

const TICKET_HEADER = 'x-listing-ticket';
/** A word is some two hundred characters. */
const MAX_WORD_LENGTH = 4_096;
const MAX_TEXT_LENGTH = 2_048;

/** What the server says of its lists. One left out says nothing of that list. */
export interface IListingWord {
  looks?: number;
  gallery?: string;
}

export interface IListingLine {
  /** Somebody is at the window: a line, and a fresh allowance of reopenings. */
  comeBack(): void;
  /** The window went to the tray, or the app is closing: no line. */
  close(): void;
  /** Another account, or nobody: its line and its ticket go. */
  identityChanged(): void;
  /** Whether the server is telling this app what changes. */
  isLive(): boolean;
}

export interface IListingLineDeps {
  session: Pick<IAccountSession, 'state'>;
  /** The account's token, or undefined when it cannot be had now. */
  auth: () => Promise<IGalleryAuth | undefined>;
  isWindowShown: () => boolean;
  onWord: (word: IListingWord) => void;
  createSocket?: (url: string, headers: Record<string, string>) => WebSocket;
  now?: () => number;
  logger?: { info(message: string): void; warn(message: string): void };
}

interface ITicket {
  url: string;
  ticket: string;
  goodUntil: number;
}

interface ILine {
  socket: WebSocket;
  url: string;
  /** When it was tried: one that never says a word is not waited for either. */
  triedAt: number;
  /** When it last spoke; undefined until its first word, which is what opens it. */
  heardAt?: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === 'string' &&
  value.length > 0 &&
  value.length <= MAX_TEXT_LENGTH
    ? value
    : undefined;

const revOf = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) ? value : undefined;

/** An address and a ticket good for so many seconds, or undefined. */
const ticketOf = (
  url: unknown,
  ticket: unknown,
  seconds: unknown,
  now: number,
): ITicket | undefined => {
  const address = textOf(url);
  const pass = textOf(ticket);
  return address?.startsWith('wss://') &&
    pass &&
    typeof seconds === 'number' &&
    seconds > 0
    ? { url: address, ticket: pass, goodUntil: now + seconds * 1000 }
    : undefined;
};

const readWord = (data: unknown): Record<string, unknown> | undefined => {
  if (typeof data !== 'string' || data.length > MAX_WORD_LENGTH) {
    return undefined;
  }
  try {
    const said: unknown = JSON.parse(data);
    return isRecord(said) ? said : undefined;
  } catch {
    return undefined;
  }
};

/** Node's own WebSocket takes headers, which the browser's typing does not know. */
type TSocketWithHeaders = new (
  url: string,
  options: { headers: Record<string, string> },
) => WebSocket;

export const openSocket = (url: string, headers: Record<string, string>) =>
  new (WebSocket as unknown as TSocketWithHeaders)(url, { headers });

export const createListingLine = ({
  session,
  auth,
  isWindowShown,
  onWord,
  createSocket = openSocket,
  now = Date.now,
  logger,
}: IListingLineDeps): IListingLine => {
  /** The line in use: open, or the only one on its way. */
  let line: ILine | undefined;
  /** One on its way to take the place of `line`, which goes on until it speaks. */
  let next: ILine | undefined;
  let ticket: ITicket | undefined;
  /** When the server last answered a question for a ticket. */
  let askedAt = -Infinity;
  let reopens = 0;
  /** Moves with the account and with every closing: what was asked before is void. */
  let turn = 0;
  let isOpening = false;

  const accountId = () => session.state().identity?.id;
  const isWanted = () => accountId() !== undefined && isWindowShown();
  const isLive = () => line?.heardAt !== undefined;

  /** The server's ticket, asked for at most once in `LINE_BELIEVED_MS`. */
  const askTicket = async (): Promise<ITicket | undefined> => {
    const since = now() - askedAt;
    if (since >= 0 && since < LINE_BELIEVED_MS) {
      return undefined;
    }
    const mine = turn;
    const token = await auth();
    if (!token || mine !== turn) {
      return undefined;
    }
    try {
      const response = await rpc(token, 'listing_line', {});
      if (mine === turn) {
        // Offline throws before this: it is asked again at the next event.
        askedAt = now();
      }
      const said: unknown = response.ok ? await response.json() : undefined;
      return isRecord(said)
        ? ticketOf(said.url, said.ticket, said.expiresIn, now())
        : undefined;
    } catch {
      return undefined;
    }
  };

  /** The ticket to open with, taken: each is used once. */
  const takeTicket = async (): Promise<ITicket | undefined> => {
    const kept = ticket;
    ticket = undefined;
    return kept && kept.goodUntil > now() ? kept : askTicket();
  };

  const listen = (taken: ITicket) => {
    const mine: ILine = {
      url: taken.url,
      triedAt: now(),
      socket: createSocket(taken.url, { [TICKET_HEADER]: taken.ticket }),
    };
    if (line) {
      next = mine;
    } else {
      line = mine;
    }

    mine.socket.addEventListener('message', (event: MessageEvent) => {
      const said = readWord(event.data);
      if (!said || (mine !== line && mine !== next)) {
        return;
      }
      if (mine === next) {
        const old = line;
        line = mine;
        next = undefined;
        old?.socket.close();
      }
      if (mine.heardAt === undefined) {
        logger?.info('The server is telling this FluidEQ what is new.');
      }
      mine.heardAt = now();
      ticket = ticketOf(mine.url, said.again, said.againFor, now()) ?? ticket;
      const looks = revOf(said.looks);
      const gallery = textOf(said.gallery);
      onWord({
        ...(looks === undefined ? {} : { looks }),
        ...(gallery === undefined ? {} : { gallery }),
      });
    });

    // A failure is always followed by the close, which decides.
    mine.socket.addEventListener('error', () => undefined);

    mine.socket.addEventListener('close', (event: CloseEvent) => {
      if (mine === next) {
        // The new one could not be had, so nor is the old one there any more
        // as far as anybody can tell.
        const old = line;
        next = undefined;
        line = undefined;
        old?.socket.close();
        return;
      }
      if (mine !== line) {
        return;
      }
      line = undefined;
      if (event.code === LINE_OFF) {
        ticket = undefined;
        next?.socket.close();
        next = undefined;
        return;
      }
      if (next) {
        // Its place was being taken already.
        line = next;
        next = undefined;
        return;
      }
      if (mine.heardAt !== undefined && reopens < MAX_REOPENS) {
        reopens += 1;
        open();
      }
    });
  };

  const open = () => {
    if (isOpening || next || !isWanted()) {
      return;
    }
    isOpening = true;
    const mine = turn;
    takeTicket()
      .then((taken) => {
        if (mine !== turn) {
          return undefined;
        }
        if (taken && isWanted()) {
          listen(taken);
        } else if (line && !taken) {
          // No way to try the old one, so it is not believed either.
          const old = line;
          line = undefined;
          old.socket.close();
        }
        return undefined;
      })
      .catch((error: unknown) => {
        logger?.warn(`The server's line could not be opened: ${String(error)}`);
      })
      .finally(() => {
        if (mine === turn) {
          isOpening = false;
        }
      });
  };

  const close = () => {
    turn += 1;
    isOpening = false;
    const open = [line, next];
    line = undefined;
    next = undefined;
    open.forEach((one) => one?.socket.close());
  };

  return {
    comeBack: () => {
      reopens = 0;
      const silent = line ? now() - (line.heardAt ?? line.triedAt) : Infinity;
      // Behind its last word, the clock was ahead then and is right now.
      if (silent < 0 || silent >= LINE_BELIEVED_MS) {
        open();
      }
    },
    close,
    identityChanged: () => {
      close();
      ticket = undefined;
      askedAt = -Infinity;
      reopens = 0;
      open();
    },
    isLive,
  };
};
