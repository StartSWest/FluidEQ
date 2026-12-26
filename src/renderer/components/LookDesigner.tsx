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

import { useCallback, useEffect, useState } from 'react';
import { TranslationKey } from 'common/i18n';
import {
  MAX_GRAPH_COLUMNS,
  MIN_GRAPH_COLUMNS,
  getGraphLook,
  canGraphGlow,
  hasGraphGap,
  isDiscreteGraphStyle,
  resolveGraphPalette,
} from 'common/graphStyles';
import { type ILookStop, lookStopsFromColours } from 'common/lookGradient';
import { lookSettingsOf, printsLookTexture } from 'common/lookSettings';
import { GRAPH_CHANNELS } from 'common/graphChannels';
import {
  ICustomLook,
  ILookTuning,
  MAX_ATTACK_MS,
  MAX_FILL_OPACITY,
  MAX_GLOW,
  MAX_LOOK_NAME_LENGTH,
  MAX_RELEASE_MS,
  MAX_STROKE_WIDTH,
  MIN_ATTACK_MS,
  MIN_BORDER_WIDTH,
  MAX_BORDER_WIDTH,
  MIN_BAR_GAP,
  MAX_BAR_GAP,
  MIN_FILL_OPACITY,
  MIN_GLOW,
  MIN_RELEASE_MS,
  MIN_STROKE_WIDTH,
  createCustomLookId,
  createDraftLook,
  getDefaultTuning,
  isOriginalLook,
  lookCopyName,
  lookToKeep,
  normalizeLookName,
  parseLookFile,
  serializeLookFile,
  toLookFileName,
  recolourDraftLook,
  withLookStops,
} from 'common/customLooks';
import DialogClose from './DialogClose';
import LookTextureRow from './LookTextureRow';
import LookFinishRows from './LookFinishRows';
import { useWindowColours, windowPrimary } from '../utils/windowInk';
import { useTranslation } from '../utils/I18nContext';

import Switch from '../widgets/Switch';
import {
  clearLookDraft,
  deleteCustomLook,
  getCustomLook,
  getCustomLooks,
  isCustomLookListFull,
  readLookDraft,
  saveCustomLook,
  writeLookDraft,
} from '../utils/customLooks';
import {
  setGraphLook,
  setGraphPalette,
  setLookDraft,
  useSelectedLookId,
} from '../utils/graphStyle';
import {
  clearStyleEdit,
  saveStyleEdit,
  standardLookDraft,
  useStyleEdits,
} from '../utils/styleEdits';
import {
  getOriginalStoreGraphLook,
  getStoreGraphLook,
} from '../utils/storeGraphLooks';
import {
  clearStoreLookEdit,
  saveStoreLookEdit,
  useStoreLookEdits,
} from '../utils/storeLookEdits';
import '../styles/LookDesigner.scss';
import {
  PALETTE_CHOICES,
  SettingRow,
  SettingSlider,
  seedLookColours,
} from './LookDesignerParts';
import {
  LookFlatColour,
  LookGradientBar,
  LookGradientChips,
  type TLookGradientAxis,
} from './LookGradient';

interface ILookDesignerProps {
  onClose: () => void;
  /**
   * The panel is on its way out and should play its exit before it goes.
   *
   * Owned by the chart rather than by this component, because the thing that
   * has to wait is the unmount, and only the owner can delay that. All this
   * does is put the class on.
   */
  isClosing?: boolean;
}

/**
 * Change the look on the graph: one the member made, or a style FluidEQ
 * ships (Ivan, 2026-12-11: "instead of new look let's have edit look, and
 * then save will override it instead of creating a copy, but let's have a
 * button to restore it to the very original", "also add save as copy").
 *
 * The looks that ship are all answers to the same question, and the settings
 * behind them — how many pieces, how fast it chases the music, painted or
 * drawn — are the interesting part. This hands those over without handing over
 * the geometry, so nothing here can produce a figure the engine has not already
 * been tested drawing.
 *
 * There is no preview pane, deliberately. The chart behind this panel is
 * already drawing the same audio at the size it will actually be seen at, so
 * the draft goes straight to it and the panel simply gets out of the way at the
 * edge. A thumbnail would be a second analyser, a second animation loop and a
 * smaller, less honest picture.
 */
