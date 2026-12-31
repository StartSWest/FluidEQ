/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Configure and build the native DSP host for whichever platform is running.
 *
 * Nothing here reads the developer's PATH for a compiler. Visual Studio ships
 * CMake and Ninja inside itself and does not put either on PATH, so a script
 * that assumed `cmake` would resolve would work on a machine that happened to
 * have a second copy installed and fail on a clean one — which is the failure
 * the weekly cold build exists to catch, arriving a year late.
 *
 * `pnpm build` runs this. The host is never a manual prerequisite documented
 * in a README: a build that needs a step somebody has to remember is a build
 * that stops working the first time nobody does.
 */
import { spawnSync } from 'child_process';
import { createHash } from 'crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import path from 'path';
import { brotliDecompressSync } from 'zlib';
import { writeDevelopmentIdentity } from './lighting-identity';
import {
  askingForRuntime,
  missingRuntime,
  RUNTIME_DLLS,
  shippedPrograms,
} from './native-runtime';
import { newestVersionDir } from './versionDirs';

const ROOT = path.join(__dirname, '..', '..');
const NATIVE_DIR = path.join(ROOT, 'native');
const BUILD_DIR = path.join(NATIVE_DIR, '.build');
const PARITY_ARCHIVE = path.join(
  NATIVE_DIR,
  'dsp-core',
  'tests',
  'parity-fixtures.tar.br',
);
const PARITY_FIXTURES_DIR = path.join(BUILD_DIR, 'fixtures');
const PARITY_ARCHIVE_SHA256 =
  'a32a67ed8d38b6d321b6ba2e7a4cf85770ad896e8892a01c43501785c0586325';
const PARITY_FIXTURE_COUNT = 2085;

const isWindows = process.platform === 'win32';
const shouldClean = process.argv.includes('--clean');
const shouldTest = process.argv.includes('--test');
const shouldMusicTest = process.argv.includes('--music-test');

const fail = (message: string): never => {
  console.error(`native dsp build: ${message}`);
  process.exit(1);
};

/** The newest Visual Studio with the C++ toolset, or nothing. */
const visualStudioRoot = (): string | undefined => {
  const vswhere = path.join(
    process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)',
    'Microsoft Visual Studio',
    'Installer',
    'vswhere.exe',
  );
  if (!existsSync(vswhere)) {
    return undefined;
  }
  const found = spawnSync(
    vswhere,
    [
      '-latest',
      '-prerelease',
      '-products',
      '*',
      '-requires',
      'Microsoft.VisualStudio.Component.VC.Tools.x86.x64',
      '-property',
      'installationPath',
    ],
    { encoding: 'utf8' },
  );
  const install = found.stdout?.trim().split(/\r?\n/)[0];
  return install && existsSync(install) ? install : undefined;
};

/** The `Microsoft.VC*.CRT` folder under one `Redist\MSVC\<version>\x64`. */
const crtFolderUnder = (x64Dir: string): string | undefined => {
  if (!existsSync(x64Dir)) {
    return undefined;
  }
  const match = readdirSync(x64Dir).find((name) =>
    /^Microsoft\.VC\d+\.CRT$/i.test(name),
  );
  return match ? path.join(x64Dir, match) : undefined;
};

/**
 * The x64 CRT redistributable directory matching the toolset this build
 * compiled against, or undefined when none can be found.
 *
 * The toolset version is read from `VC/Tools/MSVC` rather than hard-coded: it
 * changes with every Visual Studio update, and a hard-coded version silently
 * stops matching the next time somebody updates their install. When the
 * installed toolset has no redist folder of its own — possible right after
 * an update ships a newer compiler slightly ahead of its redistributable —
 * the newest redist version that does carry the x64 CRT folder is used
 * instead.
 */
const crtRedistDir = (vsRoot: string): string | undefined => {
  const redistRoot = path.join(vsRoot, 'VC', 'Redist', 'MSVC');
  if (!existsSync(redistRoot)) {
    return undefined;
  }

  const toolsRoot = path.join(vsRoot, 'VC', 'Tools', 'MSVC');
  const toolsetVersion = existsSync(toolsRoot)
    ? newestVersionDir(
        readdirSync(toolsRoot).filter((name) =>
          existsSync(path.join(toolsRoot, name, 'bin')),
        ),
      )
    : undefined;
  if (toolsetVersion) {
    const matched = crtFolderUnder(
      path.join(redistRoot, toolsetVersion, 'x64'),
    );
    if (matched) {
      return matched;
    }
  }

  const redistVersionsWithCrt = readdirSync(redistRoot).filter(
    (name) => crtFolderUnder(path.join(redistRoot, name, 'x64')) !== undefined,
  );
  const newestRedist = newestVersionDir(redistVersionsWithCrt);
  return newestRedist
    ? crtFolderUnder(path.join(redistRoot, newestRedist, 'x64'))
    : undefined;
};

