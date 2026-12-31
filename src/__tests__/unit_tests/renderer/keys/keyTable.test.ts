/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import type { TranslationKey } from 'common/i18n';
import { KEY_PLACES, type TCombo } from 'renderer/keys/keyTable';

/**
 * The table of keys says what the app answers, no more and no less.
 *
 * It is a list beside the handlers, not the handlers themselves, so it could
 * drift from them in silence: a key taken away and still listed, a new one
 * nobody added. Two things can be read off the sources without guessing, and
 * both are held here: every letter, digit or F key a handler compares an
 * event with, and every file that reads Ctrl or ⌘ off one. The arrows, Enter
 * and Escape are not: half the app's menus walk with them, and which of those
 * is worth a line is a choice, made in the table.
 */

const RENDERER = path.resolve(__dirname, '../../../../renderer');

/** Where each row's keys are answered, from `src/renderer`. */
const ANSWERED_IN: Partial<Record<TranslationKey, readonly string[]>> = {
  'keys.graph.contents': ['graph/FrequencyResponseChart.tsx'],
  'keys.graph.contentsBack': ['graph/FrequencyResponseChart.tsx'],
  'keys.graph.next': ['graph/FrequencyResponseChart.tsx'],
  'keys.graph.previous': ['graph/FrequencyResponseChart.tsx'],
  'keys.graph.fullscreen': [
    'graph/FrequencyResponseChart.tsx',
    'shell/useShellFullScreen.ts',
    'graph/Chart.tsx',
  ],
  'keys.graph.grid': ['graph/FrequencyResponseChart.tsx'],
  'keys.graph.direction': ['graph/FrequencyResponseChart.tsx'],
  'keys.graph.turn': ['graph/sceneInteraction.ts'],
  'keys.graph.zoom': ['graph/sceneInteraction.ts'],
  'keys.bands.all': ['graph/FrequencyResponseChart.tsx'],
  'keys.bands.toggle': [
    'graph/EditablePoint.tsx',
    'components/FrequencyBand.tsx',
  ],
  'keys.bands.box': ['graph/Chart.tsx', 'eq/useEqPageActions.ts'],
  'keys.bands.gain': ['graph/EditablePoint.tsx', 'widgets/rangeKeyValue.ts'],
  'keys.bands.quality': ['widgets/useCtrlWheel.ts'],
  'keys.bands.bell': ['graph/EditablePoint.tsx'],
  'keys.bands.zero': ['components/FrequencyBand.tsx'],
  'keys.bands.settings': ['eq/bandPopover.ts'],
  'keys.bands.step': ['eq/EqBandEditor.tsx'],
  'keys.bands.none': ['eq/useEqPageBands.ts'],
  'keys.all.list': ['keys/keysListKeys.ts'],
  'keys.all.guide': ['help/HelpMenu.tsx'],
  'keys.all.close': ['utils/useModalKeys.ts'],
  // Main reads these before the page does (`main/menu.ts`), by this rule.
  'keys.all.zoom': ['../common/readingZoom.ts'],
  'keys.all.zoomReset': ['../common/readingZoom.ts'],
  'keys.all.menu': ['help/HelpMenu.tsx', 'components/ActionsMenu.tsx'],
  // Held system-wide by main, and picked by its owner.
  'keys.all.engine': [],
  'keys.all.reading': ['reading/useReadingKeys.ts'],
  'keys.all.barStyle': ['WaveformVisualizer.tsx', 'graph/OutputLevelMeter.tsx'],
  'keys.all.favourite': ['shell/wavePreset/presetMenuKeys.ts'],
  'keys.dials.step': ['widgets/dialGesture.ts'],
  'keys.dials.ten': ['widgets/dialGesture.ts'],
  'keys.dials.ends': ['widgets/dialGesture.ts'],
  'keys.dials.fine': ['widgets/dialGesture.ts'],
  'keys.dials.home': [
    'widgets/dialGesture.ts',
    'widgets/steppedDialGesture.ts',
  ],
  'keys.room.pick': ['dsp/DspRoomDevice.tsx', 'dsp/DspRoomGraph.tsx'],
  'keys.room.pair': ['dsp/DspRoomDevice.tsx', 'dsp/DspRoomGraph.tsx'],
  'keys.room.alone': ['dsp/DspRoomDevice.tsx', 'dsp/DspRoomGraph.tsx'],
  'keys.library.play': ['library/LibraryListView.tsx'],
  'keys.library.toggle': ['library/LibraryTrackRow.tsx'],
  'keys.library.range': ['library/LibraryTrackRow.tsx'],
  'keys.library.edit': [
    'library/LibraryListView.tsx',
    'library/LibraryDetailHeader.tsx',
  ],
  'keys.library.fix': [
    'library/LibraryListView.tsx',
    'library/LibraryDetailHeader.tsx',
  ],
  'keys.library.menu': ['library/LibraryListView.tsx'],
  'keys.library.covers': ['library/useCoverFlowGestures.ts'],
  'keys.library.folder': ['library/LibraryFolderTree.tsx'],
  'keys.library.cell': ['library/tags/LibraryTagSheet.tsx'],
  'keys.library.copyAbove': ['library/tags/LibraryTagSheet.tsx'],
  'keys.library.save': [
    'library/tags/LibraryTagSetEditor.tsx',
    'library/tags/LibraryTagSongPanel.tsx',
  ],
  'keys.library.song': ['library/tags/LibraryTagSongPanel.tsx'],
  'keys.library.seek': ['library/player/LibraryVideoStage.tsx'],
  'keys.library.seekFar': ['library/player/LibraryVideoStage.tsx'],
  'keys.karaoke.play': ['karaoke/useKaraokeWorkspacePlaylist.ts'],
  'keys.karaoke.seek': ['karaoke/useKaraokeWorkspacePlaylist.ts'],
  'keys.karaoke.start': ['karaoke/useKaraokeWorkspacePlaylist.ts'],
  'keys.karaoke.line': ['karaoke/KaraokeLyrics.tsx'],
  'keys.karaoke.sing': ['karaoke/KaraokeLyrics.tsx'],
  'keys.maker.play': ['karaoke/useSpaceTogglesPlayback.ts'],
  'keys.maker.line': ['karaoke/useMakerLineCapture.ts'],
  'keys.maker.copy': ['karaoke/useMakerNoteEditing.ts'],
  'keys.maker.delete': ['karaoke/useMakerNoteEditing.ts'],
  'keys.maker.attach': ['karaoke/useMakerCanvasPointer.ts'],
  'keys.maker.zoomTime': ['karaoke/useMakerCanvasPointer.ts'],
  'keys.maker.pitch': ['karaoke/useMakerCanvasPointer.ts'],
  'keys.maker.zoomPitch': ['karaoke/useMakerCanvasPointer.ts'],
  'keys.maker.markLine': ['karaoke/useMakerLineCapture.ts'],
  'keys.maker.markWord': ['karaoke/useMakerLineCapture.ts'],
  'keys.maker.markSeek': ['karaoke/useMakerLineCapture.ts'],
  'keys.maker.markUndo': ['karaoke/useMakerLineCapture.ts'],
  'keys.studio.grid': ['studio/StudioStageControls.tsx'],
  'keys.studio.pane': ['studio/useFullscreenPanes.ts'],
  'keys.studio.chat': ['studio/useFullscreenPanes.ts'],
  'keys.studio.zoom': ['studio/useStageZoom.ts', 'studio/usePictureZoom.ts'],
  'keys.studio.move': ['studio/useSpaceHeld.ts'],
  'keys.studio.save': ['studio/StudioCodeEditor.tsx'],
  'keys.studio.undo': ['studio/StudioCodeEditor.tsx'],
  'keys.studio.send': ['studio/chat/StudioChatComposer.tsx'],
  'keys.studio.newLine': ['studio/chat/StudioChatComposer.tsx'],
  'keys.studio.textSize': ['studio/chat/useChatZoomWheel.ts'],
  'keys.studio.picture': [
    'studio/StudioPictureLightbox.tsx',
    'studio/chat/StudioChatPictureViewer.tsx',
  ],
  'keys.studio.pictureZoom': ['studio/usePictureZoom.ts'],
  'keys.studio.pictureCopy': ['studio/StudioPictureCopyButton.tsx'],
  'keys.studio.sketchUndo': ['studio/chat/StudioChatSketch.tsx'],
  'keys.amp.grid': ['player/useGridKey.ts'],
  'keys.amp.home': [
    'player/PlayerFader.tsx',
    'player/AmpDeviceFader.tsx',
    'player/PlayerPunch.tsx',
  ],
  'keys.plus.scene': ['plus/SceneSteps.tsx'],
  'keys.plus.look': ['dress/DressStage.tsx'],
  'keys.plus.send': ['forum/MarkdownEditor.tsx'],
};

