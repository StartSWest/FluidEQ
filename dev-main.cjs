const path = require('path');
const { app } = require('electron');

app.setName('FluidEQ');
// Started by a fluideq:// link (`src/main/devAppLinks.ts`), Windows runs
// this from its own folder, not the checkout: ts-node then found no
// tsconfig.json, compiled main with its defaults and died on TypeScript's
// deprecation of them before it could hand the link to the running copy.
// The checkout is where `pnpm dev` runs it from, so it is where it runs.
process.chdir(__dirname);
process.env.NODE_ENV ??= 'development';
// A copy run beside the FluidEQ in use keeps everything of its own in a
// folder of its own (`src/main/besideCopy.ts`). Here, before any module is
// loaded: the data folder is read at import time, and Electron's own lock is
// keyed on it.
if (process.env.FLUIDEQ_BESIDE === '1') {
  app.setPath('userData', path.join(app.getPath('appData'), 'FluidEQ-beside'));
}
require('ts-node/register/transpile-only');
const {
  exitDevSessionOnAppQuit,
} = require('./.erb/scripts/exit-dev-session-on-app-quit');

exitDevSessionOnAppQuit(app);

// The renderer gets the public values from webpack, and the packaged main
// process now gets them from EnvironmentPlugin. Development main got them from
// nowhere: `src/common` is read by both halves, so a constant like
// PRODUCT_VERSION was correct in the window and an empty string a few
// milliseconds away in the same app.
//
// The defaults rather than the .env file alone. Some of these are not in .env
// at all — FLUIDEQ_VERSION is read from release/app/package.json — so loading
// the file would have fixed the address and left the version empty. Filling
// only what is unset is what EnvironmentPlugin does, so the two halves resolve
// by the same rule. Before main, because these are read at module scope.
Object.entries(require('./.erb/configs/public-env').default).forEach(
  ([key, value]) => {
    if (process.env[key] === undefined) {
      process.env[key] = String(value);
    }
  },
);

require('./src/main/main.ts');
