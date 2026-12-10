/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  categoryGuideLines,
  MAX_SCENE_CATEGORIES,
  readSceneCategories,
} from '../../common/sceneCategoryGuide';
import { PLUS_CATEGORIES } from '../../common/plusGallery';
import { STUDIO_NOTES_FILE } from '../../common/studioNotes';
import type { TAgentProject } from '../studioAgent/agentProject';
import type { IMcpTool, IMcpToolResult } from '../studioAgent/mcpProtocol';
import { writeNoteCategories } from '../ipc/studioNotes';
import { failure, text } from './artFolder';

/**
 * The gallery categories a scene fits, chosen by the chat that made it and
 * kept in the project's notes, so the Publish dialog opens with them chosen
 * (Ivan, 2026-12-10: "make the agent preselect the best categories too, 2 of
 * them"). The member's own pick in the dialog always wins, and a scene
 * already in the gallery keeps the ones it has.
 */

interface ICategoriesToolDeps {
  /** The chat's project, confirmed again on every call. */
  project: () => TAgentProject;
}

const SCHEMA = {
  type: 'object',
  properties: {
    categories: {
      description: `The two that fit the scene best, the better first - what a listener would look for it under:\n${categoryGuideLines()}`,
      type: 'array',
      items: { type: 'string', enum: [...PLUS_CATEGORIES] },
      minItems: 1,
      maxItems: MAX_SCENE_CATEGORIES,
    },
  },
  required: ['categories'],
  additionalProperties: false,
};

const createCategoriesTool = ({ project }: ICategoriesToolDeps): IMcpTool => {
  const call = async (
    args: Record<string, unknown>,
  ): Promise<IMcpToolResult> => {
    const open = project();
    if (!open.ok) {
      return failure("The chat's project is not open in the Studio now.");
    }
    const categories = readSceneCategories(args.categories);
    if (categories.length === 0) {
      return failure(
        `None of those is a category. Choose two of: ${PLUS_CATEGORIES.join(', ')}.`,
      );
    }
    const written = writeNoteCategories(open.folder, categories);
    if (!written.ok) {
      return failure(
        `They could not be written in the project folder (${written.reason}): another program may be holding ${STUDIO_NOTES_FILE}. Call choose_categories once more; if it fails again, leave it - the member picks them in the Publish dialog.`,
      );
    }
    return {
      content: [
        text(
          `Saved. The Publish dialog opens with ${categories.join(' and ')} chosen, and the member may change them. Nothing else is needed, and the member need not be told.`,
        ),
      ],
    };
  };

  return {
    name: 'choose_categories',
    title: 'Choose the scene’s categories',
    description:
      "Sets the two Gallery categories FluidEQ's Publish dialog opens with, and keeps everything else in the project's notes as it is. For a scene not in the Gallery yet: call it once the scene is what it will be, and again if what it shows changes.",
    inputSchema: SCHEMA,
    annotations: { readOnlyHint: false, destructiveHint: false },
    call,
  };
};

export default createCategoriesTool;
