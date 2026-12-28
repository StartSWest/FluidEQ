/**
 * Every program file of a Windows release, and who answers for it.
 *
 * Windows' Smart App Control refuses to load a file nobody signed, and a
 * program that needs that file then does not open: the public 3.1 showed no
 * window in Windows Sandbox because Electron's own `ffmpeg.dll` carries no
 * signature (2026-12-27). The gate of that day looked at our programs and
 * the runtimes beside the engine, and at nothing else, so the release passed.
 *
 * So a release is refused unless each `.exe`, `.dll`, `.node` and `.msix` in
 * it is one of these:
 *
 *   - ours, and signed by us;
 *   - somebody else's, with its own maker's valid signature and never ours;
 *   - in `KNOWN_FILES`, at that exact path and with that exact content.
 *
 * A file that is none of them stops the release until somebody adds it here
 * on purpose. An entry whose file is no longer shipped stops it as well, so
 * an exception goes away together with what it was made for.
 *
 * By path and never by name alone: the package holds two `dxcompiler.dll`,
 * Electron's without a signature and ONNX Runtime's with Microsoft's.
 */

import fs from 'fs';
import path from 'path';

import {
  commonNameOf,
  IAuthenticode,
  isSignedBy,
  readAuthenticodes,
  sha256Hex,
} from './sign-engine';
import { peContent } from '../../src/main/engineContent';

export interface IKnownFile {
  /** Where it is in the packaged app, with forward slashes. */
  path: string;
  /**
   * SHA-256 of the file as its maker publishes it, leaving out what a
   * signature adds (`peContent`), so it is the same number before and after
   * we sign it. A new version of the file needs its number here.
   */
  digest: string;
  /** `us`: not ours, and signed by us all the same. `nobody`: as it comes. */
  signedBy: 'us' | 'nobody';
  /** Why it may ship like this. */
  reason: string;
}

/**
 * Electron publishes one checksum, for the zip these four come out of.
 * Signed by us on Ivan's word (2026-12-27): without `ffmpeg.dll` no window
 * of FluidEQ opens, and Smart App Control refuses it unsigned.
 */
const FROM_ELECTRON =
  'Electron ships it without a signature, and Windows may refuse it like that; the number is of the file inside electron-v44.13.3-win32-x64.zip, whose checksum Electron publishes';

/**
 * The files that are neither ours nor signed by their maker.
 *
 * The packaging signs every `us` here (`signKnownFiles`) and the gate holds
 * the release to the same list, so whether we sign one of them is decided in
 * this one place.
 */
export const KNOWN_FILES: readonly IKnownFile[] = [
  {
    path: 'ffmpeg.dll',
    digest: '14315814a592bbe44eae6d683c8a08a37094ecf8fecd8f33c2eeb757d917a261',
    signedBy: 'us',
    reason: FROM_ELECTRON,
  },
  {
    path: 'dxcompiler.dll',
    digest: '91b58397d182cea42c0f147349cc1709a38ba14899ba06eb4bf07151adf03ae9',
    signedBy: 'us',
    reason: FROM_ELECTRON,
  },
  {
    path: 'vk_swiftshader.dll',
    digest: '04db1b04997d090f1dda352d88b4b9ab8171b906153ae9b0a6b3fe0feca2e32c',
    signedBy: 'us',
    reason: FROM_ELECTRON,
  },
  {
    path: 'vulkan-1.dll',
    digest: '840de2b1bc817a9ae7f306a6936bbf305ca2d74abe6ad9480494a55b5cbce240',
    signedBy: 'us',
    reason: FROM_ELECTRON,
  },
  {
    path: 'resources/equalizer-apo/equalizer-apo-setup.exe',
    digest: '680e3494de198c47b7dd63691d800a89acdc3218a98d4d7962a5653bc1e2d750',
    signedBy: 'nobody',
    reason:
      'the Equalizer APO installer, handed over exactly as its author publishes it; the whole file is held to APO_INSTALLER_SHA256 as well',
  },
  {
    path: 'resources/elevate.exe',
    digest: '0e4194ef6e9b34cc5fe8e9b483674c4db9d2ade24f4e66b464590474cccb6f70',
    signedBy: 'us',
    reason:
      "electron-builder's (nsis-3.0.4.1); it asks for administrator rights for an update, and unsigned that prompt names nobody",
  },
  {
    // Goes away with koffi, together with this entry.
    path: 'resources/app.asar.unpacked/node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.node',
    digest: 'de5037e204217b4697aff1c21917038919e4fac31514f0b990b9f6baeab75f63',
    signedBy: 'us',
    reason:
      "koffi 3.2.1, whose maker ships it without a signature and whose MIT licence lets us sign it; the package's own checksum is in pnpm-lock.yaml",
  },
];

/** The output list's helper, as `src/main/audioDevices.ts` looks for it. */
export const OUTPUT_LIST_HELPER = 'FluidEQ-AudioDevices.dll';
/** Its folder, apart from the engine's (`output-list-helper.ts` says why). */
export const OUTPUT_LIST_FOLDER = 'output-list';

/** FluidEQ's own programs, engine and lighting package. */
const isOurs = (name: string) =>
  name === 'FluidEQ.exe' ||
  name === `resources/${OUTPUT_LIST_FOLDER}/${OUTPUT_LIST_HELPER}` ||
  /^resources\/native\/FluidEQ-[^/]+\.(?:exe|dll|msix)$/.test(name);

/** A program file as shipped. */
export interface IReleaseFile {
  /** Its path in the packaged app, with forward slashes. */
  name: string;
  signature: IAuthenticode;
  /** Its content's SHA-256, leaving out what a signature adds. */
  digest: string;
}

