/**
 * @jest-environment node
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  File,
  Id3v2FrameIdentifiers,
  Id3v2Tag,
  TagTypes,
} from 'node-taglib-sharp';
import type { TTagFormat } from '../../../common/library/tagFields';
import { applyTagEdit } from '../../../main/library/tagApply';
import { openTagFile } from '../../../main/library/tagFormats';

/** A new title changes the title: the rest of the song's tag is as it was. */

/** One second of silence: 16 bit, 44.1 kHz, stereo. */
const wav = () => {
  const sound = Buffer.alloc(44_100 * 4);
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + sound.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(44_100, 24);
  head.writeUInt32LE(176_400, 28);
  head.writeUInt16LE(4, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(sound.length, 40);
  return Buffer.concat([head, sound]);
};
/** MPEG-1 Layer III, 128 kbps, 44.1 kHz. */
const mp3 = () =>
  Buffer.concat(
    Array.from({ length: 60 }, () => {
      const frame = Buffer.alloc(417);
      frame.set([0xff, 0xfb, 0x90, 0]);
      return frame;
    }),
  );

let folder = '';
beforeEach(() => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-tags-'));
});
afterEach(() => fs.rmSync(folder, { recursive: true, force: true }));

const withFile = <T>(
  name: string,
  format: TTagFormat,
  act: (file: File) => T,
) => {
  const file = openTagFile(path.join(folder, name), format);
  try {
    return act(file);
  } finally {
    file.dispose();
  }
};
const id3Of = (file: File): Id3v2Tag => {
  const tag = file.getTag(TagTypes.Id3v2, true);
  if (!(tag instanceof Id3v2Tag)) {
    throw new Error('no ID3v2 tag');
  }
  return tag;
};
/** A song with its ID3v2 tag and nothing else: two artists, a whole date. */
const song = (name: string, format: TTagFormat, sound: Buffer) => {
  fs.writeFileSync(path.join(folder, name), sound);
  withFile(name, format, (file) => {
    const tag = id3Of(file);
    tag.version = 4;
    tag.title = 'Old';
    tag.performers = ['One', 'Two'];
    tag.setTextFrame(Id3v2FrameIdentifiers.TDRC, '2004-05-12');
    file.save();
  });
  withFile(name, format, (file) => {
    // eslint-disable-next-line no-bitwise -- tag types are a flag set
    file.removeTags(TagTypes.RiffInfo | TagTypes.MovieId | TagTypes.DivX);
    // eslint-disable-next-line no-bitwise -- tag types are a flag set
    file.removeTags(TagTypes.Id3v1 | TagTypes.Ape);
    file.save();
  });
};
const read = (name: string, format: TTagFormat) =>
  withFile(name, format, (file) => {
    const tag = id3Of(file);
    return {
      title: tag.title,
      artists: tag.performers,
      date: tag.getTextAsString(Id3v2FrameIdentifiers.TDRC),
    };
  });

it.each([
  ['a WAV that gains its RIFF INFO', 'song.wav', 'wav' as const, wav, {}],
  [
    'an MP3 that is given an ID3v1',
    'song.mp3',
    'mp3' as const,
    mp3,
    { keepId3v1: true },
  ],
])('%s', (_name, name, format, sound, more) => {
  song(name, format, sound());
  const before = read(name, format);
  expect(before).toEqual({
    title: 'Old',
    artists: ['One', 'Two'],
    date: '2004-05-12',
  });
  withFile(name, format, (file) => {
    applyTagEdit(file, format, {
      fields: { title: 'New' },
      extras: [],
      ...more,
    });
    file.save();
  });
  expect(read(name, format)).toEqual({ ...before, title: 'New' });
  // Control: the tag it gained says what the song says.
  const gained = withFile(name, format, (file) => {
    const tag = file.getTag(
      format === 'wav' ? TagTypes.RiffInfo : TagTypes.Id3v1,
      false,
    );
    return [tag?.title, tag?.year];
  });
  expect(gained).toEqual(['New', 2004]);
});
