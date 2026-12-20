/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A Store slider's face fills the graph card's whole panel on every page, a
 * scene running up the column or not (Ivan, 2026-12-16, a dark band circled
 * at the bands' right and foot on the Library page with the tuning chat
 * open: "fix this right gap while graph is on"). Under a scene the panel's
 * rule was left out, so the face fell back to the bands' own box, 10px
 * inside the panel. Read from the compiled stylesheet, since jsdom applies
 * none.
 */
import { compileStylesheet, styleRules } from '__tests__/utils/stylesheetRules';

const PANEL =
  '.app-workspace > .center-workspace > .graph-wrapper.graph-card-panel > .graph-card-panel__scroll:has(> .main-content)';

const panelFaces = () =>
  styleRules(compileStylesheet('GraphCard.scss')).filter(({ selectors }) =>
    selectors.some(
      (selector) =>
        selector.includes(PANEL) && selector.includes('[data-slider-cap]'),
    ),
  );

it('lays the face on the panel itself, under a scene too', () => {
  const faces = panelFaces();
  // The control: the rule read is the one that lays the face.
  expect(faces.length).toBeGreaterThan(0);
  expect(
    faces.some(({ declarations }) =>
      [...declarations.keys()].some((name) => name.startsWith('background')),
    ),
  ).toBe(true);
  // Nothing keeps it off the panel while a scene runs up the column.
  faces.forEach(({ selectors }) =>
    selectors.forEach((selector) =>
      expect(selector).not.toContain(':not(.is-scene-column)'),
    ),
  );
});
