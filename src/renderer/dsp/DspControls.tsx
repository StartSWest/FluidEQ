/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ReactNode, useMemo, useState } from 'react';
import { TranslationKey } from '../../common/i18n/en';
import type { TStagePlace } from '../../common/stagePlaces';
import LabelledKnob from '../components/LabelledKnob';
import DevicePanel from '../device/DevicePanel';
import { DeviceHand } from '../device/deviceStage';
import type { IDevicePiece } from '../device/devicePiece';
import { COMING, leaveDevice, useWornDevice } from '../device/wornDevices';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import { createHeldDials } from './heldDial';
import StageCables from './StageCables';
import {
  cardLayoutProps,
  stageOfCard,
  StageLayoutProvider,
  useCardLayout,
  useIsStagePage,
  useNeedles,
} from './stageLayout';
import StageNeedles from './StageNeedles';
import StageWheel from './StageWheel';
import useBarWords from './useBarWords';

/**
 * The two pieces every processor page in the rack is built from.
 *
 * They lived in `DspPanel` while it was the only thing that drew a page. The
 * exciter's page is now its own file — it grew a display, three bands and a
 * stage of its own — and a second caller is what turns a local helper into a
 * component. Nothing about either changed on the way out.
 */

interface IDialProps {
  /** @see ILabelledKnobProps.place */
  place?: TStagePlace;
  labelKey: TranslationKey;
  value: number;
  min: number;
  max: number;
  unit: string;
  step: number;
  /** Where Ctrl+click returns this dial to. */
  defaultValue: number;
  isDisabled: boolean;
  onChange: (next: number) => void;
  onCommit: () => void;
  /** @see ILabelledKnobProps.onEngage */
  onEngage?: (engaged: boolean) => void;
}

/**
 * One parameter of the chain, as `LabelledKnob`.
 *
 * A thin wrapper and deliberately so: all it adds is translating the label key
 * and making `defaultValue` required, because every parameter here HAS a
 * factory value in `DSP_DEFAULTS` and a dial in this rack that ignored
 * Ctrl+click would be the odd one out.
 */
export const Dial = ({
  place,
  labelKey,
  value,
  min,
  max,
  unit,
  step,
  defaultValue,
  isDisabled,
  onChange,
  onCommit,
  onEngage,
}: IDialProps) => {
  const { t } = useTranslation();
  return (
    <LabelledKnob
      place={place}
      label={t(labelKey)}
      value={value}
      min={min}
      max={max}
      unit={unit}
      step={step}
      defaultValue={defaultValue}
      isDisabled={isDisabled}
      onChange={onChange}
      onCommit={onCommit}
      onEngage={onEngage}
    />
  );
};

