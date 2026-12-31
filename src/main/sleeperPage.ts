/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { PRODUCT_NAME } from '../common/branding';
import { REST_PICTURE_ID } from '../common/restPicture';
import {
  WINDOW_REST_PICTURE_CHANNEL,
  WINDOW_REST_READY_CHANNEL,
  WINDOW_REST_SHOWN_CHANNEL,
  WINDOW_WOKE_CHANNEL,
} from '../common/windowMode';
import { scriptSourceOf } from './contentSecurityPolicy';

/**
 * THE PAGE A WINDOW SLEEPS ON (`common/windowMode.ts`, "The page let go").
 *
 * All of it is in its address, so there is no file to find and no site it
 * belongs to: for a page of no site Chromium starts a process of its own, and
 * the one that held the app ends. That is the whole point of it, and why it
 * must never become a file beside the app's: a file is the app's site, and
 * would sleep in the app's process, on top of everything that process kept.
 *
 * The window's preload runs in it as in any page of the window, so it can
 * speak to main, and that is all it does: it asks for its picture as soon as
 * it listens, shows it, says when it is drawn, and says when it is seen or
 * touched. The picture comes over that line and not in the address: a
 * picture of a large window is longer than an address may be.
 *
 * NEVER ASLEEP IN FRONT OF ITS LISTENER. Main loads the app when the window
 * is wanted, and its knowing may be late; so the sleeper also says when it
 * comes into sight, or a key or a pointer reaches it. Coming into sight is
 * the event and never the state: a window that starts in the tray calls
 * itself visible until it has been shown once.
 *
 * IN PLACE, NOT DECODED. It says its picture is in place once the picture has
 * loaded, and main then has a frame of it drawn (`windowPage.ts`). Waiting
 * for the picture to be decoded was waiting for ever: a page out of sight
 * decodes nothing until a frame is asked of it, and the frame is what main
 * asks for on this very word. A sleeper never seen said nothing at all, and
 * said it the instant its window was restored, with the window's bare ground
 * shown first (a real Electron, 2026-12-27).
 *
 * ITS OWN POLICY, SINCE THE WINDOW'S NEVER REACHES IT. The window's policy
 * comes with the app's document, and this is another; with the bridge to
 * main in reach, it runs its one script, named by its letters, shows a
 * picture handed to it, and may fetch, frame or run nothing else.
 */

/** What runs in the sleeper. Plain script: nothing compiles it. */
const SCRIPT = `(function () {
  var bridge = window.electron && window.electron.ipcRenderer;
  if (!bridge) {
    return;
  }
  function woke() {
    bridge.sendMessage(${JSON.stringify(WINDOW_WOKE_CHANNEL)}, []);
  }
  bridge.on(${JSON.stringify(WINDOW_REST_PICTURE_CHANNEL)}, function (source) {
    if (typeof source !== 'string' || source === '' || document.getElementById(${JSON.stringify(REST_PICTURE_ID)})) {
      return;
    }
    var picture = document.createElement('img');
    picture.id = ${JSON.stringify(REST_PICTURE_ID)};
    picture.alt = '';
    picture.draggable = false;
    picture.addEventListener('load', function () {
      bridge.sendMessage(${JSON.stringify(WINDOW_REST_SHOWN_CHANNEL)}, []);
    });
    picture.addEventListener('error', function () {
      picture.remove();
    });
    picture.src = source;
    document.body.appendChild(picture);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      woke();
    }
  });
  window.addEventListener('pointerdown', woke);
  window.addEventListener('keydown', woke);
  bridge.sendMessage(${JSON.stringify(WINDOW_REST_READY_CHANNEL)}, []);
})();`;

const POLICY = [
  "default-src 'none'",
  `script-src ${scriptSourceOf(SCRIPT)}`,
  "style-src 'unsafe-inline'",
  'img-src data:',
].join('; ');

/** How every sleeper's address begins, and no other page's. */
const ADDRESS_START = 'data:text/html;charset=utf-8,';

/** A colour as CSS writes one in six or eight figures; anything else is not put in a page. */
const isGround = (value: string): boolean =>
  /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value);

/**
 * The sleeper's address. `ground` is the window's own background, shown
 * where there is no picture (none could be taken) and until one is drawn.
 */
export const sleeperPageUrl = (ground: string): string => {
  const colour = isGround(ground) ? ground : '#000000';
  const page = [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${POLICY}">`,
    `<title>${PRODUCT_NAME}</title>`,
    `<style>html,body{margin:0;height:100%;overflow:hidden;background:${colour}}`,
    `#${REST_PICTURE_ID}{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}</style>`,
    `</head><body><script>${SCRIPT}</script></body></html>`,
  ].join('');
  return `${ADDRESS_START}${encodeURIComponent(page)}`;
};

/** Whether an address is the sleeper's: nothing of the app is at it. */
export const isSleeperPage = (url: string): boolean =>
  url.startsWith(ADDRESS_START);
