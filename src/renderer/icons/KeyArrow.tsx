/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The small arrow of a title bar's key that opens something: the theme show's,
 * the main menu's and Help's (Ivan, 2026-12-25: "add dropdown arrows to those
 * other 2 also since they are menus"). The camera beside them has none: it
 * takes a picture.
 */
export default function KeyArrow() {
  return (
    <svg className="key-arrow" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2.5 4l2.5 2.5L7.5 4" />
    </svg>
  );
}
