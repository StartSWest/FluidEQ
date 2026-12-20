/* FluidEQ — GPL-3.0-or-later */
import { spawnSync } from 'child_process';
import { renameSync, writeFileSync } from 'fs';
import path from 'path';
import { treeProcessingSources } from './music-dsp-evidence';
import {
  PLATFORM_RECORD,
  receiptProcessingSources,
  VERIFIED_BY,
  type IPlatformProcessing,
} from './platform-processing';

/**
 * Makes a platform branch's record of its racks (`platform-processing.ts`),
 * and only by running them: the native tests that put this build's racks
 * beside main's numbers are run here, on the tree as it stands, and the
 * record is written when every one of them passes. There is no way to write
 * it without them.
 *
 *   node node_modules/ts-node/dist/bin.js .erb/scripts/record-platform-processing.ts
 *
 * After `pnpm build:native-dsp`, with nothing in the tree changed since. Ten
 * minutes or so: `music-factory` plays every factory rack.
 */
const root = path.join(__dirname, '..', '..');
const build = path.join(root, 'native', '.build');

const before = treeProcessingSources(root);
const measured = receiptProcessingSources(root);
if (!measured) {
  throw new Error('docs/dsp/music-reference-audit.json names no sources');
}
if (measured.sha256 === before.sha256) {
  throw new Error(
    'This tree is the one the receipts were measured with: it needs no platform record.',
  );
}

const ran = spawnSync(
  'ctest',
  [
    '--test-dir',
    build,
    '-R',
    `^(${VERIFIED_BY.join('|')})$`,
    '--output-on-failure',
  ],
  { stdio: 'inherit' },
);
if (ran.status !== 0) {
  throw new Error(
    'The racks did not pass on this build: no record is written.',
  );
}
const listed = spawnSync(
  'ctest',
  ['--test-dir', build, '-N', '-R', `^(${VERIFIED_BY.join('|')})$`],
  { encoding: 'utf8' },
);
const missing = VERIFIED_BY.filter(
  (test) => !new RegExp(`: ${test}\\s*$`, 'm').test(listed.stdout ?? ''),
);
if (missing.length > 0) {
  throw new Error(
    `This build has no ${missing.join(', ')}: no record is written.`,
  );
}
// Ten minutes is long enough for a source to be saved under the run.
if (treeProcessingSources(root).sha256 !== before.sha256) {
  throw new Error('A source changed while the racks ran: run this again.');
}

const record: IPlatformProcessing = {
  schema: 1,
  measuredWith: measured.sha256,
  tree: before.sha256,
  verifiedBy: VERIFIED_BY,
};
const file = path.join(root, PLATFORM_RECORD);
// As the formatter keeps a short list: on its own line.
const text = JSON.stringify(record, null, 2).replace(
  /\[\s+([^\]]*?)\s+\]/,
  (_all, inside: string) => `[${inside.replace(/\s*\n\s*/g, ' ')}]`,
);
writeFileSync(`${file}.tmp`, `${text}\n`);
renameSync(`${file}.tmp`, file);
console.log(`Recorded: ${PLATFORM_RECORD} (${before.files.length} sources).`);
