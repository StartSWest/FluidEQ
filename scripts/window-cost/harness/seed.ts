/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PRODUCT_VERSION } from 'common/branding';
import { DISCLAIMER_ACCEPTED_KEY, buildAcceptance } from 'common/disclaimer';
import { SUPPORT_NOTE_SHOWN_KEY } from 'common/supportNote';
import captureMusic, { renderMusic } from '../../help-captures/harness/music';
import timeDrawings from './drawings';
import watchCost from './watch';

/**
 * The window as somebody who has used FluidEQ for a while has it: the notice
 * accepted, What's New seen, and whatever the state being measured starts
 * from (`settings`, JSON in the address). Written once per browser session:
 * a page reloaded by a measurement keeps what it had, as the app does.
 */

Object.assign(window, {
  process: { platform: 'win32', env: {}, versions: {}, arch: 'x64' },
});

const query = new URLSearchParams(window.location.search);

/**
 * Windows' loopback, as Electron hands it over: two bars of music on a loop,
 * or digital silence. The real capture chain runs on either, so what it
 * costs is what the app pays, apart from the player of the loop itself.
 */
const captureSilence = async (): Promise<MediaStream> => {
  const context = new AudioContext({ sampleRate: 48000 });
  const destination = context.createMediaStreamDestination();
  const quiet = context.createConstantSource();
  quiet.offset.value = 0;
  quiet.connect(destination);
  quiet.start();
  await context.resume();
  // Sound after a silence, when a measurement asks for it (`rest.ts`).
  const music = await renderMusic();
  let player: AudioBufferSourceNode | undefined;
  Object.assign(window, {
    windowSound: {
      play: () => {
        player = context.createBufferSource();
        player.buffer = music;
        player.loop = true;
        player.connect(destination);
        player.start();
        return performance.now();
      },
      hush: () => player?.stop(),
    },
  });
  const canvas = document.createElement('canvas');
  return new MediaStream([
    ...destination.stream.getAudioTracks(),
    ...canvas.captureStream(0).getVideoTracks(),
  ]);
};

Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
  value: query.has('music') ? captureMusic : captureSilence,
});

const SEEDED = 'window-cost.seeded';
if (window.sessionStorage.getItem(SEEDED) === null) {
  const storage = window.localStorage;
  storage.setItem(
    DISCLAIMER_ACCEPTED_KEY,
    JSON.stringify(buildAcceptance(PRODUCT_VERSION, 'en')),
  );
  storage.setItem('fluideq.featureTourDismissed', PRODUCT_VERSION);
  // Not the week the maker's note opens by itself: it covers the window.
  storage.setItem(SUPPORT_NOTE_SHOWN_KEY, String(Date.now()));
  // The looks the installer brings, the default theme among them
  // (`scenario.ts` reads them from the server when this is set).
  storage.setItem('harness.looks', '1');
  const settings: unknown = JSON.parse(query.get('settings') ?? '{}');
  Object.entries(settings as Record<string, unknown>).forEach(
    ([key, value]) => {
      storage.setItem(
        key,
        typeof value === 'string' ? value : JSON.stringify(value),
      );
    },
  );
  window.sessionStorage.setItem(SEEDED, '1');
}

watchCost();
timeDrawings();
