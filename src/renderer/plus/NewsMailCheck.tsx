/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, useState, type ReactNode } from 'react';
import type { TNewsMailPlace } from 'common/plusNews';
import { useTranslation } from '../utils/I18nContext';
import { setPlusNewsMail, usePlusTrial } from './plusTrialStore';
import '../styles/NewsMailCheck.scss';

/**
 * The box itself. NEVER TICKED FOR ANYBODY: an account agreed that its
 * address is for codes, and only a tick of its own changes that.
 */
export function NewsMailBox({
  checked,
  disabled = false,
  onChange,
  children,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <label className="news-mail" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

/**
 * "Email me what is new", kept by the server the moment it is pressed, and
 * nothing at all where the server offers no such emails. The box shows what
 * was pressed while the answer comes; an answer that was not kept puts it
 * back and says so in the words' own place, so nothing moves.
 */
export default function NewsMailCheck({
  place,
  label,
}: {
  place: TNewsMailPlace;
  label: string;
}) {
  const { t, locale } = useTranslation();
  const mail = usePlusTrial()?.mail;
  const [pressed, setPressed] = useState<boolean>();
  const [hasFailed, setHasFailed] = useState(false);
  if (!mail) {
    return null;
  }
  const change = (on: boolean) => {
    setPressed(on);
    setHasFailed(false);
    setPlusNewsMail(on, locale, place)
      .catch(() => false)
      .then((isKept) => {
        setPressed(undefined);
        setHasFailed(!isKept);
        return undefined;
      })
      .catch(() => undefined);
  };
  return (
    <NewsMailBox
      checked={pressed ?? mail.on}
      disabled={pressed !== undefined}
      onChange={change}
    >
      {hasFailed ? <span role="alert">{t('plusNews.mailFailed')}</span> : label}
    </NewsMailBox>
  );
}
