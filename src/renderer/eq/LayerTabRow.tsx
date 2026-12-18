/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type KeyboardEvent, type ReactNode, useRef } from 'react';
import '../styles/EqLayers.scss';
import '../styles/ShapingLamp.scss';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import useToolRowFit from './useToolRowFit';

/** One tab of the row: what it is called, its glyph, what it holds now. */
export interface ILayerTab<K extends string> {
  key: K;
  label: string;
  icon: MenuIconName;
  /** A value the tab holds now — a band count, a preset's name — or none. */
  meta?: string;
  /** The tab's own id, which its page names in `aria-labelledby`. */
  tabId: string;
  /** The page it opens, for `aria-controls`; none where that page has no id. */
  panelId?: string;
  /**
   * Its layer shapes what is heard now (`useShapingLayers`): a lamp after
   * its word, named by `shapingLabel` under the pointer.
   */
  isShaping?: boolean;
  /** What the lamp says under the pointer. */
  shapingLabel?: string;
}

interface ILayerTabRowProps<K extends string> {
  tabs: readonly ILayerTab<K>[];
  active: K;
  onSelect: (tab: K) => void;
  ariaLabel: string;
  /** The open tab's tools, at the row's other end. */
  tools: ReactNode;
}

/**
 * A row of tabs with what each holds now, and the open tab's tools at its
 * other end: the EQ page's (`EqLayerTabs`), and the graph card's under every
 * other page (`GraphCardTabs`), which is the same three with the graph in
 * front of them. One row, so the two read and fit alike.
 *
 * The tools are flat, a glyph and a word with no edge (Ivan, 2026-11-17, B1:
 * "grouped by job"), and the row is one line at every width: as it narrows
 * the groups' captions go, then the tools' words (`useToolRowFit`).
 */
const LayerTabRow = <K extends string>({
  tabs,
  active,
  onSelect,
  ariaLabel,
  tools,
}: ILayerTabRowProps<K>) => {
  const tabRefs = useRef(new Map<K, HTMLButtonElement>());
  const row = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const toolBox = useRef<HTMLDivElement>(null);
  useToolRowFit(row, slot, toolBox, active);

  // The arrows walk the tabs and open the one they land on, as every tab row
  // does; Home and End go to either end.
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const at = tabs.findIndex((tab) => tab.key === active);
    const last = tabs.length - 1;
    const step: Record<string, number> = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at <= 0 ? last : at - 1,
      Home: 0,
      End: last,
    };
    const next = tabs[step[event.key] ?? -1];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    onSelect(next.key);
    tabRefs.current.get(next.key)?.focus();
  };

  return (
    <div className="eq-layer-tabs" ref={row}>
      <div
        className="eq-layer-tabs__list"
        role="tablist"
        aria-label={ariaLabel}
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            ref={(element) => {
              if (element) {
                tabRefs.current.set(tab.key, element);
              } else {
                tabRefs.current.delete(tab.key);
              }
            }}
            type="button"
            role="tab"
            id={tab.tabId}
            className="eq-layer-tabs__tab"
            aria-selected={tab.key === active}
            aria-controls={tab.panelId}
            tabIndex={tab.key === active ? 0 : -1}
            onClick={() => onSelect(tab.key)}
            onKeyDown={onKeyDown}
            // Named where the row leaves it its glyph alone (`useToolRowFit`);
            // its word stays in the button for a screen reader then.
            title={tab.label}
          >
            <MenuIcon name={tab.icon} className="eq-toolbar__icon" />
            <span className="eq-layer-tabs__word">{tab.label}</span>
            {tab.isShaping && (
              <span
                className="shaping-lamp"
                title={tab.shapingLabel}
                aria-hidden="true"
              />
            )}
            {tab.meta !== undefined && (
              <span className="eq-layer-tabs__meta" title={tab.meta}>
                {tab.meta}
              </span>
            )}
          </button>
        ))}
      </div>
      {/* The room the tabs leave, and the tools at its end, as wide as
          their content: the two widths are what the fit compares. */}
      <div className="eq-layer-tabs__slot" ref={slot}>
        <div className="eq-layer-tabs__tools" ref={toolBox}>
          {tools}
        </div>
      </div>
    </div>
  );
};

export default LayerTabRow;
