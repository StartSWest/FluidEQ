/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Asked of the shell, which owns which page is open: the DSP page, where a
 * preset's curve and rack are edited, or that page with its graph's card on
 * screen, on whose Preset tab the presets are (`openPresetTab.ts`) and where
 * Save and Discard leave a preset that was being edited.
 * (`gamingLabEvents.ts` is the same ask.)
 */
export const OPEN_PRESET_EDIT_PAGE_EVENT = 'fluideq-open-preset-edit-page';

export type TPresetEditPage = 'dsp' | 'presets';

export const openPresetEditPage = (page: TPresetEditPage): void => {
  window.dispatchEvent(
    new CustomEvent<TPresetEditPage>(OPEN_PRESET_EDIT_PAGE_EVENT, {
      detail: page,
    }),
  );
};

export const presetEditPageOf = (event: Event): TPresetEditPage | undefined => {
  const { detail } = event as CustomEvent<unknown>;
  return detail === 'dsp' || detail === 'presets' ? detail : undefined;
};
