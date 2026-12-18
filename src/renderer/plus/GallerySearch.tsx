/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { MAX_GALLERY_QUERY } from 'common/plusGallery';

interface IGallerySearchProps {
  value: string;
  onChange: (text: string) => void;
  /** Its placeholder and its accessible name: what it searches. */
  label: string;
}

/**
 * Plus's search field: the Scenes gallery's (`GalleryToolbar`) and every
 * looks page's (`StoreLooks`, Ivan, 2026-12-17: "We have search on the
 * scene. We need search on the graph style, knobs, sliders..."), one field
 * so both read and behave alike.
 */
export default function GallerySearch({
  value,
  onChange,
  label,
}: IGallerySearchProps) {
  return (
    <div className="gallery-search">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="7" cy="7" r="4.5" />
        <path d="M10.5 10.5L14 14" />
      </svg>
      <input
        type="search"
        value={value}
        maxLength={MAX_GALLERY_QUERY}
        placeholder={label}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