/** Files that read Ctrl or ⌘ and answer nothing with it, and why. */
const READS_AND_ANSWERS_NOTHING: Record<string, string> = {
  'device/DeviceDrags.tsx': 'the Room’s drag of one speaker alone, as Shift',
  'dsp/useDspEqWidth.tsx': 'leaves a key held with another alone',
  'graph/BandWidthGrips.tsx': 'leaves a key held with another alone',
  'graph/LookPicker.tsx': 'tells typing from a shortcut',
  'index.tsx': 'refuses the browser’s own zoom',
  'keys/useKeysList.ts': 'the list itself, which only asks',
  'studio/animations/StudioAnimationModal.tsx':
    'leaves a key held with another alone',
};

const read = (file: string) =>
  fs.readFileSync(path.resolve(RENDERER, file), 'utf8');

const sources = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const at = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return sources(at);
    }
    return /\.tsx?$/.test(entry.name) ? [at] : [];
  });

interface IReads {
  /** Letters, digits and F keys it compares an event's key with. */
  keys: ReadonlySet<string>;
  readsCtrl: boolean;
}

/**
 * `shortcutLetter(event)`, `event.key`, `event.code`, or a word that holds
 * one of them.
 */
const IS_KEY =
  /^shortcutLetter\(\w+\)$|(^|\.)(key|code|shortcut)(\.toLowerCase\(\))?$/;