/**
 * Copies the C++ runtime (`RUNTIME_DLLS`) into `native/.build/bin` so the helper's
 * `install` command — which copies every `*.dll` beside itself into
 * `%ProgramFiles%\FluidEQ Engine\` — ships them with the app. Copied only
 * when missing or stale: rebuilding the DSP host should not rewrite files
 * that have not changed on every run.
 *
 * They are for ONNX Runtime, the voice library: Microsoft builds it against
 * the shared C++ runtime, which Windows does not come with. The programs built
 * here carry theirs inside (`native/CMakeLists.txt`).
 *
 * Fails loudly rather than skipping: without them the library does not load on
 * a machine that has no other program's, and the voice cleaner is simply gone.
 */
const copyCrtDlls = (vsRoot: string): void => {
  const sourceDir = crtRedistDir(vsRoot);
  if (!sourceDir) {
    fail(
      `no x64 CRT redistributable was found under ${path.join(
        vsRoot,
        'VC',
        'Redist',
        'MSVC',
      )}. ONNX Runtime needs ${RUNTIME_DLLS.join(
        ', ',
      )} beside it, or it does not load with nothing to say why.`,
    );
    return;
  }

  const binDir = path.join(BUILD_DIR, 'bin');
  mkdirSync(binDir, { recursive: true });
  for (const name of RUNTIME_DLLS) {
    const source = path.join(sourceDir, name);
    if (!existsSync(source)) {
      fail(`${source} does not exist; cannot ship ${name} with the engine`);
      return;
    }
    const target = path.join(binDir, name);
    const upToDate =
      existsSync(target) &&
      statSync(target).mtimeMs >= statSync(source).mtimeMs;
    if (upToDate) {
      console.log(`native dsp build: ${name} already up to date`);
      continue;
    }
    copyFileSync(source, target);
    console.log(`native dsp build: copied ${name} from ${sourceDir}`);
  }
};

/**
 * No program of ours asks for the C++ runtime, and what does has it beside it.
 *
 * Read from the programs themselves, after the build: one library linked
 * another way, or one line of C++, changes what they need, and the machine
 * that built them always has it. What an earlier build left in the folder is
 * not shipped and is not looked at.
 */
const checkRuntimeShips = (vsRoot: string): void => {
  const binDir = path.join(BUILD_DIR, 'bin');
  const redistributable = crtRedistDir(vsRoot) ?? '';
  const shipped = shippedPrograms(
    JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')),
  );
  const ours = shipped.filter((name) => existsSync(path.join(binDir, name)));
  if (ours.length === 0) {
    fail('package.json names none of the programs in the build folder');
  }
  const asking = askingForRuntime(binDir, ours, redistributable);
  if (asking.length > 0) {
    fail(
      `these ask Windows for the C++ runtime instead of carrying it: ${asking
        .map(({ program, asked }) => `${program} (${asked.join(', ')})`)
        .join(
          '; ',
        )}. In somebody else's process Windows may give them an old ` +
        `copy that faults them (native/CMakeLists.txt, issue 113).`,
    );
  }
  const missing = missingRuntime(binDir, ['onnxruntime.dll'], redistributable);
  if (missing.length > 0) {
    fail(
      `the C++ runtime that ships is short of what the programs ask for: ${missing
        .map(
          ({ program, missing: names }) =>
            `${program} needs ${names.join(', ')}`,
        )
        .join('; ')}. Add it to RUNTIME_DLLS (native-runtime.ts), to ` +
        `shipped_dlls.cmake, to setup/main.cpp and to package.json.`,
    );
  }
};

