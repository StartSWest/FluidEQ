/**
 * A loose slider's own ground on a theme with panels: the theme clears every
 * box of the page, and it cleared the one the bands stand in, so a copper
 * slider's pale numbers were left on Bauhaus's cream (Ivan, 2026-12-25).
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

describe('the box the bands stand in, under a theme with panels', () => {
  it('is never cleared of the ground a slider lays there', () => {
    const clears = styleRules(compileStylesheet('ThemeSheet.scss'))
      .filter((rule) => rule.declarations.get('background') === 'none')
      .flatMap((rule) => rule.selectors)
      .filter((selector) => selector.includes('.workspace-tab-panel__scroll'));
    // The control: the page's boxes are cleared, and this one where no bands are.
    expect(clears.length).toBeGreaterThan(0);
    clears.forEach((selector) =>
      expect(selector).toContain(
        '.workspace-tab-panel__scroll:not(:has(> .main-content))',
      ),
    );
  });
});
