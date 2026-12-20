#!/usr/bin/env node
// Screenshots of harness pages (or any local page) from a headless Chrome on
// SOFTWARE GL, below normal priority, in its own throwaway profile. Never the
// GPU while the user works: the scene engine steps the picture down when frames
// run over budget, and a GPU capture beside the app made it read as broken.
// Node 22+ (built-in WebSocket). Waits on the page's own signals - its load
// event, painted animation frames and an optional condition - never a clock.
//
//   node shot.mjs <plan.json>
//
// plan: {
//   "width": 1500, "height": 900, "scale": 1,          // defaults for every shot
//   "shots": [ {
//     "url": "http://localhost:4460/?studio",
//     "out": "C:/somewhere/shots/studio.png",   // omit to only run js
//     "frames": 30,            // painted frames to wait after load (default 30)
//     "until": "document.querySelector('.studio-stage canvas') !== null",  // optional, checked every frame
//     "maxFrames": 1200,       // give up on `until` after this many frames (default 1200, ~20 s)
//     "js": "({ w: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth })",
//     "clip": { "x": 0, "y": 0, "width": 800, "height": 600 },
//     "width": 375, "height": 812                         // per-shot size overrides
//   } ]
// }
// Prints each js result as JSON and the first page errors of each shot.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const { scratch } = createRequire(import.meta.url)('../../../lib/places.cjs');

os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
const planFile = process.argv[2];
if (!planFile) {
  console.error('usage: node shot.mjs <plan.json>');
  process.exit(2);
}
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
const chromePath =
  process.env.CHROME ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((p) => fs.existsSync(p));
if (!chromePath) {
  console.error('Chrome not found; set CHROME to its path');
  process.exit(1);
}
// Under the scratch folder, so a profile Chrome still held at exit can be
// cleared later with the safe-delete skill's tool.
const scratchTmp = path.join(scratch(), 'tmp');
fs.mkdirSync(scratchTmp, { recursive: true });
const profile = fs.mkdtempSync(path.join(scratchTmp, 'fq-shot-'));
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    // A headless Chrome still plays sound out of the user's speakers, so a
    // harness page playing its demo song would be heard over his music.
    '--mute-audio',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    `--user-data-dir=${profile}`,
    '--remote-debugging-port=0',
    '--hide-scrollbars',
    '--no-first-run',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);

const removeProfile = () => {
  // A profile holds no links, but walk it link-aware anyway, the same way every delete here does.
  const visit = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) fs.unlinkSync(p);
      else if (st.isDirectory()) {
        visit(p);
        fs.rmdirSync(p);
      } else fs.unlinkSync(p);
    }
  };
  try {
    visit(profile);
    fs.rmdirSync(profile);
  } catch {
    console.log(`(profile left at ${profile}: Chrome still held a file)`);
  }
};

const browserUrl = await new Promise((resolve, reject) => {
  let text = '';
  chrome.stderr.on('data', (chunk) => {
    text += chunk;
    const match = text.match(/DevTools listening on (ws:\/\/\S+)/);
    if (match) resolve(match[1]);
  });
  chrome.on('exit', () =>
    reject(new Error('chrome exited before it listened')),
  );
});
const debugPort = new URL(browserUrl).port;
const list = await (
  await fetch(`http://127.0.0.1:${debugPort}/json/list`)
).json();
const page = list.find((entry) => entry.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) =>
  socket.addEventListener('open', resolve, { once: true }),
);

let nextId = 0;
const pending = new Map();
const listeners = new Map();
const events = [];
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  } else if (message.method) {
    events.push(message);
    const once = listeners.get(message.method);
    if (once) {
      listeners.delete(message.method);
      once(message);
    }
  }
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    nextId += 1;
    pending.set(nextId, resolve);
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
const next = (method) =>
  new Promise((resolve) => listeners.set(method, resolve));
const evaluate = async (expression) => {
  const reply = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  return (
    reply.result?.result?.value ??
    reply.result?.exceptionDetails?.exception?.description ??
    null
  );
};

let failed = false;
try {
  await send('Page.enable');
  await send('Runtime.enable');
  for (const shot of plan.shots) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: shot.width ?? plan.width ?? 1500,
      height: shot.height ?? plan.height ?? 900,
      deviceScaleFactor: shot.scale ?? plan.scale ?? 1,
      mobile: false,
    });
    events.length = 0;
    const loaded = next('Page.loadEventFired');
    await send('Page.navigate', { url: shot.url });
    await loaded;
    const waited = await evaluate(`new Promise((resolve) => {
      const want = ${Number(shot.frames ?? 30)}, max = ${Number(shot.maxFrames ?? 1200)};
      const until = ${shot.until ? `() => { try { return !!(${shot.until}); } catch { return false; } }` : 'null'};
      let n = 0;
      const tick = () => { n += 1;
        if (n >= want && (!until || until())) return resolve({ frames: n, met: true });
        if (n >= max) return resolve({ frames: n, met: false });
        requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    })`);
    if (shot.until && !waited?.met) {
      console.log(
        `${shot.out || shot.url}: condition never met after ${waited?.frames} frames`,
      );
      failed = true;
    }
    if (shot.js)
      console.log(
        `${shot.out || shot.url} js:`,
        JSON.stringify(await evaluate(shot.js)),
      );
    events
      .filter(
        (e) =>
          e.method === 'Runtime.exceptionThrown' ||
          (e.method === 'Runtime.consoleAPICalled' &&
            e.params.type === 'error'),
      )
      .slice(0, 3)
      .forEach((e) =>
        console.log('  page error:', JSON.stringify(e.params).slice(0, 300)),
      );
    if (shot.out) {
      const picture = await send('Page.captureScreenshot', {
        format: 'png',
        ...(shot.clip ? { clip: { ...shot.clip, scale: 1 } } : {}),
      });
      fs.mkdirSync(path.dirname(shot.out), { recursive: true });
      fs.writeFileSync(shot.out, Buffer.from(picture.result.data, 'base64'));
      console.log(`wrote ${shot.out}`);
    }
  }
} finally {
  socket.close();
  const exited = new Promise((resolve) => chrome.once('exit', resolve));
  chrome.kill();
  await exited;
  removeProfile();
}
process.exitCode = failed ? 1 : 0;
