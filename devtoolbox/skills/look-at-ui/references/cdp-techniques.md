# Measuring renderer internals over CDP, without pausing anything

For questions a DOM read cannot answer (how many IPC requests a component
sends, which caller fires twice), against the dev window on 127.0.0.1:9222.
Node 22+ has a built-in WebSocket; with the `ws` package raise `maxPayload` to
about 1 GB or `Debugger.enable` overflows it.

- **Reach a module function without webpack's require:** `Runtime.queryObjects`
  on `Function.prototype`, then `Runtime.callFunctionOn` filtering by
  `Function.prototype.toString.call(fn)` text. Hot reload leaves several
  instances in the heap: tell them apart through `Runtime.getProperties` →
  `[[Scopes]]` closure variables, and check which one the app actually calls.
- **Count calls without pausing:** `Debugger.setBreakpoint` at the function's
  `[[FunctionLocation]]` with the condition
  `(globalThis.__k = (globalThis.__k || 0) + 1, false)`; read `__k`, then remove
  the breakpoints and delete the key.
- **Catch the preload's warnings:** `Runtime.consoleAPICalled` includes the
  preload's isolated world (a MaxListenersExceededWarning was found this way).
  `Runtime.enable` replays old messages: filter by `params.timestamp` at or after
  a page `Date.now()` taken first.
- **Never wrap `window.electron` functions**: contextBridge froze them; the
  wrapper silently does nothing and a probe that way read 0 and proved nothing.
- **Clean up in a `finally`** every emulation, breakpoint and global you set,
  and never wrap such a script in `timeout`: a killed process skips its
  `finally` and leaves the window emulated (`cdp-probe.mjs reset-emulation`).

Used on 2026-09-12 to prove the device-list coalescing: 11 concurrent lookups
warned, 10 did not; after the fix 30 callers made 1 request.
