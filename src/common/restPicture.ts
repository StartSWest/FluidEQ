/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE PICTURE A WINDOW COMES BACK BEHIND (`windowMode.ts`, "The page let
 * go"). A window put away with nothing to do has its page taken away and a
 * sleeper put in its place, in a process of its own. Wanted again, the app's
 * page is loaded anew, and for the second the app takes to draw itself the
 * window has to show what it showed when it was left, not an empty page.
 *
 * The page that is about to be taken away keeps the picture main took of it
 * (`renderer/shell/restPicture.ts`), in the one place that outlives it and
 * is back with the next page of this address in this window: the window's
 * own session storage. The page loaded later shows it FROM ITS FIRST FRAME,
 * which is what the script below is for.
 *
 * WRITTEN INTO THE PAGE, AND ALLOWED BY NAME. The app's own script is several
 * megabytes that have to be read before its first line runs, and the window
 * would stand empty meanwhile; a second file of the app's has the
 * development server put its client in it as well, twice in one page. So
 * the script stands in the page itself, ahead of everything
 * (`renderer/index.ejs`), and the window's policy, which refuses every
 * script written into a page, lets this one through by its exact letters
 * (`main/contentSecurityPolicy.ts`). A letter changed here without the
 * policy following is the picture never shown and a window that comes back
 * empty for a second: the two are held together by reading this one
 * constant, and `restPicture.test.ts` runs it.
 *
 * Shown once: the picture is of one leaving, and a page loaded again for any
 * other reason must not come up behind an old window. Decoded with the frame
 * it is first drawn in, so that frame is never the bare ground.
 */
export const REST_PICTURE_ID = 'window-rest-picture';

export const REST_PICTURE_KEY = 'fluideq.windowRestPicture';

export const REST_PICTURE_SCRIPT = [
  '(function(){try{',
  `var k=${JSON.stringify(REST_PICTURE_KEY)},i=${JSON.stringify(REST_PICTURE_ID)},`,
  's=sessionStorage.getItem(k);',
  'sessionStorage.removeItem(k);',
  'if(!s)return;',
  "var p=document.createElement('img');",
  "p.id=i;p.alt='';p.decoding='sync';p.draggable=false;",
  "p.setAttribute('aria-hidden','true');",
  "p.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;pointer-events:none';",
  'p.src=s;',
  '(document.body||document.documentElement).appendChild(p);',
  '}catch(e){}})();',
].join('');
