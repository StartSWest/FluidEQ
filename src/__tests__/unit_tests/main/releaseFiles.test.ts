/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * No program file reaches a release without somebody answering for it
 * (`.erb/scripts/release-files.ts`): Windows refuses to load an unsigned one
 * where Smart App Control is on, and FluidEQ then does not open.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

import electronPackage from 'electron/package.json';
import manifest from '../../../../package.json';
import { shippedPrograms } from '../../../../.erb/scripts/native-runtime';
import {
  IReleaseFile,
  KNOWN_FILES,
  OUTPUT_LIST_FOLDER,
  OUTPUT_LIST_HELPER,
  readReleaseFiles,
  releaseFileProblems,
  signKnownFiles,
  signOutputListHelper,
} from '../../../../.erb/scripts/release-files';
import { IAuthenticode, sha256Hex } from '../../../../.erb/scripts/sign-engine';
import { LIGHTING_IDENTITY_PACKAGE } from '../../../main/lighting/lightingPath';

const PUBLISHER = 'FluidEQ Test Publisher';
const OURS: IAuthenticode = {
  status: 'Valid',
  subject: `CN=${PUBLISHER}, O=${PUBLISHER}, C=US`,
};
const MICROSOFTS: IAuthenticode = {
  status: 'Valid',
  subject: 'CN=Microsoft Corporation, O=Microsoft Corporation, C=US',
};
const NOBODYS: IAuthenticode = { status: 'NotSigned', subject: '' };

const KOFFI = KNOWN_FILES.find(({ path: at }) => at.endsWith('koffi.node'));
const ELECTRONS = [
  'ffmpeg.dll',
  'dxcompiler.dll',
  'vk_swiftshader.dll',
  'vulkan-1.dll',
];
const APO = 'resources/equalizer-apo/equalizer-apo-setup.exe';
const RUNTIME_DXCOMPILER =
  'resources/app.asar.unpacked/node_modules/onnxruntime-node/bin/napi-v6/win32/x64/dxcompiler.dll';

const file = (name: string, signature: IAuthenticode): IReleaseFile => ({
  name,
  signature,
  digest: 'whatever',
});

/** A release with nothing wrong in it. */
const GOOD: IReleaseFile[] = [
  file('FluidEQ.exe', OURS),
  file('resources/native/FluidEQ-Engine.dll', OURS),
  file('resources/native/FluidEQ-Engine-Setup.exe', OURS),
  file(`resources/native/${LIGHTING_IDENTITY_PACKAGE}`, OURS),
  file('resources/native/vcruntime140.dll', MICROSOFTS),
  file(RUNTIME_DXCOMPILER, MICROSOFTS),
  ...KNOWN_FILES.map((known) => ({
    name: known.path,
    signature: known.signedBy === 'us' ? OURS : NOBODYS,
    digest: known.digest,
  })),
];

/** The good release with one file changed, or added when it has none such. */
const withFile = (name: string, change: Partial<IReleaseFile>) => [
  ...GOOD.filter((one) => one.name !== name),
  { ...(GOOD.find((one) => one.name === name) ?? file(name, OURS)), ...change },
];
const problems = (files: IReleaseFile[]) =>
  releaseFileProblems(files, PUBLISHER);

describe('the program files of a release', () => {
  it('passes ours, their makers’ and the known ones', () => {
    expect(problems(GOOD)).toEqual([]);
  });

  it.each([
    ['resources/app.asar.unpacked/node_modules/new-thing/new-thing.node'],
    ['resources/new-tool.exe'],
    ['new.dll'],
    // A known name anywhere but in its own place is not the known file.
    ['resources/ffmpeg.dll'],
  ])('refuses %s, unsigned and on no list', (name) => {
    const found = problems([...GOOD, file(name, NOBODYS)]);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(name);
    // The control: signed by its own maker, the same file passes.
    expect(problems([...GOOD, file(name, MICROSOFTS)])).toEqual([]);
  });

  it('refuses a signature Windows does not accept', () => {
    expect(
      problems(
        withFile('resources/native/vcruntime140.dll', {
          signature: { ...MICROSOFTS, status: 'HashMismatch' },
        }),
      ),
    ).toHaveLength(1);
  });

  it('refuses our name on a file that is somebody else’s', () => {
    [RUNTIME_DXCOMPILER, APO].forEach((name) =>
      expect(problems(withFile(name, { signature: OURS }))).toHaveLength(1),
    );
  });

  it('refuses one of ours, or one we vouch for, that is not signed', () => {
    [
      'FluidEQ.exe',
      'resources/native/FluidEQ-Engine.dll',
      `resources/native/${LIGHTING_IDENTITY_PACKAGE}`,
      'resources/elevate.exe',
      ...ELECTRONS,
      KOFFI?.path ?? 'koffi is not on the list',
    ].forEach((name) =>
      expect(problems(withFile(name, { signature: NOBODYS }))).toHaveLength(1),
    );
  });

  it('refuses a known file with other content', () => {
    KNOWN_FILES.forEach((known) => {
      const found = problems(withFile(known.path, { digest: 'another' }));
      expect(found).toHaveLength(1);
      expect(found[0]).toContain('another');
    });
  });

  it('refuses an entry whose file is no longer in the app', () => {
    KNOWN_FILES.forEach((known) =>
      expect(
        problems(GOOD.filter(({ name }) => name !== known.path)),
      ).toHaveLength(1),
    );
  });
});

