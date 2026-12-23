/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type SyntheticEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { IFilter, isBandEnabled, MAX_NUM_FILTERS } from 'common/constants';
import {
  useLiveAudioCapture,
  useLiveAudioFrameListener,
  useLiveAudioFrameSelector,
} from '../audio/LiveAudioContext';
import { requestBandMenu } from '../components/BandMenu';
import DevicePanel from '../device/DevicePanel';
import { bankFit } from '../device/deviceFit';
import type { IDevicePiece, IDevicePlace } from '../device/devicePiece';
import {
  useDeviceControl,
  useDeviceDesk,
  useDeviceReader,
} from '../device/deviceStage';
import startMainEqReader, { type IMainEqSound } from '../device/readers/mainEq';
import { leaveDevice } from '../device/wornDevices';
import { useTranslation } from '../utils/I18nContext';
import { EAR_LETTER_KEYS } from './earNames';
import { EqBandColumn, EqBandRow } from './EqBandRow';
import { type TEqPageBands } from './useEqPageBands';
import { type TEqPageActions } from './useEqPageActions';
import '../styles/EqDeviceRow.scss';

/** The EQ page's sliders, by the name a theme's devices go by. */
export const EQ_DEVICE = 'main-eq';

/** Room left between two columns, where a drag over several bands begins. */
const COLUMN_GAP = 12;
/** Under this a column takes its whole share, as the page's own row does. */
const GAP_FROM = 54;
/** How far across a grip is held, in its own lengths along the throw. */
const GRIP_ACROSS = 1.8;
/** The menu's button, over the three dots beside a band's figure. */
const MENU_WIDTH = 24;
/** What the figure itself keeps of its window, clear of that button. */
const FIGURE_WIDTH = 30;

const nothing = () => () => {};
const zero = () => 0;

/** The device's desk, and a render whenever its places change. */
const usePlacedDesk = () => {
  const desk = useDeviceDesk();
  useSyncExternalStore(desk?.subscribe ?? nothing, desk?.version ?? zero);
  return desk;
};

/** The column a band's gestures are taken in: its share of the row. */
const columnOf = ({ x, w }: IDevicePlace) => {
  const gap = w < GAP_FROM ? 0 : COLUMN_GAP;
  return { x: x + gap / 2, w: w - gap };
};

interface IBandToolProps {
  /** The device's name for it. */
  id: string;
  label: string;
  /** Where it stands in the band's column. */
  place: Pick<IDevicePlace, 'x' | 'y' | 'w' | 'h'>;
  /** What the pointer is on once it leaves this: the band, or nothing. */
  under: string | undefined;
  onPress: (event: SyntheticEvent<HTMLButtonElement>) => void;
}

/**
 * A control only the drawing shows. Never a Tab stop, as none of the page's
 * own small controls on a band are: the band's menu holds all of them.
 */
const BandTool = ({ id, label, place, under, onPress }: IBandToolProps) => {
  const desk = useDeviceDesk();
  return (
    <button
      type="button"
      tabIndex={-1}
      className="eq-device-tool"
      aria-label={label}
      title={label}
      style={
        {
          '--tool-x': place.x,
          '--tool-y': place.y,
          '--tool-w': place.w,
          '--tool-h': place.h,
        } as CSSProperties
      }
      onPointerEnter={() => desk?.near(id)}
      onPointerLeave={() => desk?.near(under)}
      // Kept from the column under it: this press selects nothing.
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onPress}
    />
  );
};

interface IBandToolsProps {
  /** `band.4`: what its hands' names begin with. */
  name: string;
  filterId: string;
  frequency: number;
  isOn: boolean;
  onToggle: (filterId: string) => void;
}

