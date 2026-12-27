/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Microsoft's C++ runtime, and the two things the native build refuses to
 * finish without.
 *
 * **Our own programs ask for none of it.** They carry it inside
 * (`native/CMakeLists.txt`). Up to 3.1.0 the engine asked for
 * `msvcp140.dll`, and in audiodg.exe Windows gave it whichever copy another
 * program's effect had already loaded; an old one faulted it before its first
 * line (issue 113), and nothing anywhere said so.
 *
 * **What asks for it has it beside it.** That is Microsoft's own ONNX Runtime.
 * Windows does not come with these files: they arrive with Microsoft's
 * redistributable, which most machines have from some other program, so a
 * file that is asked for and not shipped fails only on the machines without
 * it. The list was kept by hand once, and nothing compared it with what the
 * programs ask for.
 */
import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';

/** Every runtime file that ships beside ONNX Runtime. */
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

/** The files of Microsoft's redistributable, which Windows does not have. */
const redistributed = (redistributable: string): Set<string> =>
  new Set(readdirSync(redistributable).map((name) => name.toLowerCase()));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Our programs an installer takes from the build's folder, by the list the
 * installer itself reads (`extraResources` in package.json).
 *
 * The folder is never emptied, so it also holds what earlier versions built:
 * the wallpaper's program, which left for FluidWallpapers, stood there for
 * months, and checking every `FluidEQ-*` in it stopped `pnpm dev` on a file
 * nobody ships (2026-12-27).
 */
export const shippedPrograms = (packageJson: unknown): string[] => {
  const build = isRecord(packageJson) ? packageJson.build : undefined;
  const resources = isRecord(build) ? build.extraResources : undefined;
  return (Array.isArray(resources) ? resources : [])
    .filter(
      (entry): entry is Record<string, unknown> =>
        isRecord(entry) &&
        entry.from === 'native/.build/bin' &&
        entry.to === 'native',
    )
    .flatMap(({ filter }) => (Array.isArray(filter) ? filter : []))
    .filter((name): name is string => typeof name === 'string')
    .map((name) => name.replace(/\{,(\.[a-z]+)\}$/, '$1'))
    .filter((name) => /^FluidEQ-[^/*]+\.(exe|dll)$/i.test(name));
};

export interface IAskedRuntime {
  program: string;
  asked: string[];
}

/** Those of `programs` that ask for the runtime instead of carrying it. */
export const askingForRuntime = (
  folder: string,
  programs: readonly string[],
  redistributable: string,
): IAskedRuntime[] => {
  const runtime = redistributed(redistributable);
  return programs
    .map((program) => ({
      program,
      asked: importedDlls(readFileSync(path.join(folder, program))).filter(
        (name) => runtime.has(name.toLowerCase()),
      ),
    }))
    .filter(({ asked }) => asked.length > 0);
};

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
  const notInWindows = redistributed(redistributable);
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
