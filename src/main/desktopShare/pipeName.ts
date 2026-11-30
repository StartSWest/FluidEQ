import { pipeNameOf } from '../../common/desktopShare/protocol';
import { pipeTagOf } from './peerCrypto';

/**
 * The desktop-sharing pipe for this user's apps in this Windows session
 * (spec §5.2.1): named from the key, so only a process that can read the key
 * can know it. Undefined when there is no key or no session id: then the app
 * runs without the channel, exactly as it does alone.
 *
 * SHARED WITH FLUIDEQ: copied byte for byte into FluidEQ at the same path.
 * Node only; no Electron.
 */
export function desktopPipeName({
  key,
  sessionId,
}: {
  /** The key's 32 raw bytes, read fresh for this round; undefined when unreadable. */
  key: Uint8Array | undefined;
  /** This process's Windows session id; throws when it cannot be read. */
  sessionId: () => number;
}): string | undefined {
  if (!key) {
    return undefined;
  }
  let session: number;
  try {
    session = sessionId();
  } catch {
    return undefined;
  }
  if (!Number.isSafeInteger(session) || session < 0) {
    return undefined;
  }
  return pipeNameOf(pipeTagOf(key), session);
}