const COMPARES: readonly ts.SyntaxKind[] = [
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
];
/** A letter read off the event itself, which only some alphabets type. */
const READS_LETTER_BARE = /\.key(\.toLowerCase\(\)| [!=]== '[a-z]')/i;
const TYPES_ONE = /^([a-z0-9]|F\d{1,2}|(Key|Digit)[A-Z0-9])$/i;

const keysRead = (name: string, text: string): IReads => {
  const keys = new Set<string>();
  let readsCtrl = false;
  const visit = (node: ts.Node) => {
    if (
      ts.isPropertyAccessExpression(node) &&
      ['ctrlKey', 'metaKey'].includes(node.name.text)
    ) {
      readsCtrl = true;
    }
    if (
      ts.isBinaryExpression(node) &&
      COMPARES.includes(node.operatorToken.kind) &&
      ts.isStringLiteral(node.right) &&
      TYPES_ONE.test(node.right.text) &&
      IS_KEY.test(node.left.getText())
    ) {
      keys.add(node.right.text.replace(/^(Key|Digit)/, '').toLowerCase());
    }
    ts.forEachChild(node, visit);
  };
  visit(
    ts.createSourceFile(
      name,
      text,
      ts.ScriptTarget.ES2022,
      true,
      name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    ),
  );
  return { keys, readsCtrl };
};

const files = new Map(
  sources(RENDERER).map((file) => [
    path.relative(RENDERER, file).split(path.sep).join('/'),
    keysRead(file, fs.readFileSync(file, 'utf8')),
  ]),
);

const rows = KEY_PLACES.flatMap((place) => place.rows);
const pressOf = (combo: TCombo) => combo.split('+').slice(-1)[0];

/** What the source of a handler says for a key the table names by a word. */
const IN_SOURCE: Record<string, RegExp> = {
  space: /'Space'|' '/,
  enter: /'Enter'|\bEnter:/,
  tab: /'Tab'|\bTab:/,
  escape: /'Escape'/,
  backspace: /'Backspace'/,
  delete: /'Delete'/,
  home: /'Home'|\bHome:/,
  end: /'End'|\bEnd:/,
  pageUp: /\bPageUp\b/,
  pageDown: /\bPageDown\b/,
  up: /\bArrowUp\b/,
  down: /\bArrowDown\b/,
  left: /\bArrowLeft\b/,
  right: /\bArrowRight\b/,
  f1: /'F1'/,
  f10: /'F10'/,
  plus: /'\+'/,
  minus: /'-'/,
  '0': /'0'/,
  click: /ctrlKey|shiftKey|isShiftDown/,
  doubleClick: /onDoubleClick/,
  drag: /onPointer|'pointerdown'|useSpaceHeld|[Bb]ox/,
  wheel: /[Ww]heel/,
};

