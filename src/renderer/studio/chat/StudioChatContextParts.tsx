/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import type { TranslationKey } from '../../../common/i18n/en';
import type {
  IStudioChatContext,
  TStudioChatContextPiece,
} from '../../../common/studioChatContext';
import { useTranslation } from '../../utils/I18nContext';
import { readStudioChatContext } from './studioChatStore';

/** Claude Code's parts of the window, by its ids for them, as a member reads them. */
const PART_WORDS: Partial<Record<string, TranslationKey>> = {
  messages: 'studioChat.context.part.messages',
  system_prompt: 'studioChat.context.part.instructions',
  system_tools: 'studioChat.context.part.tools',
  mcp_tools: 'studioChat.context.part.connected',
  mcp_instructions: 'studioChat.context.part.connectedNotes',
  custom_agents: 'studioChat.context.part.agents',
  memory_files: 'studioChat.context.part.memory',
  skills: 'studioChat.context.part.skills',
};

const PIECE_WORDS: Record<TStudioChatContextPiece, TranslationKey> = {
  mine: 'studioChat.context.piece.mine',
  answers: 'studioChat.context.piece.answers',
  calls: 'studioChat.context.piece.calls',
  results: 'studioChat.context.piece.results',
  added: 'studioChat.context.piece.added',
  rest: 'studioChat.context.piece.rest',
};

/** FluidEQ's own tools reach Claude as a server of this name. */
const OWN_SERVER = 'fluideq';

/** The rows drawn while Claude Code is asked, about as many as it answers. */
const SHAPES = [0, 1, 2, 3, 4];

interface IStudioChatContextPartsProps {
  projectId: string;
  context: IStudioChatContext;
  tokens: Intl.NumberFormat;
}

/**
 * What fills the context window (Ivan, 2026-12-11: "all chats needs to show
 * what is filling the context from official claude sdk"): Claude Code's own
 * figures, as its /context shows them, largest first, each with a bar for
 * its share of what is used; the conversation by who put what in it.
 *
 * Asked as the panel opens, and again when the conversation has grown since:
 * what was last read stands meanwhile. Nothing of it is FluidEQ's to count.
 */
export default function StudioChatContextParts({
  projectId,
  context,
  tokens,
}: IStudioChatContextPartsProps) {
  const { t } = useTranslation();
  const { parts, window: size, used } = context;
  const isOwed = parts === undefined || context.behind === true;
  const [asking, setAsking] = useState(isOwed);

  useEffect(() => {
    if (!isOwed) {
      return undefined;
    }
    let isCurrent = true;
    setAsking(true);
    readStudioChatContext()
      .catch(() => undefined)
      .finally(() => {
        if (isCurrent) {
          setAsking(false);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [isOwed, projectId]);

  if (parts === undefined && asking) {
    return (
      <ul className="studio-chat-fill is-shaped" aria-hidden="true">
        {SHAPES.map((row) => (
          <li key={row} className="studio-chat-fill__part" />
        ))}
      </ul>
    );
  }
  if (!parts || parts.length === 0) {
    return (
      <p className="studio-chat-pop__text">{t('studioChat.context.unsaid')}</p>
    );
  }
  const whole = parts.reduce((sum, part) => sum + part.tokens, 0);
  return (
    <ul
      className="studio-chat-fill"
      aria-label={t('studioChat.context.filledBy')}
    >
      {parts.map((part) => {
        const word = PART_WORDS[part.id];
        return (
          <li key={part.id} className="studio-chat-fill__part">
            <p className="studio-chat-fill__row">
              <span>{word ? t(word) : part.name}</span>
              <span className="studio-chat-fill__count">
                {tokens.format(part.tokens)}
              </span>
            </p>
            <span className="studio-chat-fill__bar" aria-hidden="true">
              <i style={{ width: `${(part.tokens / whole) * 100}%` }} />
            </span>
            {part.inside && (
              <ul className="studio-chat-fill__inside">
                {part.inside.map((piece) => (
                  <li
                    key={piece.id ?? piece.name}
                    className="studio-chat-fill__row"
                  >
                    <span>
                      {piece.id
                        ? t(PIECE_WORDS[piece.id])
                        : (piece.name === OWN_SERVER && 'FluidEQ') ||
                          piece.name}
                    </span>
                    <span className="studio-chat-fill__count">
                      {tokens.format(piece.tokens)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
      {size !== undefined && size > used && (
        <li className="studio-chat-fill__row is-free">
          <span>{t('studioChat.context.free')}</span>
          <span className="studio-chat-fill__count">
            {tokens.format(size - used)}
          </span>
        </li>
      )}
    </ul>
  );
}
