/**
 * @jest-environment node
 */
import { createHash, generateKeyPairSync, sign } from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { parseMemberScenePayload } from '../../../common/memberSceneFile';
import { FLUIDEQ_CREATOR_ID } from '../../../common/plusGallery';
import { parseScenePackPayload } from '../../../common/scenePacks';
import { createMemberSceneStore } from '../../../main/memberScenes/store';
import {
  bringSceneParts,
  scenePartsOf,
  trimPreviewedParts,
} from '../../../main/plus/scenePartStore';
import { createScenePackStore } from '../../../main/scenePackStore';
import {
  trustMemberSceneKeyForTesting,
  trustScenePackKeyForTesting,
} from '../../../main/scenePackVerify';

/**
 * A wallpaper whose picture and models are in files of their own on the
 * server (premium 0187): brought, kept encrypted, held to their signed
 * hashes, and put back before anything reads the scene. The electron stand-in
 * reverses the text, so a part left readable on disk fails here.
 */
let userData = '';
jest.mock('electron', () => ({
  app: { getPath: () => userData },
  safeStorage: {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => 'dpapi',
    encryptString: (text: string) =>
      Buffer.from([...text].reverse().join(''), 'utf8'),
    decryptString: (bytes: Buffer) =>
      [...bytes.toString('utf8')].reverse().join(''),
  },
}));

const AUTHOR = '30000000-0000-4000-8000-000000000001';
const UPLOAD = '40000000-0000-4000-8000-000000000001';
const hash = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex');

/** A still WebP by its header, `bytes` long. */
const webp = (width: number, height: number, bytes: number): Buffer => {
  const file = Buffer.alloc(bytes);
  file.write('RIFF', 0, 'ascii');
  file.writeUInt32LE(bytes - 8, 4);
  file.write('WEBPVP8 ', 8, 'ascii');
  file.writeUInt32LE(bytes - 20, 16);
  file.set([0x10, 0, 0, 0x9d, 0x01, 0x2a], 20);
  file.writeUInt16LE(width, 26);
  file.writeUInt16LE(height, 28);
  return file;
};

const packOf = (picture: Buffer, version = 1) => ({
  schema: 2,
  id: 'lake',
  version,
  contract: 12,
  names: { en: 'Lake' },
  fallbackStyle: 'dots',
  swatch: ['#000000', '#ffffff'],
  params: [],
  source: 'vec4 sceneColour(vec2 uv) { return vec4(uv, 0.0, 1.0); }',
  artwork: {
    mime: 'image/webp',
    width: 3840,
    height: 2160,
    part: UPLOAD,
    bytes: picture.length,
    sha256: hash(picture),
  },
  // FluidWallpapers' alone: never drawn here, so its part is never asked for.
  overlays: [
    {
      id: 'card',
      kind: 'media',
      media: {
        kind: 'picture',
        mime: 'image/png',
        width: 1,
        height: 1,
        part: '40000000-0000-4000-8000-000000000002',
        bytes: 9,
        sha256: 'a'.repeat(64),
      },
    },
  ],
});
const memberPayload = (pack: unknown) =>
  JSON.stringify({
    schema: 1,
    kind: 'member-scene',
    author: { id: AUTHOR, name: 'A Maker' },
    exportedAt: '2026-12-20T00:00:00.000Z',
    pack,
  });

const keys = generateKeyPairSync('ed25519');
const envelopeOf = (payload: string) => ({
  schema: 1 as const,
  keyId: 'parts-test',
  algorithm: 'ed25519' as const,
  payload: Buffer.from(payload).toString('base64'),
  signature: sign(null, Buffer.from(payload), keys.privateKey).toString(
    'base64',
  ),
});

