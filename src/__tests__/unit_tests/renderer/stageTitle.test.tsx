/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A stage the Mic borrows from the rack is headed by the name its rail has for
 * it, in FluidEQ's own card and on a theme's device: Compressor opened a page
 * that said Dynamics, Limiter one that said Maximizer and EQ one that said
 * Equaliser (2026-12-24).
 */

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import en, { type TranslationKey } from 'common/i18n/en';
import { wordsAsked, type IDeviceDesk } from 'renderer/device/deviceDesk';
import type { IDevicePiece } from 'renderer/device/devicePiece';
import { ProcessorCard } from 'renderer/dsp/DspControls';
import {
  DspPresetScopeProvider,
  type TDspPresetScope,
} from 'renderer/dsp/presetScope';
import { DSP_SECTIONS } from 'renderer/dsp/sections';
import { ArrangedStages } from 'renderer/dsp/stageLayout';
import stageTitle from 'renderer/dsp/stageTitle';
import { MIC_STAGES } from 'renderer/mic/MicStageRail';

const PIECE: IDevicePiece = { code: '', pictures: {} };
let worn: IDevicePiece | undefined;
let desk: IDeviceDesk | undefined;

jest.mock('renderer/device/wornDevices', () => ({
  COMING: 'coming',
  leaveDevice: jest.fn(),
  useWornDevice: () => worn,
}));
// The board paints in a worker, which jsdom has not: what it is told by is here.
jest.mock('renderer/device/DeviceBoard', () => ({
  __esModule: true,
  default: (props: { desk: IDeviceDesk }) => {
    desk = props.desk;
    return null;
  },
}));

const RENAMED: readonly [string, TranslationKey, TranslationKey][] = [
  ['dsp-eq', 'dsp.eq.title', 'mic.stage.eq'],
  ['dsp-dynamics', 'dsp.dynamics.title', 'mic.stage.compressor'],
  ['dsp-maximizer', 'dsp.maximizer.title', 'mic.stage.limiter'],
];
const say = (key: TranslationKey) => en[key];

const card = (scope: TDspPresetScope, id: string, titleKey: TranslationKey) => (
  <ArrangedStages>
    <DspPresetScopeProvider scope={scope}>
      <ProcessorCard id={id} titleKey={titleKey} isEnabled onToggle={jest.fn()}>
        {null}
      </ProcessorCard>
    </DspPresetScopeProvider>
  </ArrangedStages>
);

beforeEach(() => {
  worn = undefined;
  desk = undefined;
});

describe('the head of a stage the Mic borrows', () => {
  it('is named as the Mic’s rail names the page', () => {
    // The Mic draws these four on the rack’s own cards; Denoise is a card of its own.
    const borrowed = MIC_STAGES.filter(({ id }) =>
      ['deEsser', 'eq', 'dynamics', 'maximizer'].includes(id),
    );
    expect(borrowed).toHaveLength(4);
    borrowed.forEach(({ id, labelKey }) => {
      const own = DSP_SECTIONS.find((section) => section.id === id)?.labelKey;
      expect(own && en[stageTitle(own, 'mic')]).toBe(en[labelKey]);
    });
  });

  it.each(RENAMED)('says it on FluidEQ’s own card (%s)', (id, own, mic) => {
    const { rerender } = render(card('mic', id, own));
    expect(screen.getByRole('heading')).toHaveTextContent(en[mic]);
    expect(screen.getByRole('checkbox')).toHaveAccessibleName(en[mic]);
    // The rack and a game’s keep the stage’s own name.
    (['music', 'gaming'] as const).forEach((scope) => {
      rerender(card(scope, id, own));
      expect(screen.getByRole('heading')).toHaveTextContent(en[own]);
    });
  });

  it.each(RENAMED)('has a theme’s device write it (%s)', (id, own, mic) => {
    worn = PIECE;
    const asked = { title: own, on: 'dsp.enabled' };
    const { rerender } = render(card('mic', id, own));
    expect(screen.getByRole('heading')).toHaveTextContent(en[mic]);
    expect(desk && wordsAsked(asked, desk.instead, say)).toEqual({
      title: en[mic],
      on: en['dsp.enabled'],
    });
    rerender(card('music', id, own));
    expect(desk && wordsAsked(asked, desk.instead, say).title).toBe(en[own]);
    expect(desk?.instead.size).toBe(0);
  });
});