interface IProcessorCardProps {
  titleKey: TranslationKey;
  /** Omitted where the page speaks for itself — the EQ's graph does. */
  descriptionKey?: TranslationKey;
  /**
   * Controls that lead the header instead of a description.
   *
   * The header holds the bypass switch at its right end whatever else is in
   * it, so a page with no description left that row empty — a band of nothing
   * with a lone toggle stranded across from it. A page that has a toolbar puts
   * it here and the row carries its weight.
   */
  toolbar?: ReactNode;
  /** Processor-local action placed immediately before the bypass state. */
  beforePower?: ReactNode;
  id: string;
  isEnabled: boolean;
  /**
   * The switch held still: a stage with nothing to turn on yet (the headset
   * correction before one is chosen).
   */
  isPowerDisabled?: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/**
 * Whether a stage's head has broken its first line: the name, the stage's
 * bar and its switches no longer share one row, or the bar has wrapped inside
 * itself. The head also holds lines that always stand on their own (the
 * stage's sentence, its notices), so its height says nothing; only the first
 * line's three pieces are compared.
 */
const FIRST_LINE =
  ':scope > h3, :scope > .dsp-eq-bar, :scope > .dsp-card-power';

const stageHeadWraps = (header: HTMLElement): boolean => {
  const firstLine = Array.from(
    header.querySelectorAll<HTMLElement>(FIRST_LINE),
  );
  const title = firstLine.find((child) => child.tagName === 'H3');
  const row = title?.offsetHeight ?? 0;
  if (!firstLine.length || row === 0) {
    return false;
  }
  const tops = firstLine.map((child) => child.offsetTop);
  return (
    Math.max(...tops) - Math.min(...tops) > row / 2 ||
    firstLine.some((child) => child.offsetHeight > row * 1.5)
  );
};

/**
 * `dsp-de-esser` → `de-esser`: a device is named after the card it draws, and
 * a game's own card of a stage (`gaming-headset`) wears that stage's. The Mic's
 * cards keep the page's name in theirs (`mic-gate`): its gate is not the rack's.
 */
const pieceOfCard = (id: string): string | undefined =>
  id.startsWith('mic-') ? id : /^(?:dsp|gaming)-(.+)$/.exec(id)?.[1];

/** A device writes the stage's sentence itself, where it has a place for it. */
interface IDeviceCardProps extends Omit<IProcessorCardProps, 'descriptionKey'> {
  piece: IDevicePiece;
}

/**
 * The same page as a theme's device (`DeviceBoard.tsx`): its controls are the
 * card's own, each laid where the device drew it; what the device has no
 * place for is kept, unseen, so that a control's dialogs still open.
 */
const DeviceCard = ({
  titleKey,
  toolbar,
  beforePower,
  id,
  isEnabled,
  isPowerDisabled = false,
  onToggle,
  children,
  piece,
}: IDeviceCardProps) => {
  const { t } = useTranslation();
  return (
    <section
      id={id}
      // Not a `dsp-card`: a theme's own ground, frame and heading are for the
      // pages FluidEQ draws, and a device brings its own.
      className={`device-card${isEnabled ? ' is-active' : ''}`}
      aria-labelledby={`${id}-title`}
    >
      <h3 className="device-title" id={`${id}-title`}>
        {t(titleKey)}
      </h3>
      <DevicePanel
        piece={piece}
        isOn={isEnabled}
        onFailed={(why) => leaveDevice('rack', pieceOfCard(id) ?? id, why)}
      >
        {toolbar}
        {beforePower}
        <DeviceHand id="stage.on">
          <Switch
            id={`${id}-toggle`}
            isOn={isEnabled}
            isDisabled={isPowerDisabled}
            handleToggle={onToggle}
            ariaLabel={t(titleKey)}
          />
        </DeviceHand>
        {children}
      </DevicePanel>
    </section>
  );
};

/** A stage's card: the theme's device where it brings one, or FluidEQ's own. */
export const ProcessorCard = (props: IProcessorCardProps) => {
  const { id, descriptionKey, ...rest } = props;
  const isPage = useIsStagePage();
  const piece = useWornDevice('rack', isPage ? pieceOfCard(id) : undefined);
  if (piece === COMING) {
    return <section id={id} className="device-card" aria-busy="true" />;
  }
  return piece ? (
    // eslint-disable-next-line react/jsx-props-no-spreading -- the same card, drawn by one of two hands
    <DeviceCard {...rest} id={id} piece={piece} />
  ) : (
    // eslint-disable-next-line react/jsx-props-no-spreading -- the same card, drawn by one of two hands
    <OwnCard {...rest} id={id} descriptionKey={descriptionKey} />
  );
};

const OwnCard = ({
  titleKey,
  descriptionKey,
  toolbar,
  beforePower,
  id,
  isEnabled,
  isPowerDisabled = false,
  onToggle,
  children,
}: IProcessorCardProps) => {
  const { t, locale } = useTranslation();
  // The stage's actions say their words while its first line has the room,
  // as the whole chain's bar does (Ivan, 2026-12-12: "why these are only
  // icons where there is plenty room"); the glyphs stand alone once it
  // breaks, and then the stage's name gives up its end (`is-tight`) before
  // the switches go down a line. Asked of the head itself, in each language.
  const head = useBarWords(locale, stageHeadWraps, 2);
  const layout = useCardLayout(id);
  const stage = stageOfCard(id);
  // The element itself, not a ref to it: what is laid over the card's body is
  // laid by its children, whose first layout runs before a ref of their
  // parent's is filled, and a page opened with cables never hung them. Only
  // an arranged card is told, so any other renders as often as it did.
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const hasNeedles = useNeedles(
    body,
    layout?.frequencies === 'scale' && stage === 'exciter',
  );
  const hasWheel = layout?.plan === 'scale' && layout.wheel === true;
  const held = useMemo(
    () => (hasWheel ? createHeldDials() : undefined),
    [hasWheel],
  );
  const arrangement = useMemo(
    () => layout && { layout, hasNeedles, held },
    [hasNeedles, held, layout],
  );
  const cables = layout?.plan === 'panels' && stage ? layout.cables : undefined;
  return (
    <section
      id={id}
      className={`dsp-card${isEnabled ? ' is-active' : ''}`}
      aria-labelledby={`${id}-title`}
      // eslint-disable-next-line react/jsx-props-no-spreading -- what the card says of its arrangement is one group of attributes, named together
      {...cardLayoutProps(layout)}
    >
      {/* The preset on the left, the on/off on the RIGHT.

          The switch used to lead the row, which put the least-used control in
          the position the eye reads first and left the page starting with a
          toggle rather than with what the page is. Reading order now runs
          preset → description → switch, and the switch sits at the end of
          the header where a plugin's bypass button lives. Filters without a
          preset simply begin with their description.

          The name itself lives on the rail, which is where it is chosen; the
          heading stays for `aria-labelledby` and is visually hidden. */}
      <header
        ref={head.lineRef}
        className={`dsp-card-header${toolbar ? ' has-toolbar' : ''}${
          descriptionKey || toolbar ? '' : ' is-bare'
        }${head.showWords ? ' has-words' : ''}${head.tight ? ' is-tight' : ''}`}
      >
        {/* Out of the titles block and straight into the header: it is
            visually hidden and exists for `aria-labelledby`, so a wrapper
            around it is a flex item claiming a share of a row it never
            draws in. */}
        <h3
          className="dsp-card-title is-visually-hidden"
          id={`${id}-title`}
          title={head.tight ? t(titleKey) : undefined}
        >
          {t(titleKey)}
        </h3>
        {/* The preset is always the leftmost visible control. It chooses the
            complete processor state, so putting prose before it made the most
            useful control change position from one filter page to the next. */}
        {toolbar}
        {descriptionKey ? (
          <div className="dsp-card-titles">
            <p className="dsp-card-description">{t(descriptionKey)}</p>
          </div>
        ) : undefined}
        {/* The switch says which state it is IN, not what pressing it does.
            A bare toggle with no word beside it leaves the user reading a
            colour, and on a rack where four of these sit behind four pages
            that is a guess every time. */}
        <div className="dsp-card-power">
          {beforePower ? (
            <div className="dsp-card-before-power">{beforePower}</div>
          ) : undefined}
          <span
            className={`dsp-card-power-label${isEnabled ? ' is-on' : ''}`}
            aria-hidden="true"
          >
            {isEnabled ? t('dsp.enabled') : t('dsp.bypassed')}
          </span>
          <Switch
            id={`${id}-toggle`}
            isOn={isEnabled}
            isDisabled={isPowerDisabled}
            handleToggle={onToggle}
            ariaLabel={t(titleKey)}
          />
        </div>
      </header>
      <StageLayoutProvider value={arrangement}>
        <div ref={layout && setBody} className="dsp-card-body">
          {children}
          {held ? <StageWheel held={held} /> : undefined}
          {body && cables && stage ? (
            <StageCables body={body} stage={stage} cables={cables} />
          ) : undefined}
          {body && hasNeedles ? <StageNeedles body={body} /> : undefined}
        </div>
      </StageLayoutProvider>
    </section>
  );
};