/** The server: what it was asked, and the picture behind one link. */
const serverWith = (picture: Buffer, given: Buffer = picture) => {
  const asked: unknown[] = [];
  const fetchImpl = jest.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/scene-media')) {
      asked.push(JSON.parse(String(init?.body)));
      return new Response(
        JSON.stringify({
          live: true,
          items: [
            {
              state: 'ready',
              url: 'https://r2.test/part',
              bytes: given.length,
              sha256: hash(given),
            },
          ],
        }),
      );
    }
    return new Response(new Uint8Array(given));
  });
  return {
    asked,
    auth: {
      config: {
        apiUrl: 'https://server.test/functions/v1',
        supabaseUrl: 'https://server.test',
        supabaseAnonKey: 'anon',
      } as never,
      accessToken: 'token',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    },
  };
};

const partFiles = () =>
  (fs.readdirSync(userData, { recursive: true }) as string[]).filter((name) =>
    name.endsWith('.part'),
  );

beforeAll(() => {
  trustMemberSceneKeyForTesting('parts-test', keys.publicKey);
  trustScenePackKeyForTesting('parts-test', keys.publicKey);
});
beforeEach(() => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-parts-'));
});
afterEach(() => {
  fs.rmSync(userData, { recursive: true, force: true });
});

describe('a scene whose heavy parts are in files of their own', () => {
  it('is brought, kept encrypted, and opened with its picture back inside', async () => {
    // Past the 6 MiB FluidEQ's own Studio writes: read whole all the same.
    const picture = webp(3840, 2160, 7 * 1024 * 1024);
    const payload = memberPayload(packOf(picture));
    expect(parseMemberScenePayload(payload, scenePartsOf)).toBeNull();

    const server = serverWith(picture);
    expect(await bringSceneParts(server.auth, payload)).toBe(true);
    expect(server.asked).toEqual([
      {
        items: [{ part: `${AUTHOR}/lake/${UPLOAD}` }],
        accepts: { parts: 1 },
      },
    ]);
    const [file] = partFiles();
    expect(partFiles()).toHaveLength(1);
    expect(
      fs
        .readFileSync(path.join(userData, file), 'utf8')
        .includes(picture.subarray(0, 30).toString('base64')),
    ).toBe(false);

    const opened = parseMemberScenePayload(payload, scenePartsOf);
    expect(opened?.inParts).toBe(true);
    expect(opened?.pack.schema).toBe(1);
    expect(opened?.pack.artwork?.data).toBe(picture.toString('base64'));

    // Here already: nothing is asked again.
    expect(await bringSceneParts(server.auth, payload)).toBe(true);
    expect(server.asked).toHaveLength(1);
  });

  it('refuses a picture that is not the one signed, from the server or on disk', async () => {
    const picture = webp(3840, 2160, 4096);
    const payload = memberPayload(packOf(picture));
    const other = Buffer.from(picture);
    other[2000] = 1;
    expect(
      await bringSceneParts(serverWith(picture, other).auth, payload),
    ).toBe(false);
    expect(partFiles()).toEqual([]);

    expect(await bringSceneParts(serverWith(picture).auth, payload)).toBe(true);
    const file = path.join(userData, partFiles()[0]);
    fs.writeFileSync(
      file,
      Buffer.from([...other.toString('base64')].reverse().join('')),
    );
    expect(parseMemberScenePayload(payload, scenePartsOf)).toBeNull();
  });

  it('never throws away one of FluidEQ’s own that only waits for its parts', async () => {
    const picture = webp(3840, 2160, 4096);
    const pack = JSON.stringify(packOf(picture));
    const listing = { id: 'lake', version: 1, envelope: envelopeOf(pack) };
    const store = createScenePackStore({ userDataDir: userData });
    store.adopt([listing], true);
    expect(store.list()).toEqual([]);

    // Its parts arrive: the very same file is taken, not remembered as bad.
    expect(await bringSceneParts(serverWith(picture).auth, pack)).toBe(true);
    expect(partFiles()[0]).toContain(FLUIDEQ_CREATOR_ID);
    store.adopt([listing], true);
    expect(store.list().map(({ id }) => id)).toEqual(['lake']);

    // Its part gone, the scene waits and its file stays.
    const files = () =>
      (fs.readdirSync(userData, { recursive: true }) as string[]).filter(
        (name) => name.endsWith('.pack.enc'),
      );
    fs.rmSync(path.join(userData, partFiles()[0]));
    const again = createScenePackStore({ userDataDir: userData });
    expect(again.load('lake')).toBeUndefined();
    expect(files()).toHaveLength(1);
  });

  it('keeps the maker’s own as signed, over an older copy, and leaves with it', async () => {
    const picture = webp(3840, 2160, 9 * 1024 * 1024);
    const store = createMemberSceneStore({ userDataDir: userData });
    const {
      artwork: _artwork,
      overlays: _overlays,
      ...plain
    } = packOf(picture);
    const older = parseScenePackPayload(
      JSON.stringify({ ...plain, schema: 1 }),
    );
    if (!older) {
      throw new Error('the control is not a scene');
    }
    store.save(AUTHOR, older);
    const payload = memberPayload(packOf(picture, 2));
    expect(await bringSceneParts(serverWith(picture).auth, payload)).toBe(true);
    store.saveImported(envelopeOf(payload));
    expect(store.load(AUTHOR, 'lake')?.version).toBe(2);
    expect(store.load(AUTHOR, 'lake')?.artwork?.width).toBe(3840);

    expect(store.remove(AUTHOR, 'lake')).toBe(true);
    expect(partFiles()).toEqual([]);
  });

  it('keeps the one in the looks whole while newer ones are only looked at', async () => {
    const picture = webp(3840, 2160, 4096);
    const payload = (version: number) =>
      memberPayload(packOf(picture, version));
    const bring = (version: number) =>
      bringSceneParts(serverWith(picture).auth, payload(version));
    const versions = () =>
      partFiles()
        .map((name) => path.basename(path.dirname(name)))
        .sort();
    const store = createMemberSceneStore({ userDataDir: userData });
    await bring(1);
    store.saveImported(envelopeOf(payload(1)));
    await bring(2);
    await bring(3);
    expect(versions()).toEqual(['1', '2', '3']);
    // As a new window finds it, from the disk alone.
    const again = createMemberSceneStore({ userDataDir: userData });
    expect(again.load(AUTHOR, 'lake')?.version).toBe(1);

    // The newest takes its place: only then do the older ones go.
    again.saveImported(envelopeOf(payload(3)));
    expect(versions()).toEqual(['3']);
    expect(again.load(AUTHOR, 'lake')?.version).toBe(3);
  });

  it('holds what was only looked at to a size, the oldest going first', async () => {
    const picture = webp(3840, 2160, 4096);
    const bring = async (id: string, secondsAgo: number) => {
      await bringSceneParts(
        serverWith(picture).auth,
        memberPayload({ ...packOf(picture), id }),
      );
      const file = partFiles().find((name) => name.includes(id)) ?? '';
      const at = Date.now() / 1000 - secondsAgo;
      fs.utimesSync(path.join(userData, file), at, at);
    };
    await bring('installed', 900);
    await bring('older', 600);
    await bring('newer', 60);
    const scenes = () => partFiles().map((name) => name.split(path.sep)[2]);
    const room = fs.statSync(path.join(userData, partFiles()[0])).size;
    const trim = (maxBytes: number, isOfficial = false) =>
      trimPreviewedParts(
        userData,
        isOfficial,
        (author, scene) => author === AUTHOR && scene === 'installed',
        maxBytes,
      );
    // Controls: they fit, or they are the other store's.
    trim(room * 2);
    trim(0, true);
    expect(scenes().sort()).toEqual(['installed', 'newer', 'older']);
    trim(room);
    expect(scenes().sort()).toEqual(['installed', 'newer']);
  });
});
