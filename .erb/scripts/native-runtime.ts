/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Microsoft's C++ runtime, as the Windows programs here need it: which of its
 * files ship beside them, and the check that none is left out.
 *
 * Windows does not come with these files. They arrive with Microsoft's
 * redistributable, which most machines have from some other program, so a
 * file that is asked for and not shipped fails only on the machines without
 * it, and there it says nothing: Windows does not load the engine, the engine
 * never writes its first line, and the EQ changes nothing. From 2.0.0 to
 * 3.1.0 the engine asked for `msvcp140_atomic_wait.dll` and FluidEQ did not
 * carry it (issue 113). The list was kept by hand and nothing compared it
 * with what the programs ask for.
 */
import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';

/** Every runtime file that ships beside the engine and the helpers. */
export const RUNTIME_DLLS = [
  'msvcp140.dll',
  'msvcp140_1.dll',
  'msvcp140_atomic_wait.dll',
  'vcruntime140.dll',
  'vcruntime140_1.dll',
] as const;

const PE32 = 0x10b;
const PE32_PLUS = 0x20b;
/** The import table's place among the data directories. */
const IMPORT_DIRECTORY = 1;
const IMPORT_DESCRIPTOR_BYTES = 20;
const SECTION_HEADER_BYTES = 40;

/**
 * The DLLs a PE file asks Windows for as it is loaded, as it names them.
 *
 * Throws on a file that does not read as one: a program this cannot check is
 * not a program that passed.
 */
export const importedDlls = (bytes: Buffer): string[] => {
  const pe = bytes.length >= 0x40 ? bytes.readUInt32LE(0x3c) : 0;
  if (
    bytes.length < pe + 24 ||
    bytes.readUInt16LE(0) !== 0x5a4d ||
    bytes.readUInt32LE(pe) !== 0x00004550
  ) {
    throw new Error('not a Windows program');
  }
  const sectionCount = bytes.readUInt16LE(pe + 6);
  const optional = pe + 24;
  const sections = optional + bytes.readUInt16LE(pe + 20);
  const magic = bytes.readUInt16LE(optional);
  if (magic !== PE32 && magic !== PE32_PLUS) {
    throw new Error('not a Windows program');
  }

  /** Where in the file something loaded at `address` is kept. */
  const inFile = (address: number): number => {
    for (let index = 0; index < sectionCount; index += 1) {
      const header = sections + index * SECTION_HEADER_BYTES;
      const start = bytes.readUInt32LE(header + 12);
      const size = bytes.readUInt32LE(header + 16);
      if (address >= start && address < start + size) {
        return bytes.readUInt32LE(header + 20) + address - start;
      }
    }
    throw new Error(`nothing in the file is loaded at ${address}`);
  };

  const directories = optional + (magic === PE32 ? 96 : 112);
  const table = bytes.readUInt32LE(directories + IMPORT_DIRECTORY * 8);
  if (table === 0) {
    return [];
  }
  const names: string[] = [];
  for (
    let descriptor = inFile(table);
    bytes.readUInt32LE(descriptor + 12) !== 0;
    descriptor += IMPORT_DESCRIPTOR_BYTES
  ) {
    const name = inFile(bytes.readUInt32LE(descriptor + 12));
    names.push(bytes.toString('latin1', name, bytes.indexOf(0, name)));
  }
  return names;
};

export interface IMissingRuntime {
  program: string;
  missing: string[];
}

/**
 * The runtime files a folder's programs ask for that are not in it.
 *
 * `redistributable` is the folder of Microsoft's own files, the list of what
 * a Windows without them lacks. `programs` are the names to check; the
 * runtime files in the folder are checked with them, because they ask for one
 * another. A name that is not in the folder is another platform's, or an
 * optional helper this build left out.
 */
export const missingRuntime = (
  folder: string,
  programs: readonly string[],
  redistributable: string,
): IMissingRuntime[] => {
  const notInWindows = new Set(
    readdirSync(redistributable).map((name) => name.toLowerCase()),
  );
  const beside = new Set(readdirSync(folder).map((name) => name.toLowerCase()));
  return [...new Set([...programs, ...RUNTIME_DLLS])]
    .filter((program) => existsSync(path.join(folder, program)))
    .map((program) => ({
      program,
      missing: importedDlls(readFileSync(path.join(folder, program))).filter(
        (name) =>
          notInWindows.has(name.toLowerCase()) &&
          !beside.has(name.toLowerCase()),
      ),
    }))
    .filter(({ missing }) => missing.length > 0);
};