/** The lamp that puts a band in or out, and the dots that open its menu. */
const BandTools = ({
  name,
  filterId,
  frequency,
  isOn,
  onToggle,
}: IBandToolsProps) => {
  const { t } = useTranslation();
  const desk = usePlacedDesk();
  const gain = desk?.placeOf(`${name}.gain`);
  if (!desk || !gain) {
    return undefined;
  }
  const column = columnOf(gain);
  const lamp = desk.placeOf(`${name}.on`);
  const figure = desk.placeOf(`${name}.menu`);
  const width =
    figure && figure.w >= GAP_FROM
      ? Math.min(MENU_WIDTH, (column.w - FIGURE_WIDTH) / 2)
      : 0;
  return (
    <>
      {lamp && (
        <BandTool
          id={`${name}.on`}
          label={t(isOn ? 'eq.menu.disable' : 'eq.menu.enable')}
          place={{ ...lamp, x: lamp.x - column.x }}
          under={`${name}.gain`}
          onPress={() => onToggle(filterId)}
        />
      )}
      {figure && width > 0 && (
        <BandTool
          id={`${name}.menu`}
          label={t('eq.menu.aria', { frequency })}
          place={{ ...figure, x: column.w - width, w: width }}
          under={`${name}.gain`}
          onPress={({ currentTarget }) => {
            const { left, bottom } = currentTarget.getBoundingClientRect();
            requestBandMenu(filterId, left, bottom);
          }}
        />
      )}
    </>
  );
};

interface IEqDeviceBandProps {
  bands: TEqPageBands;
  actions: TEqPageActions;
  filter: IFilter;
  index: number;
  onToggle: (filterId: string) => void;
}

/** A band of the page over the one the device drew: unseen, and all there. */
const EqDeviceBand = ({
  bands,
  actions,
  filter,
  index,
  onToggle,
}: IEqDeviceBandProps) => {
  const { t } = useTranslation();
  const desk = usePlacedDesk();
  const name = `band.${index}`;
  const grip = `${name}.gain`;
  const isOn = isBandEnabled(filter);
  const { id, frequency, quality, type, channel } = filter;

  useDeviceControl(grip, { value: filter.gain });
  useDeviceControl(`${name}.freq`, { value: frequency });
  useDeviceControl(`${name}.q`, { value: quality });
  useDeviceControl(`${name}.shape`, { value: type });
  useDeviceControl(`${name}.on`, { value: isOn });
  useDeviceControl(`${name}.selected`, {
    value: bands.selectedFilterIds.includes(id),
  });
  useDeviceControl(`${name}.ear`, {
    value: channel && t(EAR_LETTER_KEYS[channel]),
  });

  // The band under the pointer, here or on its handle on the graph.
  const isHovered = bands.hoveredFilterId === id;
  useEffect(() => {
    if (!desk || !isHovered) {
      return undefined;
    }
    // Unless one of its own controls was reached first.
    if (!desk.nearest?.startsWith(`${name}.`)) {
      desk.near(grip);
    }
    return () => desk.near(undefined);
  }, [desk, grip, isHovered, name]);

  const tools = useMemo(
    () => (
      <BandTools
        name={name}
        filterId={id}
        frequency={frequency}
        isOn={isOn}
        onToggle={onToggle}
      />
    ),
    [frequency, id, isOn, name, onToggle],
  );

  const place = desk?.placeOf(grip);
  const caption = desk?.placeOf(`${name}.freq`);
  const column = place && columnOf(place);
  const pad = place?.pad ?? 0;
  return (
    // Not a control itself: the band's own slider is, and only what the hand
    // does with it is noticed here, for the drawing.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="eq-device-band"
      // A band just added has no place until the drawing has made one.
      hidden={!column}
      style={
        place &&
        column &&
        ({
          '--band-x': column.x,
          '--band-w': column.w,
          '--throw-y': place.y - pad,
          '--throw-h': place.h + 2 * pad,
          '--grip': 2 * pad,
          '--grip-across': Math.min(column.w, 2 * pad * GRIP_ACROSS),
          '--name-y': caption?.y ?? 0,
          '--name-h': caption?.h ?? 0,
        } as CSSProperties)
      }
      onPointerDownCapture={({ target }) => {
        if (target instanceof HTMLInputElement && !target.disabled) {
          desk?.hold(grip);
        }
      }}
      onPointerUpCapture={() => desk?.hold(undefined)}
      onPointerCancelCapture={() => desk?.hold(undefined)}
    >
      <EqBandColumn
        bands={bands}
        actions={actions}
        filter={filter}
        index={index}
        tools={tools}
        isRolled
      />
    </div>
  );
};

/** The buttons between two bands, and at either end: a new band there. */
const AddTools = ({
  filters,
  onAdd,
}: {
  filters: readonly IFilter[];
  onAdd: TEqPageActions['addFilterBeside'];
}) => {
  const { t } = useTranslation();
  const desk = usePlacedDesk();
  if (filters.length >= MAX_NUM_FILTERS) {
    return undefined;
  }
  return Array.from({ length: filters.length + 1 }, (_, index) => {
    const id = `band.add.${index}`;
    const place = desk?.placeOf(id);
    const [beside, side] =
      index === 0
        ? ([filters[0], 'left'] as const)
        : ([filters[index - 1], 'right'] as const);
    return place && beside ? (
      <BandTool
        key={id}
        id={id}
        label={t('eq.addBandAria')}
        place={place}
        under={undefined}
        onPress={() => {
          onAdd(beside, side).catch(() => undefined);
        }}
      />
    ) : undefined;
  });
};

