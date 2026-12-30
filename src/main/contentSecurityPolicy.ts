/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { createHash } from 'crypto';
import { OFFICIAL_SITE_URL } from '../common/branding';
import { REST_PICTURE_SCRIPT } from '../common/restPicture';

/**
 * A script written into a page, as a policy names the one it lets run: by
 * the sha256 of its exact letters. Any other, and that one with a letter
 * changed, is refused.
 */
export const scriptSourceOf = (script: string): string =>
  `'sha256-${createHash('sha256').update(script).digest('base64')}'`;

/**
 * Where the on-demand models are fetched from, by their workers.
 *
 * Two models now: the speech model for lyric timing and the vocal separation
 * model that feeds it a clean voice. Both are hosted on huggingface, and both
 * are served the same way — a request to `huggingface.co` answers with a
 * redirect to a large-file host, so allowing only the first one produces a
 * download that begins and then fails. The CDN hostnames have moved over time
 * (`cdn-lfs.huggingface.co`, then the `hf.co` variants, then the Xet bridge),
 * so all of them are listed rather than the one that happens to answer today.
 */
const MODEL_HOSTS = [
  'https://huggingface.co',
  'https://*.huggingface.co',
  // Wildcards rather than a list, and that is a correction rather than
  // laziness. The list was tried first and shipped broken: it named
  // `cdn-lfs-us-1.hf.co` and the Xet bridge, and the download was refused
  // because the redirect actually landed on `us.aws.cdn.hf.co`. Hugging Face
  // routes large files through per-region, per-provider hosts it invents as it
  // needs them, so any enumeration is a guess that fails on somebody else's
  // machine — the one place it is most expensive to discover.
  'https://*.hf.co',
  'https://*.xethub.hf.co',
].join(' ');

/** Where the Forum tab's pictures come from; see the policy's notes below. */
const GITHUB_IMAGE_HOSTS = 'https://github.com https://*.githubusercontent.com';

/**
 * The Content-Security-Policy for FluidEQ's own window.
 *
 * A function of one boolean so it can be tested, which matters more here than
 * it looks. A CSP that is too strict does not fail loudly — it produces a blank
 * window, or a feature that silently stops working, and neither the type
 * checker nor a health check can see it. Written inline it could only be
 * checked by opening the app and trying every feature it touches.
 *
 * Deliberately not the strictest policy that can be written, because a policy
 * that breaks the app gets deleted by the next person who needs the app to
 * work. This is the strictest one that leaves every existing feature running,
 * and each loosening below names the feature that needs it.
 *
 * What it buys:
 *
 *  - `object-src 'none'` — no plugins, ever. Nothing here uses them and it
 *    closes the oldest hole in the list.
 *  - `base-uri 'self'` — an injected `<base>` cannot re-point every relative
 *    URL in the document somewhere else.
 *  - `form-action 'none'` — nothing in this app submits a form, so nothing
 *    injected into it should be able to either.
 *  - `frame-src 'none'` — the video browser is a `<webview>` on its own
 *    locked-down session, not a frame in this one.
 *  - script-src without `'unsafe-inline'` — an injected `<script>` tag does not
 *    run.
 *
 * Delivered twice, and both are needed. The header set in `mainWindow.ts`
 * reaches documents served over HTTP — the development server — but Electron
 * never calls `onHeadersReceived` for `file://`, which is how a packaged
 * build loads its window, so there the meta tag in `index.ejs` is the only
 * policy; the renderer's webpack configs write this same string into it.
 * Until 2026-09-13 that tag carried a hand-written policy with inline script
 * allowed and nothing limiting images, connections, plugins or `<base>`, so
 * every packaged build ran without the rules this file tests.
 *
 * What it allows, and why:
 *
 *  - `'wasm-unsafe-eval'` — WebAssembly compiled in the window, which the
 *    old meta tag always allowed; it permits compiling a module, not eval.
 *  - one script written into the page, by the sha256 of its letters — the
 *    picture a window that was put away comes back behind, which has to be
 *    up before the app's own script has been read (`common/restPicture.ts`).
 *    It names that script and no other: inline script stays refused.
 *  - `'unsafe-eval'` in development only. Webpack's hot reload compiles modules
 *    with eval; a packaged build has no dev server and no reason to permit it.
 *  - `style-src 'unsafe-inline'` — React style props are inline styles, and a
 *    dozen components use them.
 *  - `blob:` for workers, media and images. The Whisper worker, the analysis
 *    worker, every audio file the user opens and the look designer's previews
 *    are all object URLs.
 *  - the model hosts in connect-src, because that is where the speech and
 *    vocal separation models come from, including the redirect targets their
 *    large files are actually served by.
 *  - FluidEQ's own site in media-src, and nowhere else, because the films of
 *    Help and What's New are streamed from it when the reader presses play
 *    (`featureTour/featureFilms.ts`) rather than shipped in every installer.
 *  - `fluideq-media:` in img-src and media-src, because the library serves
 *    local audio, video and cached covers over its own scheme — resolved by
 *    id against the index in Task 6 and Task 8, never by a path the document
 *    supplies.
 *  - GitHub's image hosts in img-src, for the Forum tab: people's avatars
 *    and the pictures in their posts. Images only — a picture cannot run
 *    anything, and every request the forum makes still goes through the
 *    main process. `github.com` is there because an attachment's link starts
 *    there and redirects to `private-user-images.githubusercontent.com`;
 *    external images in a post arrive through GitHub's own camo proxy, which
 *    is one of the same hosts, so no third party is ever contacted.
 */
const contentSecurityPolicy = (isDebug: boolean): string =>
  [
    "default-src 'self'",
    isDebug
      ? `script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval' ${scriptSourceOf(REST_PICTURE_SCRIPT)}`
      : `script-src 'self' 'wasm-unsafe-eval' ${scriptSourceOf(REST_PICTURE_SCRIPT)}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: fluideq-media: ${GITHUB_IMAGE_HOSTS}`,
    `media-src 'self' blob: data: file: fluideq-media: ${OFFICIAL_SITE_URL}`,
    "font-src 'self' data:",
    "worker-src 'self' blob:",
    isDebug
      ? `connect-src 'self' ws: ${MODEL_HOSTS}`
      : `connect-src 'self' ${MODEL_HOSTS}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
    "frame-src 'none'",
  ].join('; ');

export default contentSecurityPolicy;
