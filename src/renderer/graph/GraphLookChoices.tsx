/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import { GRAPH_PALETTES, type GraphPalette } from 'common/graphStyles';
import PaletteIcon from '../icons/PaletteIcon';
import {
  GRAPH_AUTO_CYCLE_INTERVALS,
  saveGraphAutoCycle,
  useGraphAutoCycleSeconds,
} from '../utils/graphAutoCycle';
import { setGraphPalette } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { ChoiceRow } from './GraphScaleChoices';

/**
 * What each palette is called, for the toggle that cycles them.
 *
 * The designer's own names, so the same three things are called the same
 * three words in both places somebody meets them.
 */
export const PALETTE_LABEL_KEYS: Record<GraphPalette, TranslationKey> = {
  signal: 'look.palette.flat',
  rainbow: 'look.palette.frequency',
  level: 'look.palette.level',
  heat: 'look.palette.heat',
  auto: 'look.palette.auto',
};

/** The two rows' own marks, for Help's drawing of them as well. */
export const COLOURING_ICON = (
  <path d="M8 2a6 6 0 1 0 0 12c1.2 0 1.5-.8 1.1-1.6-.5-1 .1-1.9 1.2-1.9H12a2 2 0 0 0 2-2A6.3 6.3 0 0 0 8 2zM5 8h.01M7 5h.01M10.5 5.5h.01" />
);
export const AUTO_ICON = (
  <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.4h-2.4M8 5.3V8l1.8 1.3" />
);

interface IGraphLookChoicesProps {
  palette: GraphPalette;
  /** The look takes a colouring: a scene and one somebody built bring theirs. */
  isColouringOffered: boolean;
  /** Why no colouring is told apart now, while none is. */
  colouringReason?: string;
}

/**
 * How the look is coloured and how long each stays, in the View menu as well
 * (Ivan, 2026-12-25: "show colours also in View so it is a more visible
 * option, and the auto change styles too ... keep it outside but also
 * inside"). The bar's own button steps through the colourings, and the picker
 * has Auto; both write the same two stores.
 */
export default function GraphLookChoices({
  palette,
  isColouringOffered,
  colouringReason,
}: IGraphLookChoicesProps) {
  const { t, locale } = useTranslation();
  const seconds = useGraphAutoCycleSeconds();
  const inSeconds = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'second',
    unitDisplay: 'narrow',
  });
  return (
    <>
      {isColouringOffered && (
        <ChoiceRow
          icon={COLOURING_ICON}
          name={t('look.palette.cycle')}
          value={t(PALETTE_LABEL_KEYS[palette])}
          disabledReason={colouringReason}
        >
          {GRAPH_PALETTES.map((each) => {
            const label = t(PALETTE_LABEL_KEYS[each]);
            return (
              <button
                key={each}
                type="button"
                role="radio"
                aria-checked={each === palette}
                aria-label={label}
                title={label}
                className={`segmented__option${
                  each === palette ? ' is-selected' : ''
                }`}
                disabled={colouringReason !== undefined}
                onClick={() => setGraphPalette(each)}
              >
                <PaletteIcon palette={each} />
              </button>
            );
          })}
        </ChoiceRow>
      )}
      <ChoiceRow icon={AUTO_ICON} name={t('graph.autoSwitch.label')}>
        {GRAPH_AUTO_CYCLE_INTERVALS.map((each) => (
          <button
            key={each}
            type="button"
            role="radio"
            aria-checked={each === seconds}
            title={
              each === 0
                ? undefined
                : t('graph.autoSwitch.choiceEvery', { seconds: each })
            }
            className={`segmented__option${
              each === seconds ? ' is-selected' : ''
            }`}
            onClick={() => saveGraphAutoCycle(each)}
          >
            {each === 0
              ? t('graph.autoSwitch.choiceOff')
              : inSeconds.format(each)}
          </button>
        ))}
      </ChoiceRow>
    </>
  );
}