describe('the list of known files', () => {
  // A new Electron or koffi has new files: this says so on the day of the
  // update and not on the day of the release.
  it('is about the versions FluidEQ is built with', () => {
    const electrons = KNOWN_FILES.filter(({ reason }) =>
      reason.includes('Electron publishes'),
    );
    expect(electrons.map((known) => known.path)).toEqual(ELECTRONS);
    electrons.forEach(({ reason }) =>
      expect(reason).toContain(`electron-v${electronPackage.version}-`),
    );
    const shipped = fs.readFileSync('release/app/package.json', 'utf8');
    const koffi = /"koffi": "([^"]+)"/.exec(shipped)?.[1];
    expect(KOFFI?.reason).toContain(`koffi ${koffi},`);
  });

  it('names each file once, with a reason and a number', () => {
    expect(new Set(KNOWN_FILES.map((known) => known.path)).size).toBe(
      KNOWN_FILES.length,
    );
    KNOWN_FILES.forEach(({ digest, reason }) => {
      expect(digest).toMatch(/^[0-9a-f]{64}$/);
      expect(reason).not.toBe('');
    });
  });
});

describe('on the disk', () => {
  let app: string;
  const put = (name: string, content: string) => {
    const at = path.join(app, name);
    fs.mkdirSync(path.dirname(at), { recursive: true });
    fs.writeFileSync(at, content);
  };
  beforeEach(() => {
    app = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-release-files-'));
  });
  afterEach(() => fs.rmSync(app, { recursive: true, force: true }));

  it('reads every program file, whatever it is called', () => {
    put('FluidEQ.exe', 'MZ the app');
    put('resources/deep/er/thing.NODE', 'no program header');
    put('resources/disguised.bin', 'MZ a program all the same');
    put('LICENSE.txt', 'Mozilla');
    put('empty.txt', '');
    const files = readReleaseFiles(app, (asked) =>
      asked.map((name) => ({ status: 'Valid', subject: path.basename(name) })),
    );
    expect(files.map(({ name }) => name).sort()).toEqual([
      'FluidEQ.exe',
      'resources/deep/er/thing.NODE',
      'resources/disguised.bin',
    ]);
    files.forEach(({ name, signature }) =>
      expect(signature.subject).toBe(path.basename(name)),
    );
    expect(files.find(({ name }) => name === 'FluidEQ.exe')?.digest).toBe(
      sha256Hex(Buffer.from('MZ the app')),
    );
  });

  /** The list, for files whose whole content is `MZ`. */
  const known = KNOWN_FILES.map((one) => ({
    ...one,
    digest: sha256Hex(Buffer.from('MZ')),
  }));

  // electron-builder signs elevate.exe itself, and nobody signs Equalizer
  // APO's installer.
  it('signs Electron’s four and koffi, and nothing else', async () => {
    known.forEach((one) => put(one.path, 'MZ'));
    put(RUNTIME_DXCOMPILER, 'MZ');
    const sign = jest.fn(async (_file: string) => true);
    await signKnownFiles(app, sign, known);
    expect(sign.mock.calls.map(([asked]) => asked)).toEqual(
      [...ELECTRONS, KOFFI?.path ?? ''].map((name) => path.join(app, name)),
    );
  });

  // Compiled on the user's PC until 3.1.0, and refused there by Windows.
  it('signs the output list’s helper, and stops without it', async () => {
    const at = `resources/${OUTPUT_LIST_FOLDER}/${OUTPUT_LIST_HELPER}`;
    const sign = jest.fn(async (_file: string) => true);
    await expect(signOutputListHelper(app, sign)).rejects.toThrow(
      'not in the app',
    );
    expect(sign).not.toHaveBeenCalled();
    put(at, 'MZ');
    await signOutputListHelper(app, sign);
    expect(sign.mock.calls).toEqual([
      [path.join(app, 'resources', OUTPUT_LIST_FOLDER, OUTPUT_LIST_HELPER)],
    ]);
    await expect(signOutputListHelper(app, async () => false)).rejects.toThrow(
      'was not signed',
    );
    expect(problems([...GOOD, file(at, NOBODYS)])).toHaveLength(1);
    expect(problems([...GOOD, file(at, OURS)])).toEqual([]);
  });

  // Beside the engine's setup program it stops every install of the engine:
  // that program refuses a library it was not built with.
  it('ships that helper in a folder of its own, compiled by every build', () => {
    expect(manifest.build.extraResources).toContainEqual({
      from: `native/.build/${OUTPUT_LIST_FOLDER}`,
      to: OUTPUT_LIST_FOLDER,
      filter: [OUTPUT_LIST_HELPER],
    });
    expect(OUTPUT_LIST_FOLDER).not.toBe('native');
    expect(shippedPrograms(manifest)).not.toContain(OUTPUT_LIST_HELPER);
    expect(manifest.scripts.build).toContain('pnpm build:output-list-helper');
    expect(manifest.scripts.package).toContain('pnpm build ');
  });

  it('signs nothing when one is not what its maker published', async () => {
    known.forEach((one) => put(one.path, 'MZ'));
    put(KOFFI?.path ?? '', 'MZ and something else');
    const sign = jest.fn(async () => true);
    await expect(signKnownFiles(app, sign, known)).rejects.toThrow(
      'not the file its maker published',
    );
    expect(sign).not.toHaveBeenCalled();
  });

  it('stops the build when one cannot be signed or is not there', async () => {
    const sign = jest.fn(async () => false);
    await expect(signKnownFiles(app, sign, known)).rejects.toThrow(
      'not in the app',
    );
    known.forEach((one) => put(one.path, 'MZ'));
    await expect(signKnownFiles(app, sign, known)).rejects.toThrow(
      'was not signed',
    );
  });
});