/** What lights the bands: the sound at each one's frequency. */
const BandReadings = ({ frequencies }: { frequencies: readonly number[] }) => {
  useLiveAudioCapture();
  const points = useRef<IMainEqSound['points']>([]);
  useLiveAudioFrameListener(({ graphPoints }) => {
    points.current = graphPoints;
  });
  const latest = useRef(frequencies);
  latest.current = frequencies;
  useDeviceReader(() =>
    startMainEqReader(() => ({
      points: points.current,
      frequencies: latest.current,
    })),
  );
  return undefined;
};

interface IEqDeviceRowProps {
  bands: TEqPageBands;
  actions: TEqPageActions;
}

/** The page's row over the drawing: in the layer every device's hands lie in. */
const PlacedRow = ({ bands, actions }: IEqDeviceRowProps) => {
  const desk = usePlacedDesk();
  const { frequencySortedFilters, filters, selectedFilterIds } = bands;

  // The drawing's width comes with its plan, after the row's box was
  // measured, and changes no box the scroller watches.
  const { onScroll: measureOverflow } = bands.canScrollBands;
  const width = desk?.plan?.width;
  useLayoutEffect(() => measureOverflow(), [measureOverflow, width]);

  // One function for the life of the row, so that a band handed it draws
  // again only when the band changes (`FrequencyBand`).
  const latest = useRef({ filters, selectedFilterIds, actions });
  latest.current = { filters, selectedFilterIds, actions };
  const toggle = useCallback((filterId: string) => {
    const now = latest.current;
    const pressed = now.filters[filterId];
    if (!pressed) {
      return;
    }
    // A band of the selection speaks for all of it, as in the band's menu.
    const targets = now.selectedFilterIds.includes(filterId)
      ? now.selectedFilterIds.map((id) => now.filters[id]).filter(Boolean)
      : [pressed];
    now.actions
      .setFiltersEnabled(targets, !isBandEnabled(pressed))
      .catch(() => undefined);
  }, []);

  return desk?.layer
    ? createPortal(
        <EqBandRow bands={bands} actions={actions} className="eq-device-row">
          {frequencySortedFilters.map((filter, index) => (
            <EqDeviceBand
              key={filter.id}
              bands={bands}
              actions={actions}
              filter={filter}
              index={index}
              onToggle={toggle}
            />
          ))}
          <AddTools
            filters={frequencySortedFilters}
            onAdd={actions.addFilterBeside}
          />
        </EqBandRow>,
        desk.layer,
      )
    : undefined;
};

/**
 * The EQ page's sliders drawn by the worn theme (Ivan, 2026-12-22: "necesito
 * los sliders del main eq también para los themas"). The picture is the
 * theme's; every band under the hand is the page's own, with its slider, its
 * selection, its Ctrl+scroll, its menu and its popover.
 */
const EqDeviceRow = ({
  piece,
  isOn,
  bands,
  actions,
}: IEqDeviceRowProps & { piece: IDevicePiece; isOn: boolean }) => {
  const { frequencySortedFilters } = bands;
  const count = frequencySortedFilters.length;
  const fit = useMemo(() => bankFit(count), [count]);
  const frequencies = useMemo(
    () => frequencySortedFilters.map(({ frequency }) => frequency),
    [frequencySortedFilters],
  );
  // Silence is no points, and so is no capture: the lamps are lit by what the
  // computer plays, whichever engine has it.
  const isSounding = useLiveAudioFrameSelector(
    ({ graphPoints }) => graphPoints.length > 0,
  );
  return (
    <div className="eq-device-room">
      <DevicePanel
        piece={piece}
        fit={fit}
        isSounding={isSounding}
        isOn={isOn}
        onFailed={(why) => leaveDevice('theme', EQ_DEVICE, why)}
      >
        <BandReadings frequencies={frequencies} />
        <PlacedRow bands={bands} actions={actions} />
      </DevicePanel>
    </div>
  );
};

export default EqDeviceRow;
