/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import '../../styles/StudioChatAccounts.scss';

/** One account: which service, whose it is, and what can be done about it. */
export default function StudioChatAccountCard({
  service,
  lamp,
  checking,
  email,
  detail,
  note,
  below,
  children,
}: {
  service: string;
  lamp: 'ready' | 'off';
  /**
   * Said at the service's end while what the card shows is being checked
   * again: the lamp breathes, and nothing else on the card moves.
   */
  checking?: string | undefined;
  email?: string | undefined;
  detail?: string | undefined;
  note?: string | undefined;
  /** Under the account's words: the plan's usage, or the shape of words to come. */
  below?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      className="studio-chat-accounts__card"
      aria-label={service}
      aria-busy={checking ? true : undefined}
    >
      <p className="studio-chat-accounts__service">
        <span
          className={`studio-chat__lamp is-${lamp}${checking ? ' is-checking' : ''}`}
          aria-hidden="true"
        />
        {service}
        {checking && (
          <span className="studio-chat-accounts__checking" role="status">
            {checking}
          </span>
        )}
      </p>
      {email && <p className="studio-chat-accounts__email">{email}</p>}
      {detail && <p className="studio-chat-accounts__detail">{detail}</p>}
      {note && <p className="studio-chat-accounts__note">{note}</p>}
      {below}
      {children && (
        <div className="studio-chat-accounts__actions">{children}</div>
      )}
    </section>
  );
}
