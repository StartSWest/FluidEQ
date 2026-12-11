/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import { PREVIEW_FILE } from '../../common/memberScenes';
import { SEE_SCENES } from '../../common/studioIdeas';
import { MAX_PREVIEW_BYTES } from '../ipc/studioPreview';
import { readProjectGlance } from '../memberScenes/projectGlance';
import type { IMcpTool, IMcpToolResult } from '../studioAgent/mcpProtocol';
import { sameFolder } from '../studioAgent/agentProject';
import { failure, text } from './artFolder';
import { shownLines, type IIdeasShown } from './ideasShown';
import { drawSparks, sparksLine } from './sceneSparks';
import type { ISheetCodec } from './sheetFiles';
import type { IPixels } from './sheetRig';

/**
 * The member's other scenes in one picture, so the chat can make one that
 * looks like none of them. It never saw them, and so it made the same wave
 * in the same colours for every project (Ivan, 2026-12-10, of two of them).
 * And every idea the chat has shown them, in this chat or any other
 * (`ideasShown.ts`): four more ideas were the four before in other words
 * (2026-12-11: "don't show same ideas").
 *
 * The pictures are the ones FluidEQ draws into each project's folder for the
 * project list (`studioPreview.ts`); only the member's own projects, never a
 * scene opened to look inside. Nothing is drawn for this.
 */

const COLUMNS = 3;
const MOST = 9;
const CELL = { width: 320, height: 180 };
const GAP = 4;

interface IScenesToolDeps {
  /** The chat's own project, left out of the sheet. */
  folder: string;
  /** The member's own projects' folders. */
  folders: () => readonly string[];
  codec: ISheetCodec;
  /** The ideas already shown to this member. */
  shown: IIdeasShown;
  /** Three starting points, drawn anew for each call (`sceneSparks.ts`). */
  sparks?: () => readonly string[];
}

const readPicture = async (folder: string): Promise<Buffer | undefined> => {
  const file = path.join(folder, PREVIEW_FILE);
  try {
    const stats = await fs.promises.lstat(file);
    return stats.isFile() && stats.size <= MAX_PREVIEW_BYTES
      ? await fs.promises.readFile(file)
      : undefined;
  } catch {
    // No picture yet, or a folder that is gone.
    return undefined;
  }
};

/** The pictures side by side in rows, on black, as one opaque picture. */
export const sheetOf = (
  pictures: readonly IPixels[],
  codec: Pick<ISheetCodec, 'resize'>,
  most = COLUMNS,
): IPixels => {
  const columns = Math.min(most, pictures.length);
  const rows = Math.ceil(pictures.length / columns);
  const width = columns * CELL.width + (columns - 1) * GAP;
  const height = rows * CELL.height + (rows - 1) * GAP;
  const data = new Uint8Array(width * height * 4);
  for (let at = 3; at < data.length; at += 4) {
    data[at] = 255;
  }
  pictures.forEach((picture, index) => {
    const scale = Math.min(
      CELL.width / picture.width,
      CELL.height / picture.height,
    );
    const w = Math.max(1, Math.round(picture.width * scale));
    const h = Math.max(1, Math.round(picture.height * scale));
    const small = codec.resize(picture, w, h);
    const left =
      (index % columns) * (CELL.width + GAP) + Math.floor((CELL.width - w) / 2);
    const top =
      Math.floor(index / columns) * (CELL.height + GAP) +
      Math.floor((CELL.height - h) / 2);
    for (let y = 0; y < h; y += 1) {
      data.set(
        small.data.subarray(y * w * 4, (y + 1) * w * 4),
        ((top + y) * width + left) * 4,
      );
    }
  });
  for (let at = 3; at < data.length; at += 4) {
    data[at] = 255;
  }
  return { data, width, height };
};

const createScenesTool = ({
  folder,
  folders,
  codec,
  shown,
  sparks = () => drawSparks(3),
}: IScenesToolDeps): IMcpTool => {
  /** The ideas already shown, as a line to answer with; none, nothing. */
  const ideasSaid = () => {
    const lines = shownLines(shown);
    return lines
      ? [
          text(
            `Ideas already shown to this member, oldest first. None of them comes back, nor anything that is the same idea in other words or colours:\n${lines}`,
          ),
        ]
      : [];
  };
  const call = async (): Promise<IMcpToolResult> => {
    const others = folders().filter((each) => !sameFolder(each, folder));
    const glances = await Promise.all(
      others.map(async (each) => ({
        folder: each,
        workedAt: (await readProjectGlance(each)).workedAt ?? 0,
      })),
    );
    glances.sort((a, b) => b.workedAt - a.workedAt);
    const pictures: IPixels[] = [];
    // One at a time and only until there are enough: a member may keep
    // fifty projects, and each picture is a whole screen decoded.
    for (let at = 0; at < glances.length && pictures.length < MOST; at += 1) {
      // eslint-disable-next-line no-await-in-loop -- stops at enough
      const bytes = await readPicture(glances[at].folder);
      const picture = bytes && codec.decode(bytes);
      if (picture) {
        pictures.push(picture);
      }
    }
    if (pictures.length === 0) {
      return {
        content: [
          text('The member has no other scene with a picture yet.'),
          ...ideasSaid(),
          text(sparksLine(sparks())),
        ],
      };
    }
    try {
      const sheet = sheetOf(pictures, codec);
      return {
        content: [
          {
            type: 'image',
            data: codec
              .shown(sheet, Math.max(sheet.width, sheet.height))
              .toString('base64'),
            mimeType: 'image/jpeg',
          },
          text(
            `The member's ${pictures.length === 1 ? 'one other scene' : `${pictures.length} latest scenes`}, newest first. What you propose or make next is none of these: a spectrum or wave made of something else, another structure and motion, other materials, other colours.`,
          ),
          ...ideasSaid(),
          text(sparksLine(sparks())),
        ],
      };
    } catch {
      return failure(
        'The pictures could not be put together. Go on without them.',
      );
    }
  };

  return {
    name: SEE_SCENES,
    title: "See the member's other scenes",
    description:
      "One picture holding the member's latest scenes, every idea already shown to them in any chat, and three real things that make sound visible drawn at random to start from, so that what you propose or make is none of the first and is not the scene a model always makes. Call it once before a new scene and before every show_ideas.",
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false },
    call,
  };
};

export default createScenesTool;
