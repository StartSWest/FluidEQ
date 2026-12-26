/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What an installer leaves out: ONNX Runtime for machines it is not for.
 *
 * The package carries every system's copy, and up to 3.1.0 each installer
 * carried them all: 200 MB on a Windows PC of files for Mac, Linux and ARM
 * that nothing there can load.
 */
import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

const root = path.join(__dirname, '../../../..');
const { build } = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
);
// The packager's own matcher for a module's files, as in a release.
const builderRequire = createRequire(require.resolve('electron-builder'));
const { getNodeModuleFileMatcher } = builderRequire(
  'app-builder-lib/out/fileMatcher',
) as {
  getNodeModuleFileMatcher: (
    appDir: string,
    destination: string,
    macroExpander: (value: string) => string,
    platformOptions: unknown,
    packager: { config: unknown; debugLogger: { isEnabled: boolean } },
  ) => { createFilter: () => (file: string, stat: fs.Stats) => boolean };
};

const RUNTIME = 'node_modules/onnxruntime-node';
const KINDS = [
  ['win32', 'x64', 'onnxruntime.dll'],
  ['win32', 'arm64', 'onnxruntime.dll'],
  ['darwin', 'arm64', 'libonnxruntime.1.dylib'],
  ['linux', 'x64', 'libonnxruntime.so.1'],
  ['linux', 'arm64', 'libonnxruntime.so.1'],
] as const;

const carriedOn = (platform: string, arch: string): string[] => {
  const appDir = path.join(root, 'release/app');
  const options = platform === 'win32' ? build.win : build[platform];
  const accepts = getNodeModuleFileMatcher(
    appDir,
    path.join(root, 'release/build/resources/app'),
    (value) =>
      value.replace(/\$\{platform\}/g, platform).replace(/\$\{arch\}/g, arch),
    options ?? {},
    { config: build, debugLogger: { isEnabled: false } },
  ).createFilter();
  const stat = fs.statSync(__filename);
  return [
    `${RUNTIME}/package.json`,
    `${RUNTIME}/dist/index.js`,
    'node_modules/koffi/index.js',
    ...KINDS.map((parts) => `${RUNTIME}/bin/napi-v6/${parts.join('/')}`),
  ].filter((file) => accepts(path.join(appDir, file), stat));
};

describe('ONNX Runtime in an installer', () => {
  it.each(KINDS)('is the one for %s %s, and no other', (...parts) => {
    const [platform, arch] = parts;
    expect(carriedOn(platform, arch)).toEqual([
      // The control: the rest of the package, and the other packages, stay.
      `${RUNTIME}/package.json`,
      `${RUNTIME}/dist/index.js`,
      'node_modules/koffi/index.js',
      `${RUNTIME}/bin/napi-v6/${parts.join('/')}`,
    ]);
  });
});
