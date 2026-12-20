// node --test devtoolbox/hooks/
// Every headless browser a tool script starts is muted. Headless Chrome still
// plays sound out of the user's speakers, and he listens to music on the same
// computer the sessions capture on: a harness page playing its demo song would
// be heard over it.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const REPO = path.join(__dirname, '..', '..');
// Where the project's tool scripts start browsers. The app itself never does.
const ROOTS = ['devtoolbox', 'scripts', path.join('.erb', 'scripts')];
const CODE = /\.(c|m)?(j|t)s$/;
// A launch argument, written as a string of its own in an argument list.
const HEADLESS = /['"`]--headless(=[a-z]+)?['"`]/;
const MUTED = /['"`]--mute-audio['"`]/;

const codeFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink() || entry.name === 'node_modules') return [];
    if (entry.isDirectory()) return codeFiles(full);
    return CODE.test(entry.name) ? [full] : [];
  });

const launchers = () =>
  ROOTS.map((root) => path.join(REPO, root))
    .filter((dir) => fs.existsSync(dir))
    .flatMap(codeFiles)
    .filter((file) => HEADLESS.test(fs.readFileSync(file, 'utf8')));

const unmuted = (text) => HEADLESS.test(text) && !MUTED.test(text);

test('the check tells a muted launch from an unmuted one', () => {
  assert.strictEqual(unmuted("spawn(c, ['--headless=new', 'x'])"), true);
  assert.strictEqual(
    unmuted("spawn(c, ['--headless=new', '--mute-audio', 'x'])"),
    false,
  );
  assert.strictEqual(unmuted("const flag = '--headless';"), true);
  // Prose naming the flag is not a launch.
  assert.strictEqual(unmuted('// start Chrome --headless and look'), false);
});

test('every headless browser a tool script starts is muted', () => {
  const found = launchers();
  // Positive control: the screenshot tool is one of them, so the walk reached
  // the scripts at all and "none unmuted" means something.
  const shot = path.join('look-at-ui', 'scripts', 'shot.mjs');
  assert.ok(
    found.some((file) => file.endsWith(shot)),
    `the walk did not find shot.mjs among ${found.length} launchers`,
  );
  const loud = found
    .filter((file) => unmuted(fs.readFileSync(file, 'utf8')))
    .map((file) => path.relative(REPO, file));
  assert.deepStrictEqual(loud, [], 'launches without --mute-audio');
});
