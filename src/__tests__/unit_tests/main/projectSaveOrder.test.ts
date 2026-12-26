/** @jest-environment node */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { writeStarterProject } from '../../../main/memberScenes/project';
import { writeCodeFile } from '../../../main/memberScenes/projectCodeDraft';
import { writePictureImage } from '../../../main/memberScenes/projectPictures';
import { queueSettingsWrite } from '../../../main/memberScenes/settingsWrites';

/**
 * Two saves of one file, the older one held up on its way: the last asked is
 * the last written, whichever is ready first. The rule and the cases are
 * FluidWallpapers' (its `projectSaveOrder.test.ts`), whose Studio saves the
 * same files.
 */

let folder: string;
const file = (name: string) => path.join(folder, name);
const read = (name: string) => fs.readFileSync(file(name), 'utf8');

/** A still WebP of `width` by `height` by its header, told apart by `mark`. */
const webp = (width: number, height: number, mark: number) => {
  const image = Buffer.alloc(64);
  image.write('RIFF', 0, 'ascii');
  image.writeUInt32LE(56, 4);
  image.write('WEBPVP8 ', 8, 'ascii');
  image.writeUInt32LE(44, 16);
  image.set([0x10, 0, 0, 0x9d, 0x01, 0x2a], 20);
  image.writeUInt16LE(width, 26);
  image.writeUInt16LE(height, 28);
  image[63] = mark;
  return image;
};

const gate = () => {
  let open: () => void = () => undefined;
  const opened = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { opened, open };
};

/** Holds the first call of `fs.promises[step]` until let go. */
const holdFirst = (step: 'realpath' | 'rename') => {
  const reached = gate();
  const held = gate();
  const real = fs.promises[step] as (...args: unknown[]) => Promise<unknown>;
  jest.spyOn(fs.promises, step).mockImplementationOnce((async (
    ...args: unknown[]
  ) => {
    reached.open();
    await held.opened;
    return real.apply(fs.promises, args);
  }) as never);
  return { reached: reached.opened, letGo: held.open };
};

/** The disk given turns until `work` is done, or it plainly waits. */
const untilDoneOrWaiting = async (work: Promise<unknown>) => {
  let isDone = false;
  work.finally(() => {
    isDone = true;
  });
  for (let turn = 0; turn < 20_000 && !isDone; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- one turn of the loop at a time is the wait
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
  }
};

/** The older save held at `step` while the newer one has all it needs. */
const olderHeldUp = async (
  step: 'realpath' | 'rename',
  older: () => Promise<unknown>,
  newer: () => Promise<unknown>,
) => {
  const { reached, letGo } = holdFirst(step);
  const first = older();
  await reached;
  const second = newer();
  await untilDoneOrWaiting(second);
  letGo();
  await Promise.all([first, second]);
};

beforeEach(async () => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-order-'));
  await writeStarterProject(folder, { name: 'Lake', id: 'lake' });
});
afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(folder, { recursive: true, force: true });
});

it.each(['realpath', 'rename'] as const)(
  'the code ends with the last save asked, the older held at its %s',
  async (step) => {
    const saved = read('scene.frag');
    await olderHeldUp(
      step,
      () => writeCodeFile(folder, 'scene.frag', `${saved}// older\n`),
      () => writeCodeFile(folder, 'scene.frag', `${saved}// newer\n`),
    );
    expect(read('scene.frag')).toBe(`${saved}// newer\n`);
  },
);

it('the picture ends with the last save asked', async () => {
  const picture = { artworkFile: 'art.webp', artworkWidth: 128 };
  fs.writeFileSync(
    file('pack.json'),
    JSON.stringify({ ...picture, artworkHeight: 64 }),
  );
  fs.writeFileSync(file('art.webp'), webp(128, 64, 0));
  const answers: unknown[] = [];
  const save = async (mark: number) => {
    answers.push(await writePictureImage(folder, webp(128, 64, mark)));
  };
  await olderHeldUp(
    'rename',
    () => save(1),
    () => save(2),
  );
  expect(answers).toEqual(['written', 'written']);
  expect(fs.readFileSync(file('art.webp'))[63]).toBe(2);
});

it('a change asked after a save of the code reads what it saved', async () => {
  const saved = read('scene.frag');
  await olderHeldUp(
    'rename',
    () => writeCodeFile(folder, 'scene.frag', `${saved}// code\n`),
    () =>
      queueSettingsWrite(folder, async () => {
        fs.writeFileSync(
          file('scene.frag'),
          `${read('scene.frag')}// change\n`,
        );
      }),
  );
  expect(read('scene.frag')).toBe(`${saved}// code\n// change\n`);
});
