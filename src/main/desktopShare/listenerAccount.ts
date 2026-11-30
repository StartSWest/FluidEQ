import { join } from 'node:path';
import type { TListenerAccount } from './peerLink';

/**
 * FluidWallpapers' `listenerAccount` for the link (`peerLink.ts`, spec
 * §5.2.1): whose Windows account runs the process listening on a pipe,
 * against ours. Any account can list the pipe's name and create it while
 * neither app holds it; the link never says a word to such a listener.
 *
 * kernel32 and advapi32 through koffi, loaded on the first call, on Windows
 * alone (as `windowsSession.ts` does). Tests use `createListenerAccountCheck`
 * with fake calls and never load it.
 *
 * - Asking opens the pipe once, with no access: the listener sees one
 *   connection that says nothing and closes at once, which holds nothing
 *   there (silence never does).
 * - Between this check and the connect that follows, the name could change
 *   hands only if our listener quit and another account created it in that
 *   instant. That account still cannot prove the key.
 * - No SID is ever logged.
 *
 * FluidWallpapers' own, not one of the shared files: FluidEQ makes the same
 * check through its own native helpers. It is Node and koffi only, so FluidEQ
 * may copy it as it is.
 */

/** The native calls the check needs. */
export interface IAccountCalls {
  /**
   * The process serving `pipe`; undefined when there is nobody to ask now
   * (the name is free, or every instance is busy). Throws when Windows
   * cannot say.
   */
  serverProcessId(pipe: string): number | undefined;
  /** Whether `processId` runs as this process's user; false when it cannot be told. */
  sameUser(processId: number): boolean;
}

/** The link's `listenerAccount`, from `calls` bound on first use. */
export function createListenerAccountCheck(
  bind: () => IAccountCalls,
): (name: string) => TListenerAccount {
  let calls: IAccountCalls | undefined;
  return (name) => {
    calls ??= bind();
    const processId = calls.serverProcessId(name);
    if (processId === undefined) {
      return 'none';
    }
    return calls.sameUser(processId) ? 'ours' : 'another';
  };
}

const OPEN_EXISTING = 3;
const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
const TOKEN_QUERY = 0x0008;
const TOKEN_USER = 1;
/** TOKEN_USER is a SID_AND_ATTRIBUTES and the SID itself (68 bytes at most). */
const TOKEN_USER_BYTES = 256;
const INVALID_HANDLE_VALUE = 0xffffffffffffffffn;

const bindWindows = (): IAccountCalls => {
  // A native dependency, external to the bundle and loaded only here, on
  // Windows, on first use.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const koffi = require('koffi') as typeof import('koffi');
  const system32 = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');
  const kernel32 = koffi.load(join(system32, 'kernel32.dll'));
  const advapi32 = koffi.load(join(system32, 'advapi32.dll'));

  const createFile = kernel32.func(
    'void * __stdcall CreateFileW(str16 name, uint32_t access, uint32_t share, void *security, uint32_t disposition, uint32_t flags, void *template)',
  );
  const closeHandle = kernel32.func('int __stdcall CloseHandle(void *handle)');
  const serverProcessId = kernel32.func(
    'int __stdcall GetNamedPipeServerProcessId(void *pipe, _Out_ uint32_t *processId)',
  );
  const openProcess = kernel32.func(
    'void * __stdcall OpenProcess(uint32_t access, int inherit, uint32_t processId)',
  );
  const currentProcess = kernel32.func('void * __stdcall GetCurrentProcess()');
  const localFree = kernel32.func('void * __stdcall LocalFree(void *memory)');
  const openProcessToken = advapi32.func(
    'int __stdcall OpenProcessToken(void *process, uint32_t access, _Out_ void **token)',
  );
  const tokenInformation = advapi32.func(
    'int __stdcall GetTokenInformation(void *token, int kind, _Out_ uint8_t *information, uint32_t length, _Out_ uint32_t *returned)',
  );
  const sidToText = advapi32.func(
    'int __stdcall ConvertSidToStringSidW(void *sid, _Out_ void **text)',
  );

  /** The user SID of `process`'s token, as text; undefined when it cannot be read. */
  const userOf = (process: unknown): string | undefined => {
    const token: unknown[] = [null];
    if (!openProcessToken(process, TOKEN_QUERY, token)) {
      return undefined;
    }
    try {
      const information = Buffer.alloc(TOKEN_USER_BYTES);
      if (!tokenInformation(token[0], TOKEN_USER, information, information.length, [0])) {
        return undefined;
      }
      // TOKEN_USER starts with the SID's address.
      const sid = koffi.decode(information, 'void *');
      const text: unknown[] = [null];
      if (!sidToText(sid, text)) {
        return undefined;
      }
      try {
        return koffi.decode(text[0], 'char16_t', -1) as string;
      } finally {
        localFree(text[0]);
      }
    } finally {
      closeHandle(token[0]);
    }
  };

  let ourUser: string | undefined;

  return {
    serverProcessId: (pipe) => {
      // No access asked: enough to ask who serves it.
      const handle = createFile(pipe, 0, 0, null, OPEN_EXISTING, 0, null);
      if (handle === null || koffi.address(handle) === INVALID_HANDLE_VALUE) {
        return undefined;
      }
      try {
        const processId = [0];
        if (!serverProcessId(handle, processId)) {
          throw new Error('GetNamedPipeServerProcessId failed');
        }
        return processId[0];
      } finally {
        closeHandle(handle);
      }
    },
    sameUser: (processId) => {
      ourUser ??= userOf(currentProcess());
      if (ourUser === undefined) {
        throw new Error('The user of this process could not be read');
      }
      const process = openProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, processId);
      if (process === null) {
        // Another account's process cannot even be opened.
        return false;
      }
      try {
        return userOf(process) === ourUser;
      } finally {
        closeHandle(process);
      }
    },
  };
};

/** Whose account listens on a pipe. Throws off Windows. */
export const listenerAccountOfPipe: (name: string) => TListenerAccount =
  process.platform === 'win32'
    ? createListenerAccountCheck(bindWindows)
    : () => {
        throw new Error(`No named pipes to ask about on ${process.platform}`);
      };