const LookEditor = ({
  lookId,
  onClose,
  isClosing = false,
}: ILookDesignerProps & { lookId: string }) => {
  const { t } = useTranslation();
  const [origin] = useState(() => {
    const existing = getCustomLook(lookId);
    if (existing) {
      return { look: existing, isOwn: true };
    }
    // A Store graph style, a theme's included: edited over the pack, on this
    // computer only (`storeLookEdits.ts`), never copied or exported.
    const pack = getOriginalStoreGraphLook(lookId);
    if (pack) {
      return {
        look: getStoreGraphLook(lookId) ?? pack,
        isOwn: false,
        pack,
      };
    }
    const shown = standardLookDraft(getGraphLook(lookId));
    // Left half-done by a reload or a crash, and of this look in this
    // palette: it comes back. Closing the panel lets it go (below).
    const stored = readLookDraft();
    return {
      look:
        stored &&
        stored.style === shown.style &&
        stored.palette === shown.palette
          ? stored
          : shown,
      isOwn: false,
    };
  });
  const { isOwn } = origin;
  const pack = 'pack' in origin ? origin.pack : undefined;
  const [draft, setDraft] = useState<ICustomLook>(origin.look);
  const [importError, setImportError] = useState('');

  // Straight onto the real chart, every keystroke of it — and into storage with
  // it, so the work survives a reload. Only for a style FluidEQ ships: a look
  // of the member's own is in the list already.
  useEffect(() => {
    setLookDraft(draft);
    if (!isOwn && !pack) {
      writeLookDraft(draft);
    }
  }, [draft, isOwn, pack]);

  // Closed without saving, or another look picked: the selection is drawn
  // again, as it is, and what was not saved is gone. Registered separately
  // from the push above so it runs once, at unmount, rather than between
  // every pair of drafts. A reload runs no unmount, so a draft outlives one.
  useEffect(
    () => () => {
      setLookDraft(null);
      clearLookDraft();
    },
    [],
  );

  const tune = useCallback((patch: Partial<ILookTuning>) => {
    setDraft((current) => ({
      ...current,
      tuning: { ...current.tuning, ...patch },
    }));
  }, []);

  /**
   * The gradient's points as edited. A look following the window's colours
   * holds none, and the bar shows the window's set in their place; the first
   * point somebody adds, moves or recolours writes that set in as the look's
   * own — opening the panel never does (see `origin`).
   */
  const setStops = useCallback((stops: ILookStop[]) => {
    setDraft((current) => withLookStops(current, stops));
  }, []);

  /**
   * A flat figure's one colour. Any gradient the draft holds stays beside it,
   * for when the look is a gradient again (`recolourDraftLook`).
   */
  const setFlatColour = useCallback((colour: string) => {
    setDraft((current) => ({ ...current, colours: [colour] }));
  }, []);

  const followWindow = useCallback(() => {
    setDraft((current) => withLookStops(current, []));
  }, []);

  const { tuning, style } = draft;
  const isDiscrete = isDiscreteGraphStyle(style);
  // Pieces and Gap are different questions — see `hasGraphGap`.
  const canGap = hasGraphGap(style);
  // And whether it glows at all — see `canGraphGlow`.
  const canGlow = canGraphGlow(style);
  // What else the form reads (`lookSettings.ts`). A row for a setting the
  // form ignores is left out rather than greyed: a dead control invites "why
  // can I not have that?", and the answer is the drawing's, not the user's.
  const settings = lookSettingsOf(style);
  const isFilled = settings.drawnAs && tuning.filled;
  const showsFill = settings.drawnAs ? isFilled : settings.fill;
  const showsWeight = settings.drawnAs ? !isFilled : settings.weight;
  const showsTexture = printsLookTexture(style, tuning.filled);
  const fallbackName = t(`graph.styleName.${style}` as TranslationKey);
  const isFull = isCustomLookListFull();
  // A style of FluidEQ's that is not as it ships, saved so or only here.
  const hasEdit = useStyleEdits()[style] !== undefined;
  // A Store pack's look that is not as it came, saved so or only here.
  const hasPackEdit = useStoreLookEdits()[lookId] !== undefined;
  const canRestore = pack
    ? hasPackEdit || draft !== pack
    : !isOwn && (hasEdit || draft.palette !== 'auto' || !isOriginalLook(draft));
  /**
   * What the colours show: the draft's own, or the window's standing in for
   * "the ones already on screen". Only the first is ever saved.
   */
  const windowSet = useWindowColours();
  const followsWindow = draft.colours.length === 0;
  const shownColours = followsWindow
    ? seedLookColours(windowSet, draft.style, draft.palette)
    : draft.colours;

  const paletteHintKey = PALETTE_CHOICES.find(
    (choice) => choice.value === draft.palette,
  )?.hint;
  const paletteHint = paletteHintKey ? t(paletteHintKey) : '';

  const resolvedPalette = resolveGraphPalette(draft.style, draft.palette);
  const isFlat = resolvedPalette === 'signal';
  // The bar always runs left to right; under it, what its ends mean on the
  // graph — across the frequencies, or up from quiet to loud. Auto paints
  // each form its own way, so its ends mean nothing in particular.
  let axis: TLookGradientAxis;
  if (draft.palette === 'rainbow') {
    axis = 'frequency';
  } else if (draft.palette === 'level' || draft.palette === 'heat') {
    axis = 'loudness';
  }
  const windowStops = lookStopsFromColours(
    seedLookColours(windowSet, draft.style, draft.palette),
  );
  // Points saved before points existed are their evenly spaced colours.
  const ownStops = followsWindow
    ? undefined
    : (draft.stops ?? lookStopsFromColours(draft.colours));

  const handleSave = () => {
    if (pack) {
      saveStoreLookEdit(lookId, draft, pack);
    } else if (isOwn) {
      // A blank name is not an error — the placeholder has been showing what
      // it will be called all along, so saving simply takes that.
      saveCustomLook(
        lookToKeep({
          ...draft,
          name: normalizeLookName(draft.name) || fallbackName,
        }),
      );
    } else {
      saveStyleEdit(draft);
      setGraphPalette(draft.palette);
    }
    onClose();
  };

  /** A look of the member's own from what is on the graph, in the list. */
  const handleSaveCopy = () => {
    const typed = normalizeLookName(draft.name);
    const copy = lookToKeep({
      ...draft,
      id: createCustomLookId(),
      name: lookCopyName(typed || fallbackName, [
        fallbackName,
        ...getCustomLooks().map(({ name }) => name),
      ]),
    });
    saveCustomLook(copy);
    setGraphLook(copy.id);
    onClose();
  };

  /** The style as FluidEQ ships it, at once: on the graph and in the list. */
  const handleRestore = () => {
    if (pack) {
      clearStoreLookEdit(lookId);
      setDraft(pack);
      return;
    }
    clearStyleEdit(style);
    setDraft((current) => ({
      ...createDraftLook(style, 'auto', current.name),
      id: current.id,
    }));
    setGraphPalette('auto');
  };

  const handleDelete = () => {
    // Off the graph in the same press, rather than drawn through the
    // panel's exit: the look is gone, and the look the selection goes back
    // to (`graphStyle.ts`) is the next thing drawn.
    setLookDraft(null);
    deleteCustomLook(draft.id);
    onClose();
  };

  /**
   * The look as a file, through a blob and a link click.
   *
   * Not through the main process. Every other file this app opens is one it has
   * to find for itself — a preset directory, an impulse response, the APO
   * config — and needs a native dialog to do it. This is the browser's own
   * download of a few hundred bytes the renderer already has in hand, and
   * routing it through IPC would add a channel, a handler and a round trip to
   * something the platform does in three lines.
   */
  const handleExport = () => {
    const look = lookToKeep({
      ...draft,
      name: normalizeLookName(draft.name) || fallbackName,
    });
    const url = URL.createObjectURL(
      new Blob([serializeLookFile([look])], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = toLookFileName(look.name);
    link.click();
    // The blob is held alive by the URL until it is let go, and a session of
    // exporting would keep every one of them.
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File | undefined) => {
    if (!file) {
      return;
    }
    file
      .text()
      .then((text) => parseLookFile(text))
      .then((looks) => {
        if (!looks.length) {
          // Says nothing was found rather than nothing at all. The likeliest
          // reason is that this is not a look file, and silence reads as a bug.
          setImportError(t('look.error.emptyFile'));
          return false;
        }
        // Same id means the same look, so importing an updated copy replaces
        // it rather than leaving two entries nobody can tell apart.
        looks.forEach(saveCustomLook);
        setGraphLook(looks[0].id);
        onClose();
        return true;
      })
      .catch(() => setImportError(t('look.error.readFile')));
  };

  return (
    <div
      className={`look-designer${isClosing ? ' is-closing' : ''}`}
      role="dialog"
      aria-label={t('look.edit')}
    >
      <div className="look-designer__header">
        <h2>{t('look.edit')}</h2>
        <DialogClose
          className="look-designer__close"
          label={t('look.close')}
          hint={t('look.closeHint')}
          onClose={onClose}
        />
      </div>

      {/* The form is chosen with the picker in the header, not in here.

          There was a second form dropdown in this panel, which meant two
          controls for one decision sitting a few inches apart — and the one in
          the header is the better of the two anyway: it is searchable, it has
          arrows either side, and Space and the click on the plot already walk
          it. So the panel follows it instead. */}
      <p className="look-designer__pick">{t('look.pickForm')}</p>

      <div className="look-designer__body">
        <div className="look-designer__row">
          <span className="look-designer__caption">
            <span>{t('look.colourBy')}</span>
          </span>
          {/* Five pills do not fit the panel on one line; wrapped, the fifth
              takes a second row instead of squeezing the other four. */}
          <div
            className="look-designer__choice look-designer__choice--wrap"
            role="group"
            aria-label={t('look.colourBy')}
          >
            {PALETTE_CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                className={`look-designer__pill${
                  draft.palette === choice.value ? ' is-on' : ''
                }`}
                aria-pressed={draft.palette === choice.value}
                title={t(choice.hint)}
                onClick={() =>
                  // The member's gradient survives the change — see
                  // `recolourDraftLook` — and an untouched look goes on
                  // following the window's colours: seeding them here froze a
                  // look in the colours the window had that day.
                  setDraft((current) =>
                    recolourDraftLook(current, choice.value),
                  )
                }
              >
                {t(choice.label)}
              </button>
            ))}
          </div>
          <span className="look-designer__hint">{paletteHint}</span>
        </div>

        <div className="look-designer__row look-designer__row--colours">
          <span className="look-designer__caption">
            <span>{t('look.colours')}</span>
          </span>
          {isFlat ? (
            <LookFlatColour
              colour={shownColours[0] ?? windowPrimary()}
              onChange={setFlatColour}
            />
          ) : (
            <>
              <LookGradientChips
                windowStops={windowStops}
                stops={ownStops}
                onFollowWindow={followWindow}
                onPick={setStops}
              />
              <LookGradientBar
                stops={ownStops ?? windowStops}
                axis={axis}
                onChange={setStops}
              />
            </>
          )}
          {(followsWindow || !isFlat) && (
            <span className="look-designer__hint">
              {followsWindow
                ? t('look.coloursFollowWindow')
                : t('look.gradientHint')}
            </span>
          )}
        </div>

        {isDiscrete && (
          <SettingRow
            id="look-designer-columns"
            label={t('look.pieces')}
            value={String(tuning.columns)}
          >
            <SettingSlider
              id="look-designer-columns"
              min={MIN_GRAPH_COLUMNS}
              max={MAX_GRAPH_COLUMNS}
              value={tuning.columns}
              onChange={(columns) => tune({ columns })}
            />
          </SettingRow>
        )}

        {/* Beside Pieces because it is the other half of the same question:
            how many, and how much room each one gets. Only for the forms made
            of columns — a curve has nothing to leave a gap between. */}
        {canGap && (
          <SettingRow
            id="look-designer-gap"
            label={t('look.gap')}
            value={`${Math.round(tuning.gap * 100)}%`}
          >
            <SettingSlider
              id="look-designer-gap"
              min={MIN_BAR_GAP}
              max={MAX_BAR_GAP}
              step={0.05}
              value={tuning.gap}
              onChange={(gap) => tune({ gap })}
            />
          </SettingRow>
        )}

        <SettingRow
          id="look-designer-attack"
          label={t('look.attack')}
          value={`${tuning.attackMs} ms`}
        >
          <SettingSlider
            id="look-designer-attack"
            min={MIN_ATTACK_MS}
            max={MAX_ATTACK_MS}
            value={tuning.attackMs}
            onChange={(attackMs) =>
              // Raising the attack past the release would make the figure fall
              // faster than it rises, which reads as broken rather than as a
              // style. The release comes up with it instead of being clamped
              // silently at draw time.
              tune({
                attackMs,
                releaseMs: Math.max(attackMs, tuning.releaseMs),
              })
            }
          />
        </SettingRow>

        <SettingRow
          id="look-designer-release"
          label={t('look.release')}
          value={`${tuning.releaseMs} ms`}
          hint={t('look.releaseHint')}
        >
          <SettingSlider
            id="look-designer-release"
            // Never faster than the attack: a meter that drops quicker than it
            // climbs loses the peak before the eye it attracted gets there.
            min={Math.max(MIN_RELEASE_MS, tuning.attackMs)}
            max={MAX_RELEASE_MS}
            value={tuning.releaseMs}
            onChange={(releaseMs) => tune({ releaseMs })}
          />
        </SettingRow>

        {/* Hidden rather than disabled on the forms made of marks. A greyed
            pair of pills invites the question "why can I not have that?", and
            the answer — a hatch has no inside to paint — is a property of the
            drawing rather than of anything the user did. */}
        {settings.drawnAs ? (
          <div className="look-designer__row">
            <span className="look-designer__caption">
              <span>{t('look.drawnAs')}</span>
            </span>
            <div
              className="look-designer__choice"
              role="group"
              aria-label={t('look.drawnAs')}
            >
              <button
                type="button"
                className={`look-designer__pill${isFilled ? ' is-on' : ''}`}
                aria-pressed={isFilled}
                onClick={() => tune({ filled: true })}
              >
                {t('look.filled')}
              </button>
              <button
                type="button"
                className={`look-designer__pill${!isFilled ? ' is-on' : ''}`}
                aria-pressed={!isFilled}
                onClick={() => tune({ filled: false })}
              >
                {t('look.stroked')}
              </button>
            </div>
          </div>
        ) : null}

        {/* One of the two where the form has the choice above: a painted
            figure has no stroke to widen and a stroked one has nothing to set
            the opacity of. A form with no such choice shows each it reads. */}
        {showsFill && (
          <SettingRow
            id="look-designer-fill"
            label={t('look.fill')}
            value={`${Math.round(tuning.fillOpacity * 100)}%`}
          >
            <SettingSlider
              id="look-designer-fill"
              min={MIN_FILL_OPACITY}
              max={MAX_FILL_OPACITY}
              step={0.05}
              value={tuning.fillOpacity}
              onChange={(fillOpacity) => tune({ fillOpacity })}
            />
          </SettingRow>
        )}
        {showsWeight && (
          <SettingRow
            id="look-designer-width"
            label={t('look.weight')}
            value={`${tuning.strokeWidth} px`}
          >
            <SettingSlider
              id="look-designer-width"
              min={MIN_STROKE_WIDTH}
              max={MAX_STROKE_WIDTH}
              value={tuning.strokeWidth}
              onChange={(strokeWidth) => tune({ strokeWidth })}
            />
          </SettingRow>
        )}

        {/* Only where there is an inside to print on. A stroked figure has
            none, and the row would be a dead one — the same reason the
            filled/stroked pair above is hidden rather than greyed. */}
        {showsTexture ? (
          <LookTextureRow
            texture={tuning.texture}
            image={tuning.textureImage}
            fit={tuning.textureFit}
            pictureSize={tuning.textureSize}
            patternSize={tuning.patternSize}
            moves={tuning.textureMotion}
            onChange={tune}
          />
        ) : null}

        {/* How the figure is built up and how it answers the music: the
            body's rows only while there is a body to cut and light. */}
        <LookFinishRows
          tuning={tuning}
          showsBody={settings.finishBody && isFilled}
          showsMusic={settings.finishMusic}
          onChange={tune}
        />

        {/* One figure or two. Left above the line and right below it, which
            is the only way a hard-panned mix or a channel that has dropped
            out can be seen at all. */}
        {settings.channels && (
          <div className="look-designer__row">
            <span className="look-designer__caption">
              <span>{t('look.channels')}</span>
            </span>
            <div
              className="look-designer__choice"
              role="group"
              aria-label={t('look.channels')}
            >
              {GRAPH_CHANNELS.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  className={`look-designer__pill${
                    tuning.channels === choice ? ' is-on' : ''
                  }`}
                  aria-pressed={tuning.channels === choice}
                  onClick={() => tune({ channels: choice })}
                >
                  {t(`look.channels.${choice}` as TranslationKey)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Not over a theme's or the Store's own graph: the finer reading is
            the Analyzer FluidEQ comes with (Ivan, 2026-12-24). */}
        {settings.fineDetail && !pack && (
          <div className="look-designer__row look-designer__row--switch">
            <div className="look-designer__caption">
              <label htmlFor="look-designer-fine-detail">
                {t('look.fineDetail')}
              </label>
              <Switch
                id="look-designer-fine-detail"
                ariaLabel={t('look.fineDetail')}
                isOn={tuning.fineDetail}
                isDisabled={false}
                handleToggle={() => tune({ fineDetail: !tuning.fineDetail })}
              />
            </div>
            <span className="look-designer__hint">
              {t('look.fineDetailHint')}
            </span>
          </div>
        )}

        {/* The glow: the figure's own light, in any mode. It lived under the
            rainbow heading and was disabled outside the mode, which made it a
            dead slider on every ordinary look; the halo is the figure's own
            colour and has nothing to do with the hue sweep. */}
        {canGlow && (
          <SettingRow
            id="look-designer-glow"
            label={t('look.glow')}
            value={
              tuning.glow > 0
                ? `${Math.round(tuning.glow * 100)}%`
                : t('look.off')
            }
            hint={t('look.glowHint')}
          >
            <SettingSlider
              id="look-designer-glow"
              min={MIN_GLOW}
              max={MAX_GLOW}
              step={0.05}
              value={tuning.glow}
              onChange={(glow) => tune({ glow })}
            />
          </SettingRow>
        )}

        {/* The border rings the graph in the window's colours, always:
            it waited on Colourful mode, which has no switch any more. */}
        <div className="look-designer__row look-designer__row--switch">
          <div className="look-designer__caption">
            <label htmlFor="look-designer-border">
              {t('look.rainbowBorder')}
            </label>
            <Switch
              id="look-designer-border"
              ariaLabel={t('look.rainbowBorder')}
              isOn={tuning.border}
              isDisabled={false}
              handleToggle={() => tune({ border: !tuning.border })}
            />
          </div>
          <span className="look-designer__hint">
            {t('look.rainbowBorderHint')}
          </span>
        </div>

        {tuning.border && (
          <SettingRow
            id="look-designer-border-width"
            label={t('look.borderWeight')}
            value={`${tuning.borderWidth} px`}
          >
            <SettingSlider
              id="look-designer-border-width"
              min={MIN_BORDER_WIDTH}
              max={MAX_BORDER_WIDTH}
              value={tuning.borderWidth}
              onChange={(borderWidth) => tune({ borderWidth })}
            />
          </SettingRow>
        )}

        {/* One switch, where there used to be five rows.
            "Lit peaks", "Fill peaks", "Peak position", "Mark" — eighteen
            marks to choose between — and "Lit peak weight" were a panel of
            decoration inside a measuring instrument, and Ivan cut them
            (2026-09-23): "no need all that crap, only what makes sense".
            A peak hold is the one that does make sense, so it stays as a
            yes or no and wears the form's own mark. The fields behind the
            other four remain in the tuning so every saved look still
            loads and still draws exactly as it did. */}
        {settings.litPeaks && (
          <div className="look-designer__row look-designer__row--switch">
            <div className="look-designer__caption">
              <label htmlFor="look-designer-accents">
                {t('look.litPeaks')}
              </label>
              <Switch
                id="look-designer-accents"
                ariaLabel={t('look.litPeaks')}
                isOn={tuning.accents}
                isDisabled={false}
                handleToggle={() => tune({ accents: !tuning.accents })}
              />
            </div>
          </div>
        )}

        {/* The label is the row, so the field it names is inside it. A
            pack's look keeps the pack's name and makes no copy to name. */}
        {!pack && (
          <label className="look-designer__row" htmlFor="look-designer-name">
            <span className="look-designer__caption">
              {/* A style keeps FluidEQ's own name; what is typed names a
                copy of it. */}
              <span>{t(isOwn ? 'look.name' : 'look.copyName')}</span>
            </span>
            <input
              id="look-designer-name"
              className="look-designer__name"
              type="text"
              value={draft.name}
              maxLength={MAX_LOOK_NAME_LENGTH}
              placeholder={fallbackName}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </label>
        )}
      </div>

      {importError && (
        <p className="look-designer__error" role="status">
          {importError}
        </p>
      )}

      {/* One line (Ivan, 2026-12-14: "wtf is all this make one nice bottom
          line with icons"): the tools as squares at the left, each with a
          title and an accessible name; what becomes of the look at the right,
          Save as copy quiet and Save loud, each with its glyph. Save as copy
          keeps its word where the panel is wide and is a square where it is
          not; Save always says its word, the one key with a consequence. */}
      <div className="look-designer__footer">
        <div className="look-designer__tools">
          {!isOwn && (
            <button
              type="button"
              className="look-designer__icon"
              onClick={handleRestore}
              disabled={!canRestore}
              aria-label={t('look.restore')}
              title={t('look.restoreHint')}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2v3h3" />
              </svg>
            </button>
          )}
          {isOwn && (
            <button
              type="button"
              className="look-designer__icon"
              onClick={() => tune(getDefaultTuning(style))}
              aria-label={t('look.resetAll')}
              title={t('look.resetAllHint')}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2v3h-3" />
              </svg>
            </button>
          )}
          {/* A pack is the Store's: no file of it, and nothing read over it. */}
          {!pack && (
            <>
              <button
                type="button"
                className="look-designer__icon"
                onClick={handleExport}
                aria-label={t('look.export')}
                title={t('look.exportHint')}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M8 10V2M5 5l3-3 3 3M3 11v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2" />
                </svg>
              </button>
              <label
                className="look-designer__icon"
                htmlFor="look-designer-import"
                title={t('look.import')}
              >
                <svg viewBox="0 0 16 16" aria-hidden>
                  <path d="M8 2v8M5 7l3 3 3-3M3 11v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2" />
                </svg>
                <input
                  id="look-designer-import"
                  type="file"
                  accept="application/json,.json"
                  aria-label={t('look.import')}
                  onChange={(event) => {
                    const [file] = Array.from(event.target.files ?? []);
                    // Cleared, or choosing the same file twice in a row does nothing
                    // the second time: the value has not changed, so no event fires.
                    // eslint-disable-next-line no-param-reassign
                    event.target.value = '';
                    handleImport(file);
                  }}
                />
              </label>
            </>
          )}
          {isOwn && (
            <button
              type="button"
              className="look-designer__icon look-designer__icon--danger"
              onClick={handleDelete}
              aria-label={t('look.delete')}
              title={t('look.delete')}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M3 4h10M6.5 4V2.5h3V4M4.5 4l.5 9h6l.5-9M6.5 6.5v4M9.5 6.5v4" />
              </svg>
            </button>
          )}
        </div>
        <div className="look-designer__commit">
          {!pack && (
            <button
              type="button"
              className="button small subtle look-designer__copy"
              onClick={handleSaveCopy}
              disabled={isFull}
              title={t(isFull ? 'look.full' : 'look.saveCopyHint')}
            >
              <svg viewBox="0 0 16 16" fill="none" aria-hidden>
                <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                <path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" />
              </svg>
              <span className="look-designer__word">{t('look.saveCopy')}</span>
            </button>
          )}
          <button
            type="button"
            className="button small look-designer__save"
            onClick={handleSave}
            title={t('look.saveHint')}
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
            {t('look.save')}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * The editor on the look selected, whichever that is: the picker, the arrows
 * and Space go on walking the looks while it is open, and each is edited as
 * itself. It used to carry one draft from form to form, colours and all,
 * which a Save that changes the style would have written over every style
 * somebody only walked past.
 *
 * Not on the panel's way out. A Delete, a copy or an Import moves the
 * selection as it closes the panel, and followed, the leaving panel opened
 * on the look the selection went to and drew it as a draft for the length of
 * the exit. Reopened mid-exit, it follows again.
 */
const LookDesigner = ({ onClose, isClosing = false }: ILookDesignerProps) => {
  const selectedLookId = useSelectedLookId();
  const [lookId, setLookId] = useState(selectedLookId);
  if (!isClosing && lookId !== selectedLookId) {
    setLookId(selectedLookId);
  }
  return (
    <LookEditor
      key={lookId}
      lookId={lookId}
      onClose={onClose}
      isClosing={isClosing}
    />
  );
};

export default LookDesigner;