/** audiodg loads only this hash-pinned copy from the protected engine folder. */
const copyVoiceRuntime = (): void => {
  const root = path.join(ROOT, 'node_modules', 'onnxruntime-node', 'bin');
  const versions = existsSync(root)
    ? readdirSync(root)
        .filter((name) => /^napi-v\d+$/.test(name))
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    : [];
  const source = versions
    .map((version) =>
      path.join(root, version, 'win32', 'x64', 'onnxruntime.dll'),
    )
    .find((candidate) => existsSync(candidate));
  if (!source)
    fail(
      'The Windows x64 ONNX Runtime is missing; the engine voice stage cannot be shipped.',
    );
  if (source) {
    const destination = path.join(BUILD_DIR, 'bin', 'onnxruntime.dll');
    mkdirSync(path.dirname(destination), { recursive: true });
    if (
      !existsSync(destination) ||
      statSync(destination).mtimeMs < statSync(source).mtimeMs
    ) {
      copyFileSync(source, destination);
    }
  }
};

interface ITools {
  cmake: string;
  /** Empty on platforms where the compiler is already on PATH. */
  environmentSetup: string;
  generator: string[];
  /** Empty on platforms with no Visual Studio to speak of. */
  vsRoot: string;
}

const resolveTools = (): ITools => {
  if (!isWindows) {
    return { cmake: 'cmake', environmentSetup: '', generator: [], vsRoot: '' };
  }
  const vs = visualStudioRoot();
  if (!vs) {
    return fail(
      'Visual Studio with the C++ desktop workload was not found. Install ' +
        '"Desktop development with C++" and try again.',
    );
  }
  const bundled = path.join(
    vs,
    'Common7/IDE/CommonExtensions/Microsoft/CMake/CMake/bin/cmake.exe',
  );
  const ninja = path.join(
    vs,
    'Common7/IDE/CommonExtensions/Microsoft/CMake/Ninja/ninja.exe',
  );
  const vcvars = path.join(vs, 'VC/Auxiliary/Build/vcvars64.bat');
  if (!existsSync(vcvars)) {
    return fail(`vcvars64.bat is missing from ${vs}`);
  }
  const cmake = existsSync(bundled) ? bundled : 'cmake';
  const generator = existsSync(ninja)
    ? ['-G', 'Ninja', `-DCMAKE_MAKE_PROGRAM=${ninja}`]
    : [];
  return { cmake, environmentSetup: vcvars, generator, vsRoot: vs };
};

/** One shell line that establishes the MSVC environment, then runs `exe`. */
const windowsShellCommand = (tools: ITools, exe: string, args: string[]) =>
  // stderr silenced along with stdout: vcvars probes for optional components
  // with its own copy of vswhere and reports the misses, which are harmless
  // and look exactly like a broken toolchain in a build log.
  `call "${tools.environmentSetup}" >nul 2>&1 && "${exe}" ${args
    .map((arg) => `"${arg}"`)
    .join(' ')}`;

/**
 * Run a command, inheriting stdio so a compiler error reaches the terminal
 * that asked for the build rather than being summarised away.
 */
const run = (tools: ITools, args: string[]) => {
  if (!isWindows) {
    const result = spawnSync(tools.cmake, args, { stdio: 'inherit' });
    if (result.status !== 0) {
      fail(`cmake exited with ${result.status}`);
    }
    return;
  }
  // MSVC needs the environment vcvars sets, and that environment cannot be
  // inherited from Node — it has to be established inside the same shell that
  // then runs the compiler.
  //
  // `shell: true` rather than an explicit `cmd.exe` argv: passing the command
  // as an argument makes Node escape every quote in it, and vcvars' own path
  // has a space in it, so the shell received \"C:\Program Files\...\" and
  // reported it as an unrecognised command.
  const result = spawnSync(windowsShellCommand(tools, tools.cmake, args), {
    stdio: 'inherit',
    shell: true,
  });
  if (result.status !== 0) {
    fail(`cmake exited with ${result.status}`);
  }
};

const gitRevision = (): string => {
  const found = spawnSync('git', ['rev-parse', '--short', 'HEAD'], {
    encoding: 'utf8',
    cwd: ROOT,
  });
  return found.status === 0 ? (found.stdout ?? '').trim() : 'unknown';
};

const tools = resolveTools();

if (shouldClean) {
  // Scoped to the native build directory and nowhere else. A clean that
  // reaches further is a clean somebody eventually runs by accident.
  rmSync(BUILD_DIR, { recursive: true, force: true });
  console.log(`native dsp build: removed ${BUILD_DIR}`);
  process.exit(0);
}

