/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';

/** How each of the list's figures is written, in the window's language. */
export interface IProcessFigures {
  megabytes: (value: number) => string;
  cardMegabytes: (value: number) => string;
  share: (percent: number) => string;
  rate: (megabytesPerSecond: number) => string;
  /** The line under the card's memory; empty while the card borrows none. */
  shared: (value: number | undefined) => string;
}

/**
 * "3,8 %" in German and French, "3.8%" in English. Always the same number of
 * decimals in a column: with none on a whole number, "3%" and "3.1%" put the
 * figure in two places from one second to the next.
 */
const useProcessFigures = (): IProcessFigures => {
  const { t, locale } = useTranslation();
  const tenths = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  return {
    megabytes: (value) =>
      t('app.processes.megabytes', { value: tenths.format(value) }),
    cardMegabytes: (value) =>
      t('app.processes.megabytes', { value: whole.format(value) }),
    share: (value) => percent.format(value / 100),
    rate: (value) =>
      t('app.processes.megabytesPerSecond', { value: tenths.format(value) }),
    shared: (value) =>
      value === undefined || value < 1
        ? ''
        : t('app.processes.gpuShared', { value: whole.format(value) }),
  };
};

export default useProcessFigures;
