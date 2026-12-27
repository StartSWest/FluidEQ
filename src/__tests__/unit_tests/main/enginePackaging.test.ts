/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';
import { RUNTIME_DLLS } from '../../../../.erb/scripts/native-runtime';

interface ResourceMatcher {
  from: string;
  to: string;
  createFilter: () => (file: string, stat: fs.Stats) => boolean;
}

const root = path.join(__dirname, '../../../..');
const native = path.join(root, 'native/.build/bin');
const resources = path.join(root, 'release/build/resources');
const { build } = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
);
// Resolve the packager's own matcher, so the test exercises the same glob and
// destination rules as a release without copying binaries or building NSIS.
const builderRequire = createRequire(require.resolve('electron-builder'));
const { getFileMatchers } = builderRequire(
  'app-builder-lib/out/fileMatcher',
) as {
  getFileMatchers: (
    config: unknown,
    name: string,
    destination: string,
    options: {
      defaultSrc: string;
      globalOutDir: string;
      customBuildOptions: Record<string, never>;
      macroExpander: (value: string) => string;
    },
  ) => ResourceMatcher[];
};
const matchers = getFileMatchers(build, 'extraResources', resources, {
  defaultSrc: root,
  globalOutDir: path.join(root, 'release/build'),
  customBuildOptions: {},
  macroExpander: (value) => value,
});
const installer = fs.readFileSync(
  path.join(root, 'native/system-apo/setup/shipped_dlls.cmake'),
  'utf8',
);
const dlls = /foreach\(\s*name\s+([^)]+)\)/.exec(installer)?.[1].split(/\s+/);

describe('packaged FluidEQ Engine dependencies', () => {
  it('installs every runtime file the build copies, and looks for each of them', () => {
    expect(dlls).toEqual(expect.arrayContaining([...RUNTIME_DLLS]));
    const helper = fs.readFileSync(
      path.join(root, 'native/system-apo/setup/main.cpp'),
      'utf8',
    );
    const looked = /^bool runtime_beside\([\s\S]*?^}/m.exec(helper)?.[0] ?? '';
    expect(
      [...looked.matchAll(/L"([a-z0-9_]+\.dll)"/g)].map(([, name]) => name),
    ).toEqual(expect.arrayContaining([...RUNTIME_DLLS]));
  });

  it("puts the runtime beside the karaoke's own ONNX Runtime too", () => {
    // Its addon looks in its own folder and then in System32, never beside
    // FluidEQ.exe: without these, a PC with no redistributable of
    // Microsoft's could not take the voice out of a song.
    const folder = 'bin/napi-v6/win32/x64';
    const installed = path.dirname(
      require.resolve('onnxruntime-node/package.json'),
    );
    // The control: that is still where the package keeps it.
    expect(
      fs.existsSync(path.join(installed, folder, 'onnxruntime_binding.node')),
    ).toBe(true);
    const matcher = matchers.find(
      (entry) =>
        entry.to ===
        path.join(
          resources,
          'app.asar.unpacked/node_modules/onnxruntime-node',
          folder,
        ),
    );
    expect(matcher?.from).toBe(native);
    const accepts = matcher?.createFilter();
    const stat = fs.statSync(__filename);
    expect(
      RUNTIME_DLLS.filter((name) => !accepts?.(path.join(native, name), stat)),
    ).toEqual([]);
  });

  it('ships every runtime accepted by setup beside the engine', () => {
    expect(dlls).toContain('FluidEQ-Engine.dll');
    expect(dlls).toContain('onnxruntime.dll');
    const matcher = matchers.find(
      (entry) =>
        entry.from === native && entry.to === path.join(resources, 'native'),
    );
    expect(matcher).toBeDefined();
    expect(matcher?.to).toBe(path.join(resources, 'native'));
    const accepts = matcher?.createFilter();
    const stat = fs.statSync(__filename);
    const omitted = dlls?.filter(
      (name) => !accepts?.(path.join(native, name), stat),
    );
    expect(omitted).toEqual([]);
  });

  it('keeps native test executables out of the installed resources', () => {
    const accepts = matchers
      .find((entry) => entry.from === native)
      ?.createFilter();
    const stat = fs.statSync(__filename);
    expect(accepts?.(path.join(native, 'FluidEQ-Engine-Setup.exe'), stat)).toBe(
      true,
    );
    expect(
      accepts?.(path.join(native, 'engine_split_process_test.exe'), stat),
    ).toBe(false);
  });

  it.each([
    'FluidEQ-DSP',
    'FluidEQ-DSP.exe',
    'FluidEQ-LAN-Capture',
    'FluidEQ-LAN-Capture.exe',
    'FluidEQ-LAN-Playback',
    'FluidEQ-LAN-Playback.exe',
    'FluidEQ-Engine',
    'FluidEQ-Engine.dll',
    'FluidEQ-Engine-Setup',
    'FluidEQ-Engine-Setup.exe',
  ])('ships the current native helper %s on its platform', (name) => {
    const accepts = matchers
      .find((entry) => entry.from === native)
      ?.createFilter();
    expect(accepts?.(path.join(native, name), fs.statSync(__filename))).toBe(
      true,
    );
  });

  it.each([
    'FluidEQ-LAN-Capture.previous-97d01769.exe',
    'FluidEQ-LAN-Capture.main-priority-8ea82d1a.exe',
    'FluidEQ-LAN-Playback.previous-build',
    'FluidEQ-DSP.debug.exe',
    'FluidEQ-DSP.previous',
    'FluidEQ-Engine.previous.dll',
    'FluidEQ-Engine-Setup.old.exe',
    'FluidEQ-Engine.private.pfx',
    'FluidEQ-Engine/private-signing.key',
  ])('keeps older builds and private sidecars out: %s', (name) => {
    const accepts = matchers
      .find((entry) => entry.from === native)
      ?.createFilter();
    expect(accepts?.(path.join(native, name), fs.statSync(__filename))).toBe(
      false,
    );
  });
});
