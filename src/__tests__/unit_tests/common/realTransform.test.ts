/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fftInPlace from '../../../common/dsp/fft';
import { createRealTransform } from '../../../common/realTransform';

/** The same made-up signal every time: a few tones and a hiss. */
const signal = (size: number) => {
  let seed = 7;
  return Float64Array.from({ length: size }, (_value, n) => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (
      Math.sin(n * 0.21) * 0.4 +
      Math.sin(n * 1.3 + 2) * 0.2 +
      (seed / 2_147_483_647 - 0.5) * 0.1 +
      0.05
    );
  });
};

describe('the transform of a real signal', () => {
  it.each([4, 8, 256, 2_048, 16_384])(
    'has the magnitudes of the complex one, over %i samples',
    (size) => {
      const real = signal(size);
      const imaginary = new Float64Array(size);
      const transform = createRealTransform(size);
      transform.input.set(real);
      const magnitudes = new Float64Array(size / 2);
      transform.run(magnitudes);
      fftInPlace(real, imaginary, false);
      magnitudes.forEach((magnitude, bin) => {
        expect(magnitude).toBeCloseTo(
          Math.hypot(real[bin], imaginary[bin]),
          bin === 0 ? 6 : 8,
        );
      });
    },
  );

  it('reads a second signal as if it were the first', () => {
    const transform = createRealTransform(256);
    const once = new Float64Array(128);
    const again = new Float64Array(128);
    transform.input.set(signal(256));
    transform.run(once);
    transform.input.fill(0.5);
    transform.run(again);
    transform.input.set(signal(256));
    transform.run(again);
    expect(again).toEqual(once);
  });
});
