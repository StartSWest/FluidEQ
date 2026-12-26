/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import writeFileAtomically from '../atomicWrite';

/**
 * What one tuning's conversation has measured and heard, which a draft's
 * basis is held to (`makeSoundDraft`: "measured" needs a measurement of this
 * conversation, "heard" a listen).
 *
 * Kept in a file, not in memory alone: the conversation outlives main. In
 * development a change to FluidEQ's own code restarts main while the chat's
 * Claude Code answers on (`docs/rules/dev-runtime.md`), and a later start
 * goes on with the same conversation too. Held in memory, a reply that had
 * measured before a restart was refused its measured draft after it. Kept
 * apart from the tuning's folder, whose every file is a version of the chat.
 */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const createSoundFacts = (
  file: string,
  logger?: { warn(message: string): void },
) => {
  const facts = (() => {
    try {
      const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
      return {
        measured: isRecord(raw) && raw.measured === true,
        heard: isRecord(raw) && raw.heard === true,
      };
    } catch {
      // Nothing measured or heard in this conversation yet.
      return { measured: false, heard: false };
    }
  })();
  const keep = () => {
    try {
      if (facts.measured || facts.heard) {
        writeFileAtomically(file, JSON.stringify(facts));
      } else {
        fs.rmSync(file, { force: true });
      }
    } catch (error) {
      logger?.warn(
        `The sound chat could not keep what it measured: ${String(error)}`,
      );
    }
  };
  return {
    measured: () => facts.measured,
    heard: () => facts.heard,
    noteMeasured: () => {
      if (!facts.measured) {
        facts.measured = true;
        keep();
      }
    },
    noteHeard: () => {
      if (!facts.heard) {
        facts.heard = true;
        keep();
      }
    },
    /** The conversation was let go: the next one has measured nothing. */
    forget: () => {
      facts.measured = false;
      facts.heard = false;
      keep();
    },
  };
};

export default createSoundFacts;
