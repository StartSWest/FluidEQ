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

import { buildSupportConfig, getSupportMethods } from 'common/support';

describe('support', () => {
  describe('buildSupportConfig', () => {
    // A build whose environment sets nothing offers no route for money,
    // because there is nowhere safe for it to go; GitHub Sponsors is offered
    // either way, by the note itself.
    it('yields no contribution destination when the environment is empty', () => {
      const empty = buildSupportConfig({});
      expect(empty.coffeeUrl).toBe('');
      expect(getSupportMethods(empty)).toEqual([]);
    });

    it('treats unset and blank variables identically', () => {
      expect(buildSupportConfig({ FLUIDEQ_COFFEE_URL: '   ' })).toEqual(
        buildSupportConfig({}),
      );
    });

    it('reads the coffee page from the environment and trims it', () => {
      const built = buildSupportConfig({
        FLUIDEQ_COFFEE_URL: '  https://buymeacoffee.com/someone  ',
      });
      expect(built.coffeeUrl).toBe('https://buymeacoffee.com/someone');
      expect(getSupportMethods(built)).toEqual(['coffee']);
    });
  });

  describe('getSupportMethods', () => {
    it('offers the coffee page only for a real https destination', () => {
      // Refuses a plaintext destination: payment routing must not be
      // downgradeable in transit.
      expect(
        getSupportMethods({ coffeeUrl: 'http://buymeacoffee.com/x' }),
      ).toEqual([]);
      expect(getSupportMethods({ coffeeUrl: 'https://' })).toEqual([]);
      expect(getSupportMethods({ coffeeUrl: 'not a url' })).toEqual([]);
      // The control: a real https page is offered.
      expect(
        getSupportMethods({ coffeeUrl: 'https://buymeacoffee.com/someone' }),
      ).toEqual(['coffee']);
    });
  });
});