/** Run one of the sibling generator scripts through this same Node. */
const generate = (script: string) => {
  const result = spawnSync(
    process.execPath,
    [require.resolve('ts-node/dist/bin'), path.join(__dirname, script)],
    {
      stdio: 'inherit',
      cwd: ROOT,
      // Transpile only, because the fixture generator imports processors that
      // are written against `AudioWorkletGlobalScope`. Their `sampleRate`
      // fallback has no declaration outside a worklet, and type-checking a
      // module here would fail on a global the app's own tsconfig supplies.
      // `pnpm typecheck` still covers all of it in the right context.
      env: { ...process.env, TS_NODE_TRANSPILE_ONLY: 'true' },
    },
  );
  if (result.status !== 0) {
    fail(`${script} exited with ${result.status}`);
  }
};

/**
 * Expand the final TypeScript-to-C++ comparison corpus without bringing the
 * retired TypeScript rack back into the tree.
 *
 * The corpus was frozen from commit 929e5d397, immediately before the
 * TypeScript processors were removed. Brotli is built into Node; the payload
 * is an ordinary POSIX tar so no platform package manager or archive utility
 * becomes a test prerequisite.
 */
const extractParityFixtures = (): void => {
  const compressed = readFileSync(PARITY_ARCHIVE);
  const digest = createHash('sha256').update(compressed).digest('hex');
  if (digest !== PARITY_ARCHIVE_SHA256) {
    fail(`the frozen parity archive has SHA-256 ${digest}`);
  }

  const tar = brotliDecompressSync(compressed);
  rmSync(PARITY_FIXTURES_DIR, { recursive: true, force: true });
  mkdirSync(PARITY_FIXTURES_DIR, { recursive: true });

  let offset = 0;
  let written = 0;
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) {
      break;
    }

    const nul = header.indexOf(0);
    const rawName = header
      .subarray(0, nul < 0 ? 100 : Math.min(nul, 100))
      .toString('utf8');
    const sizeText = header
      .subarray(124, 136)
      .toString('ascii')
      .replace(/\0/g, '')
      .trim();
    const size = Number.parseInt(sizeText || '0', 8);
    const type = header[156];
    offset += 512;

    if (!Number.isSafeInteger(size) || size < 0 || offset + size > tar.length) {
      fail(`the frozen parity archive has an invalid entry: ${rawName}`);
    }

    if (type === 0 || type === 48) {
      const name = rawName.replace(/^\.\//, '');
      if (!name || name.includes('/') || name.includes('\\')) {
        fail(`the frozen parity archive has an unsafe entry: ${rawName}`);
      }
      writeFileSync(
        path.join(PARITY_FIXTURES_DIR, name),
        tar.subarray(offset, offset + size),
      );
      written += 1;
    } else if (!(type === 53 && (rawName === './' || rawName === '.'))) {
      fail(`the frozen parity archive has an unsupported entry: ${rawName}`);
    }

    offset += Math.ceil(size / 512) * 512;
  }

  if (written !== PARITY_FIXTURE_COUNT) {
    fail(
      `the frozen parity archive contains ${written} fixtures; expected ${PARITY_FIXTURE_COUNT}`,
    );
  }
  console.log(`native parity: ${written} frozen fixtures extracted`);
};

generate('generate-native-parameters.ts');
if (shouldTest || shouldMusicTest) generate('generate-music-dsp-fixture.ts');

mkdirSync(BUILD_DIR, { recursive: true });

run(tools, [
  '-S',
  NATIVE_DIR,
  '-B',
  BUILD_DIR,
  ...tools.generator,
  '-DCMAKE_BUILD_TYPE=Release',
  `-DFEQ_BUILD_REVISION=${gitRevision()}`,
]);

// Before the build, not after: the engine's setup helper is compiled with the
// digest of every DLL it installs (`shipped_dlls.cmake`), the runtime's
// included, and installs nothing whose bytes differ.
if (isWindows) {
  copyCrtDlls(tools.vsRoot);
  copyVoiceRuntime();
}

run(tools, ['--build', BUILD_DIR, '--config', 'Release']);
if (isWindows) {
  checkRuntimeShips(tools.vsRoot);
}