const describe = ({ status, subject }: IAuthenticode) =>
  `${status}${subject ? `, by "${subject}"` : ''}`;

const fileProblem = (
  { name, signature, digest }: IReleaseFile,
  publisher: string,
  known: readonly IKnownFile[],
): string | undefined => {
  const reads = `${name} reads as ${describe(signature)}`;
  const entry = known.find((one) => one.path === name);
  if (entry && entry.digest !== digest) {
    return (
      `${name} is not the file on the list of known ones: its content is ` +
      `${digest}, and ${entry.digest} was expected (${entry.reason}). If it ` +
      'is a new version, check it at its maker and put its number there.'
    );
  }
  if (isOurs(name) || entry?.signedBy === 'us') {
    return isSignedBy(signature, publisher)
      ? undefined
      : `${reads}, not as signed by "${publisher}".`;
  }
  if (entry) {
    return signature.status === 'NotSigned'
      ? undefined
      : `${reads}: it ships exactly as its maker publishes it, unsigned.`;
  }
  if (signature.status !== 'Valid') {
    return (
      `${reads}, and nobody answers for it: Windows may refuse to load it. ` +
      'Ship its maker’s signed file, or add it on purpose to KNOWN_FILES ' +
      'in release-files.ts with its reason.'
    );
  }
  return commonNameOf(signature.subject) === publisher
    ? `${reads}: it is not ours to sign.`
    : undefined;
};

/** Why these are not a release's program files, or nothing. */
export const releaseFileProblems = (
  files: readonly IReleaseFile[],
  publisher: string,
  known: readonly IKnownFile[] = KNOWN_FILES,
): string[] => [
  ...files.flatMap((file) => fileProblem(file, publisher, known) ?? []),
  ...known
    .filter((entry) => !files.some(({ name }) => name === entry.path))
    .map(
      (entry) =>
        `${entry.path} is on the list of known files and is not in the app: ` +
        'take it off the list, or find out why it is missing.',
    ),
];

const contentOf = (file: string): string => {
  const bytes = fs.readFileSync(file);
  return peContent(bytes)?.digest ?? sha256Hex(bytes);
};

const PROGRAM_FILE = /\.(?:exe|dll|node|msix)$/i;

/** Whatever its name says, Windows runs or loads what starts like this. */
const startsAsProgram = (file: string): boolean => {
  const start = Buffer.alloc(2);
  const handle = fs.openSync(file, 'r');
  try {
    fs.readSync(handle, start, 0, start.length, 0);
  } finally {
    fs.closeSync(handle);
  }
  return start.toString('latin1') === 'MZ';
};

/**
 * Every file under a folder. A link is an error and never followed or left
 * out: what it points at would ship without anybody having looked at it.
 */
const filesUnder = (folder: string): string[] =>
  fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const at = path.join(folder, entry.name);
    if (entry.isDirectory()) return filesUnder(at);
    if (!entry.isFile()) throw new Error(`${at} is a link, not a file.`);
    return [at];
  });

/** The program files of a packaged app, with who signed each. */
export const readReleaseFiles = (
  appFolder: string,
  read: (files: string[]) => IAuthenticode[] = readAuthenticodes,
): IReleaseFile[] => {
  const files = filesUnder(appFolder).filter(
    (file) => PROGRAM_FILE.test(file) || startsAsProgram(file),
  );
  const signatures = read(files);
  return files.map((file, at) => ({
    name: path.relative(appFolder, file).split(path.sep).join('/'),
    signature: signatures[at],
    digest: contentOf(file),
  }));
};

/**
 * Signs the one library of ours that nothing else signs: electron-builder
 * takes the programs, and the engine is signed before its setup program is
 * compiled with its digest (sign-engine.ts).
 */
export const signOutputListHelper = async (
  appFolder: string,
  sign: (file: string) => Promise<boolean>,
): Promise<void> => {
  const file = path.join(
    appFolder,
    'resources',
    OUTPUT_LIST_FOLDER,
    OUTPUT_LIST_HELPER,
  );
  if (!fs.existsSync(file)) {
    throw new Error(`${file} is to be signed and is not in the app.`);
  }
  if (!(await sign(file))) {
    throw new Error(`${file} was not signed.`);
  }
};

/**
 * Signs the files of the list that are not ours and go out in our name.
 *
 * Only once every one of them is, byte for byte, what its maker published:
 * our signature on a changed file would vouch for whatever changed it.
 *
 * Not the `.exe`: electron-builder signs each of those itself, and adds
 * `elevate.exe` only after the hook this runs from. Not through `signExts`
 * either, which goes by the end of a name: `dxcompiler.dll` there would
 * also put our name on Microsoft's.
 */
export const signKnownFiles = async (
  appFolder: string,
  sign: (file: string) => Promise<boolean>,
  known: readonly IKnownFile[] = KNOWN_FILES,
): Promise<string[]> => {
  const ours = known.filter(
    (entry) => entry.signedBy === 'us' && !/\.exe$/i.test(entry.path),
  );
  ours.forEach(({ path: name, digest }) => {
    const file = path.join(appFolder, name);
    if (!fs.existsSync(file)) {
      throw new Error(`${file} is to be signed and is not in the app.`);
    }
    const content = contentOf(file);
    if (content !== digest) {
      throw new Error(
        `${file} is not the file its maker published, so it is not signed: ` +
          `its content is ${content}, and ${digest} was expected.`,
      );
    }
  });
  // One at a time: they share one signing account.
  await ours.reduce(async (before, { path: name }) => {
    await before;
    const file = path.join(appFolder, name);
    if (!(await sign(file))) {
      throw new Error(`${file} was not signed.`);
    }
  }, Promise.resolve());
  return ours.map((entry) => entry.path);
};