describe('the table of keys', () => {
  it('says each row once, and says for each which file answers it', () => {
    const says = rows.map(({ say }) => say);
    expect(new Set(says).size).toBe(says.length);
    expect(Object.keys(ANSWERED_IN).sort()).toEqual([...says].sort());
  });

  it.each(rows.map(({ say, combos }) => [say, combos] as const))(
    '%s: its keys are in the files that answer it',
    (say, combos) => {
      const answered = ANSWERED_IN[say] ?? [];
      const text = answered.map(read).join('\n');
      combos.forEach((combo) => {
        const press = pressOf(combo);
        const said = IN_SOURCE[press] ?? new RegExp(`'${press}'`);
        expect([combo, said.test(text)]).toEqual([combo, true]);
      });
    },
  );

  it('names every letter, digit and F key that a file answers', () => {
    const named = new Map<string, Set<string>>();
    rows.forEach(({ say, combos }) =>
      (ANSWERED_IN[say] ?? []).forEach((file) => {
        const keys = named.get(file) ?? new Set<string>();
        combos.forEach((combo) => keys.add(pressOf(combo)));
        named.set(file, keys);
      }),
    );
    const unnamed = Array.from(files).flatMap(([file, { keys }]) =>
      Array.from(keys)
        .filter((key) => !named.get(file)?.has(key))
        .map((key) => `${file}: ${key}`),
    );
    // Ctrl+S and Ctrl+W are kept from the browser there, and answered on the
    // graph.
    expect(unnamed).toEqual([
      'shell/useShellFullScreen.ts: s',
      'shell/useShellFullScreen.ts: w',
    ]);
    // The control: the scan does find them, in every shape a handler uses.
    expect(files.get('graph/FrequencyResponseChart.tsx')?.keys).toEqual(
      new Set(['a', 's', 'f', 'w', 'g', 'i']),
    );
    [
      "if (shortcutLetter(event) === 'q') { go(); }",
      "if (shortcutLetter(event) !== 'q') { return; }",
      "const key = shortcutLetter(event); if (key === 'q') { go(); }",
      "if (event.key.toLowerCase() === 'q') { go(); }",
    ].forEach((text) =>
      expect([text, ...keysRead('new.ts', text).keys]).toEqual([text, 'q']),
    );
  });

  // Ctrl+W is `ц` with Russian active: a letter compared with `event.key`
  // is a shortcut that keyboards of other alphabets cannot press.
  it('has every letter read by `shortcutLetter`, which knows other alphabets', () => {
    expect(
      Array.from(files.keys()).filter((file) =>
        READS_LETTER_BARE.test(read(file)),
      ),
    ).toEqual(['utils/shortcutLetter.ts']);
    // The control: the two ways a handler used to do it.
    expect("event.key.toLowerCase() === 'w'").toMatch(READS_LETTER_BARE);
    expect("event.key === 'w'").toMatch(READS_LETTER_BARE);
    expect("event.key === 'Enter'").not.toMatch(READS_LETTER_BARE);
  });

  it('knows what every file that reads Ctrl or ⌘ does with it', () => {
    const known = new Set([
      ...Object.values(ANSWERED_IN).flat(),
      ...Object.keys(READS_AND_ANSWERS_NOTHING),
    ]);
    const reading = Array.from(files)
      .filter(([, { readsCtrl }]) => readsCtrl)
      .map(([file]) => file);
    expect(reading.filter((file) => !known.has(file))).toEqual([]);
    // And no excuse is kept for a file that stopped reading it.
    expect(
      Object.keys(READS_AND_ANSWERS_NOTHING).filter(
        (file) => !reading.includes(file),
      ),
    ).toEqual([]);
  });
});