if (shouldTest || shouldMusicTest) {
  // After the build, not before: nothing but the tests reads the corpus, so an
  // ordinary `pnpm build` should not pay to expand it.
  if (shouldTest) {
    extractParityFixtures();
    generate('generate-preset-fixtures.ts');
  }
  if (shouldTest || isWindows) {
    generate('gaming-stability-fixtures.ts');
  }
  const ctest = path.join(
    path.dirname(tools.cmake),
    isWindows ? 'ctest.exe' : 'ctest',
  );
  const runner = existsSync(ctest) ? ctest : 'ctest';
  const args = [
    '--test-dir',
    BUILD_DIR,
    '--output-on-failure',
    '-C',
    'Release',
    ...(shouldMusicTest && !shouldTest
      ? [
          '-R',
          '^(music-factory|host-chain-exchange|colour-filter|source-reference|live-normalizer|song-leveling|exciter|exciter-stereo|exciter-oversample|chain-transfer|chain-switch|chain-latency|master-live|engine-graph-crossing|engine-output-contract|engine-status|engine-dsp-chain|engine-split-graph|footsteps|footsteps-mix|footsteps-overlay|footsteps-stems|game-parts|engine-heroes-cues)$',
        ]
      : []),
  ];
  const result = isWindows
    ? spawnSync(windowsShellCommand(tools, runner, args), {
        stdio: 'inherit',
        shell: true,
      })
    : spawnSync(runner, args, { stdio: 'inherit' });
  if (result.status !== 0) {
    fail(`ctest exited with ${result.status}`);
  }
}

const hostName = isWindows ? 'FluidEQ-DSP.exe' : 'FluidEQ-DSP';
const hostPath = path.join(BUILD_DIR, 'bin', hostName);
if (!existsSync(hostPath)) {
  fail(`the host was not produced at ${hostPath}`);
}
if (isWindows) {
  const playbackPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-LAN-Playback.exe');
  if (!existsSync(playbackPath)) {
    fail(`the LAN playback helper was not produced at ${playbackPath}`);
  }
  const capturePath = path.join(BUILD_DIR, 'bin', 'FluidEQ-LAN-Capture.exe');
  if (!existsSync(capturePath)) {
    fail(`the LAN capture helper was not produced at ${capturePath}`);
  }
  const enginePath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Engine.dll');
  if (!existsSync(enginePath)) {
    fail(`the engine effect DLL was not produced at ${enginePath}`);
  }
  const engineSetupPath = path.join(
    BUILD_DIR,
    'bin',
    'FluidEQ-Engine-Setup.exe',
  );
  if (!existsSync(engineSetupPath)) {
    fail(`the engine setup helper was not produced at ${engineSetupPath}`);
  }
  const lightingPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Lighting.exe');
  if (!existsSync(lightingPath)) {
    fail(`the Dynamic Lighting helper was not produced at ${lightingPath}`);
  }
  // The helper's identity manifest, so a development or unsigned copy can get
  // Windows' lamps through Developer Mode (lighting-identity.ts).
  const { version } = JSON.parse(
    readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
  ) as { version: string };
  writeDevelopmentIdentity(
    path.dirname(lightingPath),
    version,
    path.join(ROOT, 'assets', 'icons'),
  );
  // Packaged beside the others (`extraResources` in package.json): without it
  // the installed Processes list has nothing to measure its rows with.
  const meterPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Meter.exe');
  if (!existsSync(meterPath)) {
    fail(`the Processes meter was not produced at ${meterPath}`);
  }
  // Game profiles' watcher, packaged beside them: without it the Games page
  // has a list to edit and no way to know which game came to the front.
  const gameWatchPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Games.exe');
  if (!existsSync(gameWatchPath)) {
    fail(`the game watcher was not produced at ${gameWatchPath}`);
  }
  // The compact player's system volume, packaged beside them: without it the
  // player's slider has nothing to move when another program is playing.
  const volumeWatchPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Volume.exe');
  if (!existsSync(volumeWatchPath)) {
    fail(`the system volume helper was not produced at ${volumeWatchPath}`);
  }
  // The sound core, packaged beside them: without it the engine's line is
  // held by a process that a window being put away could one day take along.
  const soundCorePath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Core.exe');
  if (!existsSync(soundCorePath)) {
    fail(`the sound core was not produced at ${soundCorePath}`);
  }
  // The output watcher, packaged beside them: without it the app hears of a
  // headset plugged in only when its window is next come back to.
  const outputWatchPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Outputs.exe');
  if (!existsSync(outputWatchPath)) {
    fail(`the output watcher was not produced at ${outputWatchPath}`);
  }
  // What other programs are playing, packaged beside them: without it the
  // transport bar never hears of Spotify, a browser tab or VLC.
  const mediaWatchPath = path.join(BUILD_DIR, 'bin', 'FluidEQ-Media.exe');
  if (!existsSync(mediaWatchPath)) {
    fail(`the media helper was not produced at ${mediaWatchPath}`);
  }
}
console.log(`native dsp build: ${hostPath}`);
