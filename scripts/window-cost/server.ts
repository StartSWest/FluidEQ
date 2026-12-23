/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import http from 'http';
import path from 'path';
import zlib from 'zlib';
import type { AddressInfo } from 'net';
import BUILT from './built';
import type { ILibrary } from './library';

/**
 * The production window over HTTP, on a free local port: its files as the
 * installer ships them, with main's stand-in loaded before them.
 *
 * Two things in it are not as shipped, and both are said here because every
 * number stands on them. The page's policy lets it reach this server's own
 * addresses, and the Library's covers, which the app serves on a scheme of
 * its own, are asked of this server instead.
 */

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

const BRIDGE = '/__cost/bridge.js';

const pageOf = (html: string) =>
  html
    .replace(/<meta http-equiv=.?Content-Security-Policy.*?">/i, '')
    .replace('<script defer', `<script src="${BRIDGE}"></script><script defer`);

/** A cover the size the app keeps, 320 by 320: one plain colour an album. */
const cover = (id: string): Buffer => {
  const side = 320;
  const seed = parseInt(id.slice(0, 8), 16) || 1;
  const row = Buffer.alloc(1 + side * 3);
  const rows: Buffer[] = [];
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      row[1 + x * 3] = (seed * 37 + x) % 256;
      row[2 + x * 3] = (seed * 91 + y) % 256;
      row[3 + x * 3] = (seed * 53 + x * y) % 256;
    }
    rows.push(Buffer.from(row));
  }
  const chunk = (type: string, body: Buffer) => {
    const named = Buffer.concat([Buffer.from(type, 'latin1'), body]);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(body.length);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(zlib.crc32(named));
    return Buffer.concat([length, named, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(side, 0);
  head.writeUInt32BE(side, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows), { level: 1 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const bytesOf = async (request: http.IncomingMessage): Promise<Buffer> =>
  Buffer.concat((await request.toArray()) as Buffer[]);

const bodyOf = async (request: http.IncomingMessage): Promise<unknown> =>
  JSON.parse((await bytesOf(request)).toString('utf8') || 'null');

export interface IServer {
  port: number;
  /** The window's address with the state it should start in. */
  address(settings: IWindowStart): string;
  close(): Promise<void>;
}

export interface IWindowStart {
  /** Music through the capture, or silence. */
  music?: boolean;
  /** Signed in with Plus, one visualizer lent. */
  plus?: boolean;
  /** Opened as the compact player. */
  player?: boolean;
  /** The gallery's posters asked for by address rather than sent as text. */
  picturesByAddress?: boolean;
  /** How many visualizers are lent; one if it is not said. */
  scenes?: number;
  /** The look chosen for the graph (`openPage.ts`); the theme's if left out. */
  look?: string;
  /** What the window keeps in its own storage. */
  settings?: Record<string, unknown>;
}

const closeServer = (server: http.Server) =>
  new Promise<void>((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });

export const serve = (
  folder: string,
  library: ILibrary,
  /** The looks the installer ships beside the app, `*.look-pack.json`. */
  looks?: string,
): Promise<IServer> => {
  const dist = path.resolve(folder);
  const packs = (looks ? fs.readdirSync(looks) : [])
    .filter((file) => file.endsWith('.look-pack.json'))
    .map((file) => fs.readFileSync(path.join(looks ?? '', file), 'utf8'));
  const answer = async (
    request: http.IncomingMessage,
    response: http.ServerResponse,
  ) => {
    const { pathname, host } = new URL(
      request.url ?? '/',
      `http://${request.headers.host}`,
    );
    const send = (type: string, body: string | Buffer) => {
      response.writeHead(200, { 'Content-Type': type });
      response.end(body);
    };
    if (host.startsWith('art')) {
      send('image/png', cover(pathname.slice(1)));
      return;
    }
    if (pathname.startsWith('/__cost/library/')) {
      const question = pathname.slice('/__cost/library/'.length);
      send(
        'application/json',
        JSON.stringify(library.answer(question, await bodyOf(request))),
      );
      return;
    }
    if (/^\/__cost\/poster\/[\w-]+$/.test(pathname)) {
      const poster = path.join(BUILT, 'posters', path.basename(pathname));
      if (request.method === 'POST') {
        fs.mkdirSync(path.dirname(poster), { recursive: true });
        fs.writeFileSync(poster, await bytesOf(request));
        response.writeHead(204).end();
      } else if (fs.existsSync(poster)) {
        send(TYPES['.webp'], fs.readFileSync(poster));
      } else {
        // Not an error: the page draws it and brings it back.
        response.writeHead(204).end();
      }
      return;
    }
    if (pathname === '/looks/index.json') {
      send('application/json', `[${packs.join(',')}]`);
      return;
    }
    if (pathname === BRIDGE) {
      send(TYPES['.js'], fs.readFileSync(path.join(BUILT, 'bridge.js')));
      return;
    }
    const file = path.join(dist, pathname === '/' ? 'index.html' : pathname);
    if (!file.startsWith(dist) || !fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
    if (pathname === '/') {
      send(type, pageOf(fs.readFileSync(file, 'utf8')));
      return;
    }
    const bytes = fs.readFileSync(file);
    // The covers' scheme, where the window's script names it.
    send(
      type,
      path.extname(file) === '.js' && bytes.includes('"fluideq-media"')
        ? bytes.toString('utf8').replaceAll('"fluideq-media"', '"http"')
        : bytes,
    );
  };
  return new Promise((resolve) => {
    const server = http.createServer((request, response) => {
      answer(request, response).catch((error: unknown) => {
        response.writeHead(500).end(String(error));
      });
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        port,
        address: ({
          music,
          plus,
          player,
          picturesByAddress,
          scenes,
          settings,
        }) => {
          const url = new URL(`http://127.0.0.1:${port}/`);
          if (music) {
            url.searchParams.set('music', '1');
          }
          if (plus) {
            url.searchParams.set('plus', '1');
          }
          if (player) {
            url.searchParams.set('windowMode', 'player');
          }
          if (picturesByAddress) {
            url.searchParams.set('pictures', 'address');
          }
          if (scenes) {
            url.searchParams.set('scenes', String(scenes));
          }
          url.searchParams.set('settings', JSON.stringify(settings ?? {}));
          return url.toString();
        },
        close: () => closeServer(server),
      });
    });
  });
};
