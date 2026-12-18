/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { CSSProperties, ReactNode } from 'react';
import { useSlidingIndicator } from '../utils/useSlidingIndicator';
import '../styles/ShapingLamp.scss';

/** A tab, and the glyph before its word, which says what the page is for
 * before the word is read. */
export type TSectionTab = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** Its page's layer shapes what is heard now: a lamp after its word. */
  isShaping?: boolean;
  /** What the lamp says under the pointer. */
  shapingLabel?: string;
};

/**
 * The sections inside a page — today, the equaliser's five.
 *
 * Deliberately not the same instrument as the row in the titlebar. That one
 * is the app's four places and lights the chosen one with a filled pill; five
 * smaller pills under it would read as nine tabs of the same kind in two
 * rows, which is the arrangement the split exists to undo.
 *
 * These are set as a rail instead: small letters spaced out, and one lit bar
 * that travels along the rule under them. Same accent, different instrument —
 * so the two rows read as two levels rather than as one row repeated.
 */
const WorkspaceSectionTabs = ({
  label,
  tabs,
  activeId,
  onSelect,
  children,
}: {
  label: string;
  tabs: readonly TSectionTab[];
  activeId: string;
  onSelect: (id: string) => void;
  children?: ReactNode;
}) => {
  const { ref, box } = useSlidingIndicator<HTMLDivElement>();

  return (
    <div className="workspace-section-header">
      <div
        ref={ref}
        className="workspace-tab-group"
        role="tablist"
        aria-label={label}
        style={
          box
            ? ({
                '--section-bar-x': `${box.x}px`,
                '--section-bar-width': `${box.width}px`,
              } as CSSProperties)
            : undefined
        }
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeId === tab.id}
            className={`workspace-pill${activeId === tab.id ? ' is-active' : ''}`}
            onClick={() => onSelect(tab.id)}
          >
            {tab.icon && (
              <span className="workspace-pill__icon" aria-hidden="true">
                {tab.icon}
              </span>
            )}
            {tab.label}
            {tab.isShaping && (
              <span
                className="shaping-lamp"
                title={tab.shapingLabel}
                aria-hidden="true"
              />
            )}
          </button>
        ))}
        {box && (
          <span className="workspace-tab-group__bar" aria-hidden="true" />
        )}
      </div>
      {children}
    </div>
  );
};

export default WorkspaceSectionTabs;
