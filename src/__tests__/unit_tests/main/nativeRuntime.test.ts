/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the native build refuses to finish without: programs of ours that carry
 * Microsoft's C++ runtime, and every file of it that ONNX Runtime asks for,
 * beside it. Up to 3.1.0 the engine asked Windows for the runtime, and Windows
 * gave it an old copy another program's effect had loaded (issue 113).
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  askingForRuntime,
  importedDlls,
  missingRuntime,
  RUNTIME_DLLS,
  shippedPrograms,
} from '../../../../.erb/scripts/native-runtime';

const PE_AT = 0x80;
const OPTIONAL_BYTES = 240;
const SECTION_IN_FILE = 0x200;
/** Where Windows would load the section: never where it is in the file. */
const SECTION_LOADED_AT = 0x3000;

/** The smallest 64-bit Windows program that asks for these DLLs. */
const programAskingFor = (names: readonly string[]): Buffer => {
  const bytes = Buffer.alloc(0x1000);
  bytes.writeUInt16LE(0x5a4d, 0);
  bytes.writeUInt32LE(PE_AT, 0x3c);
  bytes.writeUInt32LE(0x00004550, PE_AT);
  bytes.writeUInt16LE(1, PE_AT + 6);
  bytes.writeUInt16LE(OPTIONAL_BYTES, PE_AT + 20);
  const optional = PE_AT + 24;
  bytes.writeUInt16LE(0x20b, optional);
  const section = optional + OPTIONAL_BYTES;
  const size = bytes.length - SECTION_IN_FILE;
  bytes.writeUInt32LE(SECTION_LOADED_AT, section + 12);
  bytes.writeUInt32LE(size, section + 16);
  bytes.writeUInt32LE(SECTION_IN_FILE, section + 20);
  if (names.length === 0) {
    return bytes;
  }
  bytes.writeUInt32LE(SECTION_LOADED_AT, optional + 112 + 8);
  let text = (names.length + 1) * 20;
  names.forEach((name, index) => {
    bytes.writeUInt32LE(
      SECTION_LOADED_AT + text,
      SECTION_IN_FILE + index * 20 + 12,
    );
    text += bytes.write(`${name}\0`, SECTION_IN_FILE + text, 'latin1');
  });
  return bytes;
};

describe('the C++ runtime beside the native programs', () => {
  let folder: string;
  let redistributable: string;

  beforeEach(() => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-runtime-'));
    folder = path.join(root, 'bin');
    redistributable = path.join(root, 'redist');
    fs.mkdirSync(folder);
    fs.mkdirSync(redistributable);
    [...RUNTIME_DLLS, 'msvcp140_2.dll'].forEach((name) =>
      fs.writeFileSync(path.join(redistributable, name), ''),
    );
  });

  afterEach(() => {
    fs.rmSync(path.dirname(folder), { recursive: true, force: true });
  });

  const put = (name: string, asksFor: readonly string[]): void =>
    fs.writeFileSync(path.join(folder, name), programAskingFor(asksFor));

  it('reads what a program asks for, in the names it uses', () => {
    expect(
      importedDlls(programAskingFor(['KERNEL32.dll', 'MSVCP140.dll'])),
    ).toEqual(['KERNEL32.dll', 'MSVCP140.dll']);
    expect(importedDlls(programAskingFor([]))).toEqual([]);
  });

  it('refuses a file it cannot read, rather than passing it', () => {
    expect(() => importedDlls(Buffer.from('not a program'))).toThrow(
      'not a Windows program',
    );
  });

  it('names a program that asks for the runtime instead of carrying it', () => {
    put('FluidEQ-Engine.dll', [
      'KERNEL32.dll',
      'MSVCP140.dll',
      'api-ms-win-crt-math-l1-1-0.dll',
    ]);
    // The control: Windows' own C library is not Microsoft's redistributable.
    put('FluidEQ-DSP.exe', ['KERNEL32.dll', 'api-ms-win-crt-math-l1-1-0.dll']);
    expect(
      askingForRuntime(
        folder,
        ['FluidEQ-DSP.exe', 'FluidEQ-Engine.dll'],
        redistributable,
      ),
    ).toEqual([{ program: 'FluidEQ-Engine.dll', asked: ['MSVCP140.dll'] }]);
  });

  it('names the program and the file it would not find', () => {
    RUNTIME_DLLS.filter((name) => name !== 'msvcp140_atomic_wait.dll').forEach(
      (name) => put(name, ['KERNEL32.dll']),
    );
    put('FluidEQ-Engine.dll', [
      'KERNEL32.dll',
      'MSVCP140.dll',
      'MSVCP140_ATOMIC_WAIT.dll',
    ]);
    expect(
      missingRuntime(folder, ['FluidEQ-Engine.dll'], redistributable),
    ).toEqual([
      { program: 'FluidEQ-Engine.dll', missing: ['MSVCP140_ATOMIC_WAIT.dll'] },
    ]);
  });

  it('is content once the file is beside it, whatever the case of its name', () => {
    RUNTIME_DLLS.forEach((name) => put(name, ['KERNEL32.dll']));
    put('FluidEQ-Engine.dll', ['MSVCP140.dll', 'MSVCP140_ATOMIC_WAIT.dll']);
    expect(
      missingRuntime(folder, ['FluidEQ-Engine.dll'], redistributable),
    ).toEqual([]);
  });

  it('checks the runtime files themselves, which ask for one another', () => {
    put('msvcp140.dll', ['MSVCP140_2.dll']);
    expect(missingRuntime(folder, [], redistributable)).toEqual([
      { program: 'msvcp140.dll', missing: ['MSVCP140_2.dll'] },
    ]);
  });

  it('leaves alone what Windows has, and a program this build did not make', () => {
    put('FluidEQ-Meter.exe', ['KERNEL32.dll', 'd3d12.dll']);
    expect(
      missingRuntime(
        folder,
        ['FluidEQ-Meter.exe', 'FluidEQ-Lighting.exe'],
        redistributable,
      ),
    ).toEqual([]);
  });
});

describe('which programs are looked at', () => {
  it('those an installer takes, and nothing an earlier version left behind', () => {
    const shipped = shippedPrograms(
      JSON.parse(
        fs.readFileSync(
          path.join(__dirname, '../../../../package.json'),
          'utf8',
        ),
      ),
    );
    expect(shipped).toEqual(
      expect.arrayContaining([
        'FluidEQ-Engine.dll',
        'FluidEQ-Engine-Setup.exe',
        'FluidEQ-DSP.exe',
        'FluidEQ-Core.exe',
      ]),
    );
    // It stands in many a build folder still: it left for FluidWallpapers.
    expect(shipped).not.toContain('FluidEQ-Wallpaper.exe');
    // Microsoft's own are checked as what a program asks for, not as ours.
    expect(shipped).not.toContain('onnxruntime.dll');
  });

  it('none, of a list that is not there', () => {
    expect(shippedPrograms({})).toEqual([]);
    expect(
      shippedPrograms({ build: { extraResources: ['./opra/**'] } }),
    ).toEqual([]);
  });
});
