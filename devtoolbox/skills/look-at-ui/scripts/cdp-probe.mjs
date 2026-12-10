#!/usr/bin/env node
// Read-only probe of a running FluidEQ dev window over DevTools
// (127.0.0.1:9222 in dev). It only reads; it never emulates a size, never
// navigates, never clicks. Node 22+ (built-in WebSocket, no packages).
//
//   node cdp-probe.mjs targets                 list the pages DevTools exposes (is DevTools docked? which window?)
//   node cdp-probe.mjs bundle <text>           is this checkout's change in the running renderer bundle?
//   node cdp-probe.mjs size                    innerWidth/outerWidth, zoom, and whether the page width matches its window
//   node cdp-probe.mjs eval "<expression>"     evaluate a READ-ONLY expression in the main page, print the JSON result
//   node cdp-probe.mjs reset-emulation         undo a size or media emulation a killed script left behind
//
// CDP_PORT overrides 9222; CDP_TARGET picks a page whose url or title contains it.
//
// Why each one exists:
//  - Whichever `pnpm dev` started last owns 9222 and :1212, so the window may be
//    another checkout entirely: check `bundle` for a string your change adds
//    before believing any measurement.
//  - Docked DevTools hand the page their own rectangle; a page narrower than its
//    window is often that, not the app's layout (`size`, `targets`).
//  - An emulation set over CDP survives the socket closing and leaves the
//    window laid out at the wrong size; only zero-then-clear from a new session
//    undoes it (`reset-emulation` is the one command that writes, and only that).
//  - contextBridge freezes window.electron: wrapping its functions from the page
//    silently does nothing. Measure, never patch.
const port = Number(process.env.CDP_PORT || 9222);
const [command, ...rest] = process.argv.slice(2);
const usage = () => {
  console.error(
    'usage: node cdp-probe.mjs targets | bundle <text> | size | eval "<expression>" | reset-emulation',
  );
  process.exit(2);
};
if (!command) usage();

const getJson = async (path) => {
  const response = await fetch(`http://127.0.0.1:${port}${path}`);
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
};

let targets;
try {
  targets = await getJson('/json/list');
} catch {
  console.error(
    `nothing answers on 127.0.0.1:${port}: the dev window is not open (ask the user to open it; never start one)`,
  );
  process.exit(1);
}
const pages = targets.filter((t) => t.type === 'page');
const wanted = process.env.CDP_TARGET;
const page =
  pages.find(
    (t) => wanted && (t.url.includes(wanted) || t.title.includes(wanted)),
  ) ||
  pages.find(
    (t) =>
      !t.url.startsWith('devtools://') &&
      /index\.html|localhost:1212|file:/.test(t.url),
  ) ||
  pages.find((t) => !t.url.startsWith('devtools://'));

if (command === 'targets') {
  for (const t of targets)
    console.log(
      `${t.type.padEnd(14)} ${t.title.slice(0, 50).padEnd(50)} ${t.url.slice(0, 90)}`,
    );
  const docked = targets.some((t) => t.url.startsWith('devtools://'));
  console.log(
    docked
      ? 'DevTools is open (docked DevTools resize the page; compare `size`)'
      : 'DevTools is not open',
  );
  process.exit(0);
}
if (!page) {
  console.error('no app page among the DevTools targets');
  process.exit(1);
}

let nextId = 0;
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener(
    'error',
    () => reject(new Error('cannot attach to the page')),
    { once: true },
  );
});
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve) => {
    nextId += 1;
    pending.set(nextId, resolve);
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
const evaluate = async (expression) => {
  const reply = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (reply.result?.exceptionDetails)
    throw new Error(
      reply.result.exceptionDetails.exception?.description || 'exception',
    );
  return reply.result?.result?.value;
};

try {
  if (command === 'bundle') {
    const text = rest.join(' ');
    if (!text) usage();
    // Only the script addresses come from the page; the bundles (tens of MB)
    // are fetched here, never into its renderer's heap.
    const scripts = await evaluate(
      `[...document.scripts].map((s) => s.src).filter(Boolean)`,
    );
    const hits = [];
    for (const src of scripts) {
      try {
        const body = await (await fetch(src)).text();
        if (body.includes(text)) hits.push(src);
      } catch {
        // A script the dev server no longer serves cannot hold the change.
      }
    }
    console.log(
      hits.length
        ? `FOUND in ${hits.join(', ')}`
        : `NOT FOUND in ${scripts.length} scripts: this window is not running that code (another checkout, or not reloaded)`,
    );
    process.exitCode = hits.length ? 0 : 1;
  } else if (command === 'size') {
    const s = await evaluate(
      `({ innerWidth, innerHeight, outerWidth, outerHeight, devicePixelRatio, visibility: document.visibilityState, url: location.href })`,
    );
    console.log(JSON.stringify(s));
    if (s.outerWidth - s.innerWidth > 40)
      console.log(
        'the page is much narrower than its window: docked DevTools or a leftover emulation',
      );
  } else if (command === 'eval') {
    const expression = rest.join(' ');
    if (!expression) usage();
    console.log(JSON.stringify(await evaluate(expression), null, 2));
  } else if (command === 'reset-emulation') {
    await send('Emulation.setDeviceMetricsOverride', {
      width: 0,
      height: 0,
      deviceScaleFactor: 0,
      mobile: false,
    });
    await send('Emulation.clearDeviceMetricsOverride');
    await send('Emulation.setEmulatedMedia', { media: '', features: [] });
    const s = await evaluate(`({ innerWidth, outerWidth })`);
    console.log(`emulation cleared: ${JSON.stringify(s)}`);
  } else {
    usage();
  }
} finally {
  socket.close();
}
