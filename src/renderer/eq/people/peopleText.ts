/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The day a preset was posted or a comment written, the year only when it
 * is not this one: "28 Nov", "3 Mar 2025".
 */
const shareDay = (at: string, locale: string): string => {
  const day = new Date(at);
  const sameYear = day.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(day);
};

export default shareDay;
