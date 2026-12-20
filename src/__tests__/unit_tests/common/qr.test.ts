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

import { encodeQr, qrToPath } from 'common/qr';
import reference from './qrReference.fixtures.json';

const COFFEE_URL = 'https://buymeacoffee.com/startswest';

/** A fixture row back to its modules (qrReference.fixtures.json). */
const fromHex = (rows: string[]): boolean[][] =>
  rows.map((row) =>
    [...row]
      .flatMap((nibble) =>
        parseInt(nibble, 16).toString(2).padStart(4, '0').split(''),
      )
      .slice(0, rows.length)
      .map((bit) => bit === '1'),
  );

describe('qr', () => {
  // Every code this encoder drew until 2026-12-09 failed its checksum in a
  // real decoder (ZXing, jsQR; Ivan: "cant be scanned with the phone"), while
  // all the structural tests below passed: the zigzag wrote column 4 twice and
  // never reached column 0, and the format bits stood in reverse order. These
  // hold every version to an encoder written apart from ours (the qrcode
  // package, same version and mask), whose codes both decoders read.
  describe('matches a reference encoder module for module', () => {
    it.each(reference.codes)('version $version: $url', ({ url, rows }) => {
      expect(encodeQr(url)).toEqual(fromHex(rows));
    });
  });

  // The mask is chosen for the cameras that read it: the penalty counts a
  // finder-like run once, with the quiet zone as light (qr.ts, rule 3). The
  // GitHub Sponsors code took mask 2 under the old count and read 8 times in
  // 12 in ZXing; mask 7 reads 11 in 12, and 12 in jsQR. Read back from the
  // code's own format bits (bits 0-7 along row 8 from the right edge, 8-14
  // down column 8), as a decoder reads it.
  it('picks the mask a camera reads best for the GitHub Sponsors code', () => {
    const matrix = encodeQr(
      'https://github.com/sponsors/StartSWest',
    ) as boolean[][];
    const size = matrix.length;
    let format = 0;
    for (let i = 0; i < 15; i += 1) {
      const dark = i < 8 ? matrix[8][size - 1 - i] : matrix[size - 15 + i][8];
      format += dark ? 2 ** i : 0;
    }
    // Unmasked with the standard's 101010000010010; the mask is bits 10-12.
    // eslint-disable-next-line no-bitwise -- reading packed format bits
    expect(((format ^ 0b101010000010010) >> 10) & 0b111).toBe(7);
  });

  const encoded = encodeQr(COFFEE_URL);

  it('encodes the support URL', () => {
    expect(encoded).toBeDefined();
  });

  // Structure is what a scanner locks onto first; if any of this is wrong the
  // code cannot be read at all.
  describe('structure', () => {
    const matrix = encoded as boolean[][];

    it('is square with a valid version size', () => {
      expect(matrix.length).toBeGreaterThan(0);
      matrix.forEach((row) => expect(row).toHaveLength(matrix.length));
      // size = 4v + 17, so (size - 17) must be a positive multiple of four.
      expect((matrix.length - 17) % 4).toBe(0);
      expect(matrix.length).toBeGreaterThanOrEqual(21);
      expect(matrix.length).toBeLessThanOrEqual(57);
    });

    it('has all three finder patterns', () => {
      const size = matrix.length;
      const corners: [number, number][] = [
        [0, 0],
        [0, size - 7],
        [size - 7, 0],
      ];
      corners.forEach(([row, col]) => {
        // Outer ring dark, inner ring light, 3x3 core dark.
        expect(matrix[row][col]).toBe(true);
        expect(matrix[row][col + 6]).toBe(true);
        expect(matrix[row + 6][col]).toBe(true);
        expect(matrix[row + 1][col + 1]).toBe(false);
        expect(matrix[row + 3][col + 3]).toBe(true);
      });
    });

    it('has alternating timing patterns', () => {
      const size = matrix.length;
      for (let i = 8; i < size - 8; i += 1) {
        expect(matrix[6][i]).toBe(i % 2 === 0);
        expect(matrix[i][6]).toBe(i % 2 === 0);
      }
    });

    it('sets the always-dark module', () => {
      expect(matrix[matrix.length - 8][8]).toBe(true);
    });

    it('uses a plausible mix of dark and light', () => {
      const dark = matrix.flat().filter(Boolean).length;
      const ratio = dark / (matrix.length * matrix.length);
      // Mask selection exists to keep this near a half.
      expect(ratio).toBeGreaterThan(0.35);
      expect(ratio).toBeLessThan(0.65);
    });
  });

  describe('capacity', () => {
    it('grows the version with the payload', () => {
      const small = encodeQr('hi') as boolean[][];
      const large = encodeQr('x'.repeat(180)) as boolean[][];
      expect(small.length).toBeLessThan(large.length);
    });

    // Silently truncating would produce a code that scans to the wrong thing,
    // which for a payment link is the one unacceptable outcome.
    it('refuses a payload it cannot hold rather than truncating', () => {
      expect(encodeQr('x'.repeat(500))).toBeUndefined();
    });

    it('handles multi-byte characters by their encoded length', () => {
      expect(encodeQr('café ☕')).toBeDefined();
    });
  });

  describe('qrToPath', () => {
    it('emits one unit square per dark module', () => {
      const matrix = encoded as boolean[][];
      const dark = matrix.flat().filter(Boolean).length;
      const path = qrToPath(matrix);
      expect(path.match(/M/g)).toHaveLength(dark);
      expect(path).toMatch(/^M\d+ \d+h1v1h-1z/);
    });
  });

  it('is deterministic', () => {
    expect(qrToPath(encodeQr(COFFEE_URL) as boolean[][])).toBe(
      qrToPath(encoded as boolean[][]),
    );
  });
});
