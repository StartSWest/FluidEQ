/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { Fragment } from 'react';
import MenuIcon, { type MenuIconName } from '../../../../icons/MenuIcon';

export interface ITourMenuItem {
  /** What a walk's moment calls the item by, too. */
  name: string;
  icon: MenuIconName;
  label: string;
  detail?: string;
  startsGroup?: boolean;
}

/**
 * The menu a button opens, as `PresetMenu` draws it: that one hangs over the
 * page itself, takes the keyboard and acts.
 */
export default function TourBandMenu({
  subject,
  items,
  className,
}: {
  subject: string;
  items: readonly ITourMenuItem[];
  className?: string;
}) {
  return (
    <div
      className={`band-menu own-preset-menu${className ? ` ${className}` : ''}`}
      role="menu"
    >
      <div className="preset-menu__items">
        <p className="band-menu__subject">{subject}</p>
        {items.map((item) => (
          <Fragment key={item.name}>
            {item.startsGroup && (
              <span className="band-menu__rule" role="separator" />
            )}
            <button type="button" role="menuitem" data-tour={item.name}>
              <MenuIcon name={item.icon} className="band-menu__icon" />
              {item.detail ? (
                <span className="preset-menu__words">
                  <span>{item.label}</span>
                  <span className="preset-menu__detail">{item.detail}</span>
                </span>
              ) : (
                <span>{item.label}</span>
              )}
            </button>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
