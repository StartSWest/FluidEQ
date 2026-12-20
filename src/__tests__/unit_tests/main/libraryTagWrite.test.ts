/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.

Jest reads pragmas only from the file's first block comment, so it lives here
rather than in a comment of its own further down.

@jest-environment node

A tag write's check against the real reader and the real tagger, on an MP3
built here: constant bitrate, no Xing header, and an APEv2 tag beside the
ID3v2 one, which is how MP3Gain leaves a file.
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { File, TagTypes } from 'node-taglib-sharp';
import { readLibraryTags } from '../../../main/library/libraryMetadata';
import * as tagApply from '../../../main/library/tagApply';
import * as tagFormats from '../../../main/library/tagFormats';
import { writeTagsToFile } from '../../../main/library/tagWrite';

/** MPEG-1 Layer III, 192 kbps, 48 kHz, stereo: 576 bytes, 24 ms a frame. */
const FRAME = (() => {
  const frame = Buffer.alloc(576);
  frame.set([0xff, 0xfb, 0xb4, 0x00]);
  return frame;
})();

const framesOf = (count: number): Buffer =>
  Buffer.concat(Array.from({ length: count }, () => FRAME));

/** 2000 frames: 48 s of a song with ID3v2, APEv2 and ID3v1 tags. */
const makeSong = (dir: string): string => {
  const file = path.join(dir, 'Sweet Sacrifice.mp3');
  fs.writeFileSync(file, framesOf(2000));
  const tagged = File.createFromPath(file, 'taglib/mp3');
  tagged.getTag(TagTypes.Id3v2, true);
  tagged.getTag(TagTypes.Ape, true);
  tagged.getTag(TagTypes.Id3v1, true);
  tagged.tag.title = 'Sweet Sacrifice';
  tagged.save();
  tagged.dispose();
  return file;
};

/** A JPEG's first bytes, then enough of it to be a real cover's size. */
const cover = (): Uint8Array => {
  const bytes = Buffer.alloc(300_000, 7);
  bytes.set([0xff, 0xd8, 0xff, 0xe0]);
  return new Uint8Array(bytes);
};

let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-tag-write-'));
});

afterEach(() => {
  jest.restoreAllMocks();
  fs.rmSync(dir, { recursive: true, force: true });
});

const request = (filePath: string, edit: tagApply.IValidatedEdit) => ({
  filePath,
  format: 'mp3' as const,
  edit,
  undoFolder: path.join(dir, 'undo'),
  undoName: '0',
  makeWritable: false,
});

describe('a tag write on an MP3 that carries an APEv2 tag', () => {
  it('writes a new cover, and the song keeps its length', async () => {
    // 2026-12-05, Evanescence's The Open Door: every song refused as "did
    // not read back as the same song". The cover goes into the APE tag too,
    // and the reader counted the APE tag as audio: 300KB at 192 kbps read
    // as 12.5 s more music.
    const file = makeSong(dir);
    const before = await readLibraryTags(file);
    expect(before.durationMs).toBe(48_000);

    const outcome = await writeTagsToFile(
      request(file, {
        fields: { album: 'The Open Door' },
        extras: [],
        cover: { bytes: cover(), mime: 'image/jpeg' },
      }),
    );

    expect(outcome.state).toBe('written');
    const after = await readLibraryTags(file);
    expect(after.album).toBe('The Open Door');
    expect(after.picture).toBeDefined();
    expect(after.durationMs).toBe(48_000);
    // The case itself: the cover did land in the APE tag, after the frames.
    expect(fs.readFileSync(file).includes('Cover Art (front)')).toBe(true);
  });

  it('still refuses a write that changed how long the song is', async () => {
    const file = makeSong(dir);
    const original = fs.readFileSync(file);
    // A tagger that leaves the tags alone and adds 10 s of frames.
    jest.spyOn(tagApply, 'applyTagEdit').mockImplementation(() => undefined);
    jest.spyOn(tagFormats, 'openTagFile').mockImplementation(
      (temporary) =>
        ({
          save: () => {
            const bytes = fs.readFileSync(temporary);
            const firstFrame = bytes.indexOf(FRAME);
            fs.writeFileSync(
              temporary,
              Buffer.concat([
                bytes.subarray(0, firstFrame),
                framesOf(417),
                bytes.subarray(firstFrame),
              ]),
            );
          },
          dispose: () => undefined,
        }) as unknown as File,
    );
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    const outcome = await writeTagsToFile(
      request(file, { fields: { album: 'The Open Door' }, extras: [] }),
    );

    expect(outcome).toEqual({ state: 'failed', reason: 'check' });
    expect(fs.readFileSync(file).equals(original)).toBe(true);
    expect(fs.readdirSync(dir).filter((name) => name.startsWith('.'))).toEqual(
      [],
    );
  });

  it('lets the same fake tagger through when it adds no audio', async () => {
    // The control for the refusal above: the fake itself is not what fails.
    const file = makeSong(dir);
    jest.spyOn(tagApply, 'applyTagEdit').mockImplementation(() => undefined);
    jest.spyOn(tagFormats, 'openTagFile').mockImplementation(
      () =>
        ({
          save: () => undefined,
          dispose: () => undefined,
        }) as unknown as File,
    );

    const outcome = await writeTagsToFile(
      request(file, { fields: { album: 'The Open Door' }, extras: [] }),
    );

    expect(outcome.state).toBe('written');
  });
});
