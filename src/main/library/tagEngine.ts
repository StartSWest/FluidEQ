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

/**
 * The tag editor's engine, as the one module `ipc/libraryTagsIpc.ts`
 * `import()`s: node-taglib-sharp and everything over it are about a third
 * of `main.js` again, evaluated at every launch for a feature most sessions
 * never open. Loaded on the first read or write instead, as the scan's
 * in-main fallback is (`scanHost.ts`), so webpack gives it a chunk of its own.
 */

export { readTrackCover, readTrackTagSheet } from './tagRead';
export { createTagJobs } from './tagJobs';
export { guardTagWriteRequest, MAX_WRITE_ITEMS } from './tagRequestGuard';
