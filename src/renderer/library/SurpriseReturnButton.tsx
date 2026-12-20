/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';

/** An arrow turning back, stroked as Surprise me's glyph is. */
export const ReturnIcon = () => (
  <svg
    className="library-surprise__icon library-return__icon"
    viewBox="0 0 24 24"
    aria-hidden
  >
    <path fill="none" d="M9 5.5 4.5 10 9 14.5M5 10h9.5a5 5 0 0 1 0 10H11" />
  </svg>
);

/**
 * Back to what was playing, beside every Surprise me (`useSurpriseReturn`).
 * Always in its place and asleep until a surprise has replaced a list, so
 * nothing beside it moves when it wakes. The glyph alone, its name in the
 * tooltip; `className` is the surface's, and `labelClassName` gives the words
 * to the one surface that shows them (the bar's options menu).
 */
const SurpriseReturnButton = ({
  className,
  labelClassName,
  canReturn,
  onReturn,
}: {
  className: string;
  labelClassName?: string;
  canReturn: boolean;
  onReturn: () => void;
}) => {
  const { t } = useTranslation();
  const label = t('library.upNext.surpriseBack');
  return (
    <button
      type="button"
      className={`library-return ${className}`}
      aria-label={label}
      title={label}
      disabled={!canReturn}
      onClick={onReturn}
    >
      <ReturnIcon />
      {labelClassName !== undefined && (
        <span className={labelClassName}>{label}</span>
      )}
    </button>
  );
};

export default SurpriseReturnButton;
