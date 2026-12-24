/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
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

enum ChannelEnum {
  HEALTH_CHECK = 'healthCheck',
  SET_WINDOW_SIZE = 'setWindowSize',
  GET_STATE = 'getState',
  GET_ENABLE = 'getEnable',
  SET_ENABLE = 'setEnable',
  SET_AUTO_PREAMP = 'setAutoPreAmp',
  /**
   * What the capture has heard, handed to the writer that owns the preamp.
   *
   * The renderer is a sensor on this channel and nothing more: it sends the
   * measured spectrum and the supervisor's trim, never a preamp. Sending a
   * finished number would make it the second writer of a value the config
   * writer derives, which is the arrangement this file's preamp channels were
   * split out to end.
   */
  SET_SMART_HEADROOM_MEASUREMENT = 'setSmartHeadroomMeasurement',
  SET_GRAPH_VIEW = 'setGraphView',
  GET_PREAMP = 'getPreAmp',
  SET_PREAMP = 'setPreAmp',
  GET_FILTER_GAIN = 'getFilterGain',
  SET_FILTER_GAIN = 'setFilterGain',
  GET_FILTER_FREQUENCY = 'getFilterFrequency',
  SET_FILTER_FREQUENCY = 'setFilterFrequency',
  GET_FILTER_QUALITY = 'getFilterQuality',
  SET_FILTER_QUALITY = 'setFilterQuality',
  GET_FILTER_TYPE = 'getFilterType',
  SET_FILTER_TYPE = 'setFilterType',
  /**
   * Several bands, one write.
   *
   * The four setters above each end in a full flush: an installation check, a
   * config rewrite behind a five-attempt retry, and a preset save. That is the
   * right cost for one band. Editing a selection of ten paid it ten times over
   * for a single knob turn, which is slow enough that the requests outlive the
   * ten-second reply timeout and the edit reports itself as a failure.
   */
  SET_FILTER_VALUES = 'setFilterValues',
  /**
   * Start or stop a Chromium memory-infra recording.
   *
   * Development only — the handler refuses in a packaged build, and the
   * control that sends it is not rendered there either.
   */
  TOGGLE_MEMORY_TRACE = 'toggleMemoryTrace',
  GET_FILTER_COUNT = 'getFilterCount',
  GET_BAND_DESIGNS = 'getBandDesigns',
  SAVE_BAND_DESIGN = 'saveBandDesign',
  APPLY_BAND_DESIGN = 'applyBandDesign',
  DELETE_BAND_DESIGN = 'deleteBandDesign',
  ADD_FILTER = 'addFilter',
  REMOVE_FILTER = 'removeFilter',
  LOAD_PRESET = 'loadPreset',
  /**
   * Write the current sound into the profile of this name, whatever is in it.
   *
   * Separate from CREATE_PRESET because the two want opposite things from a
   * name that already exists: an update must land on it, a create must never
   * land on it. One channel deciding for itself is what made Update mint
   * "Untitled profile 1 2" instead of saving into "Untitled profile 1".
   */
  SAVE_PRESET = 'savePreset',
  /**
   * Make a new profile from the current sound and reply with its name.
   *
   * The name is numbered here rather than in the renderer: the folder on disk
   * is the only thing that knows what this output already holds, and a
   * renderer list that has not caught up would otherwise pick a name that
   * exists and write over somebody's tuning.
   */
  CREATE_PRESET = 'createPreset',
  DELETE_PRESET = 'deletePreset',
  RENAME_PRESET = 'renamePreset',
  GET_PRESET_FILE_LIST = 'getPresetFileList',
  RESTORE_PRESET_BASELINE = 'restorePresetBaseline',
  GET_PRESET_BASELINE_NAMES = 'getPresetBaselineNames',
  // One call, not two: the index carries each product's curves with it, so a
  // separate per-product curve channel would only be re-sending what the
  // renderer already had.
  GET_OPRA_PRODUCT_LIST = 'getOpraProductList',
  // One id in, one display name out. The layer chip needs a name for whatever
  // is applied and has no business pulling two megabytes of index across the
  // bridge to find it.
  GET_OPRA_LABEL = 'getOpraLabel',
  // Every curve of one product as the text My curves keeps, read without
  // applying any: what the measurement list draws beside each entry, what
  // "Save to My curves" keeps, and how the picker knows a curve is the one
  // already playing whichever tab applied it.
  GET_OPRA_CURVES = 'getOpraCurves',
  LOAD_OPRA_PRESET = 'loadOpraPreset',
  GET_CONVOLUTION_CATALOG = 'getConvolutionCatalog',
  DOWNLOAD_CONVOLUTION = 'downloadConvolution',
  CLEAR_CONVOLUTION = 'clearConvolution',
  // Both open a native file picker in the main process and return a short
  // description of what was applied, so the renderer never handles a path.
  IMPORT_EQ_FILE = 'importEqFile',
  IMPORT_EQ_TEXT = 'importEqText',
  // DSP presets out through native Save As dialogs. The renderer sends the
  // serialised preset, never a filesystem path; main validates the payload and
  // owns both the chosen destination and the write.
  EXPORT_EQ_PRESET = 'exportEqPreset',
  EXPORT_DSP_PRESET = 'exportDspPreset',
  // My curves out: the whole list through Save As, or one .txt a curve
  // into a folder (`main/ipc/curveExport.ts`).
  EXPORT_CURVE_LIST = 'exportCurveList',
  EXPORT_CURVE_FOLDER = 'exportCurveFolder',
  GET_MY_CURVES = 'getMyCurves',
  SET_MY_CURVES = 'setMyCurves',
  // Recorded rooms a listener brought (`main/ipc/ownRooms.ts`).
  GET_OWN_ROOMS = 'getOwnRooms',
  PICK_OWN_ROOM = 'pickOwnRoom',
  KEEP_OWN_ROOM = 'keepOwnRoom',
  REMOVE_OWN_ROOM = 'removeOwnRoom',
  // The listener's own presets, a curve and a rack each, kept whole in
  // `user-presets.json` (`main/ipc/userPresets.ts`).
  GET_USER_PRESETS = 'getUserPresets',
  SET_USER_PRESETS = 'setUserPresets',
  // A game's own sound on the playing output, and the music sound back once
  // the game is over (`main/ipc/gameSound.ts`); the listener's Gaming
  // profiles beside them.
  GAME_SOUND_STATE = 'gameSoundState',
  GAME_SOUND_TUNED = 'gameSoundTuned',
  GAME_SOUND_COPY = 'gameSoundCopy',
  GAME_SOUND_LOAD = 'gameSoundLoad',
  GAME_SOUND_UNLOAD = 'gameSoundUnload',
  GAME_SOUND_RESET = 'gameSoundReset',
  GAME_SOUND_DELETE = 'gameSoundDelete',
  GAMING_PROFILES = 'gamingProfiles',
  GAMING_PROFILE_SAVE = 'gamingProfileSave',
  GAMING_PROFILE_UPDATE = 'gamingProfileUpdate',
  GAMING_PROFILE_RENAME = 'gamingProfileRename',
  GAMING_PROFILE_DELETE = 'gamingProfileDelete',
  GAMING_PROFILE_CODE = 'gamingProfileCode',
  GAMING_PROFILE_ADD = 'gamingProfileAdd',
  GAMING_PROFILE_EXPORT = 'gamingProfileExport',
  GAMING_PROFILE_MARK = 'gamingProfileMark',
  GAME_SOUND_TRY = 'gameSoundTry',
  GAME_SOUND_TRY_STOP = 'gameSoundTryStop',
  GAME_SOUND_TRY_KEEP = 'gameSoundTryKeep',
  IMPORT_CONVOLUTION_FILE = 'importConvolutionFile',
  CHECK_OPRA_UPDATE = 'checkOpraUpdate',
  UPDATE_OPRA_DATABASE = 'updateOpraDatabase',
  CLEAR_GAINS = 'clearGains',
  SET_FIXED_BAND = 'setFixedBand',
  SET_VOICING = 'setVoicing',
  SET_DRIVER = 'setDriver',
  SET_HEADPHONE = 'setHeadphone',
  // The measured correction, stored as its own layer. An empty payload removes
  // it; nothing here ever touches the user's bands.
  SET_SMART_EQ = 'setSmartEq',
  // A step of the correction coming in while a song is measured: heard at
  // once, and kept only by the SET_SMART_EQ that lands the curve.
  PLAY_SMART_EQ_STEP = 'playSmartEqStep',
  // What this output remembers about a song. Read on every settled track, so
  // it is a lookup and not a snapshot of the whole store.
  LOOKUP_SONG_EQ = 'lookupSongEq',
  // Written the moment two minutes have been listened to, so the song survives
  // the app being killed mid-track. Does not count a play.
  CHECKPOINT_SONG_EQ = 'checkpointSongEq',
  // Written when the song ends. Counts the play.
  COMMIT_SONG_EQ = 'commitSongEq',
  FORGET_SONG_EQ = 'forgetSongEq',
  // Auto EQ's song and album sounds — a preset, Tone and bands — for every
  // output (`songSoundMemory.ts`). Looked up on every settled track: the
  // song's own and its album's.
  LOOKUP_SONG_SOUND = 'lookupSongSound',
  // Filed at "Save for this song" or Save changes: what plays, or a saved EQ
  // the song then follows.
  SAVE_SONG_SOUND = 'saveSongSound',
  FORGET_SONG_SOUND = 'forgetSongSound',
  // Library songs given a sound of their own, or have theirs forgotten, one
  // or a selection at once.
  PICK_LIBRARY_SONG_SOUNDS = 'pickLibrarySongSounds',
  // An album's sound set or taken away, in the Library.
  SET_ALBUM_SOUND = 'setAlbumSound',
  // What the Library and Manage show: which Library songs and albums have a
  // sound, and how many of other players' songs do.
  GET_SONG_SOUND_INDEX = 'getSongSoundIndex',
  // The Library's track ids, for the songs kept before Auto EQ to be known
  // by them (`nameLibrarySongSounds`).
  NAME_LIBRARY_SONG_SOUNDS = 'nameLibrarySongSounds',
  // Manage's "Forget all", for one world: the Library's or other players'.
  FORGET_SONG_SOUNDS_OF = 'forgetSongSoundsOf',
  // Auto EQ's saved EQs (`savedEq.ts`): saved under a name (replying with the
  // name used, numbered on a clash), updated with what plays, renamed, and
  // deleted, which leaves every song and album on it its sound as its own.
  SAVE_EQ = 'saveEq',
  UPDATE_EQ = 'updateEq',
  RENAME_EQ = 'renameEq',
  DELETE_EQ = 'deleteEq',
  // Main to the window: what is kept changed, so whatever shows it asks again
  // and a playing song is looked up again.
  SONG_SOUNDS_CHANGED = 'songSoundsChanged',
  // Put a song's sound on: lent for the song, or the listener's own handed
  // back (`songSoundLoan.ts`).
  APPLY_SONG_SOUND = 'applySongSound',
  // End a loan with what plays: it is the listener's own from here.
  KEEP_SONG_SOUND = 'keepSongSound',
  // A window that starts lending nothing: put back what a loan took, if one
  // is held from before it reloaded.
  RETURN_SONG_SOUND = 'returnSongSound',
  // Switch a layer out of the config without disturbing a single one of its
  // settings — the A/B switch on each chip. Takes a feature name and whether it
  // should be off, and moves nothing else.
  SET_LAYER_BYPASS = 'setLayerBypass',
  SET_EQ_DOUBLE = 'setEqDouble',
  SET_EQ_MODE = 'setEqMode',
  GET_CURVE_COMPARISON = 'getCurveComparison',
  SET_CURVE_COMPARISON = 'setCurveComparison',
  GET_TREBLE_DESIGN = 'getTrebleDesign',
  SET_TREBLE_DESIGN = 'setTrebleDesign',
  SET_EQ_SHAPE = 'setEqShape',
  SET_EQ_CUT = 'setEqCut',
  SET_TONE = 'setTone',
  SET_PUNCH = 'setPunch',
  RESET_EQ_MODE = 'resetEqMode',
  // Clearing a reference clears the bands it wrote, because applying one wrote
  // them. The layers stacked after them are untouched: none of them came from
  // the reference and none of them stop being true without it.
  CLEAR_HEADSET = 'clearHeadset',
  // The Equalizer APO config as it stands on disk: every device, the files it
  // includes, and what each of them holds. Read rather than rebuilt, because
  // the question it answers is what APO has actually got.
  GET_APO_CONFIG_TREE = 'getApoConfigTree',
  // Write one config file back. Only files FluidEQ generated, only inside the
  // config directory, and only ever the one named — see the handler.
  WRITE_APO_CONFIG_FILE = 'writeApoConfigFile',
  // One output's whole chain, out to a file and back in again. The profile
  // travels rather than the generated files — see common/chainBundle for why.
  EXPORT_DEVICE_CHAIN = 'exportDeviceChain',
  IMPORT_DEVICE_CHAIN = 'importDeviceChain',
  GET_AUDIO_DEVICES = 'getAudioDevices',
  // Main to the window only: the output list main read because Windows said
  // the outputs moved (`outputWatch.ts`), after main has followed it. Shaped
  // as GET_AUDIO_DEVICES' reply, a failure included, so the window takes it
  // exactly as it takes an answer it asked for.
  AUDIO_DEVICES_CHANGED = 'audioDevicesChanged',
  SET_DEFAULT_AUDIO_DEVICE = 'setDefaultAudioDevice',
  READ_OUTPUT_FORMAT = 'readOutputFormat',
  SET_OUTPUT_SEVEN_ONE = 'setOutputSevenOne',
  RESTORE_OUTPUT_FORMAT = 'restoreOutputFormat',
  READ_ROOM_HEAD = 'readRoomHead',
  ACTIVATE_AUDIO_DEVICE_PROFILE = 'activateAudioDeviceProfile',
  GET_DEVICE_PROFILE_SETTINGS = 'getDeviceProfileSettings',
  ASSIGN_DEVICE_PROFILE = 'assignDeviceProfile',
  REMOVE_DEVICE_PROFILE = 'removeDeviceProfile',
  // Runs the Equalizer APO installer that ships inside ours. Nobody is sent to
  // a website to find one.
  INSTALL_EQUALIZER_APO = 'installEqualizerApo',
  // Which engine is chosen, which are installed, and which outputs the FluidEQ
  // Engine is attached to. One read, because the two probes behind it are a
  // registry round trip and a helper process — asking them separately would
  // pay for both twice on every render of the dialog.
  GET_AUDIO_ENGINE_STATUS = 'getAudioEngineStatus',
  // Switch engines. Never a plain preference write: the engine being left has
  // to be neutralised first, or both of them process the same output.
  SET_AUDIO_ENGINE = 'setAudioEngine',
  INSTALL_FLUID_ENGINE = 'installFluidEngine',
  // This app's engine in place of the one installed, which an app update
  // never replaces. Keeps every output as it is; answered like "Restart
  // Windows audio", because that is how it ends.
  UPDATE_FLUID_ENGINE = 'updateFluidEngine',
  // Sound went past the engine on one output and the engine wrote nothing:
  // main puts right what it can — the install, or the slot the engine is
  // registered in, one rung at a time — and answers like a restart.
  REPAIR_FLUID_ENGINE_OUTPUT = 'repairFluidEngineOutput',
  // One output on or off the engine, by endpoint GUID. Attaching is what the
  // "not enabled for this output" notice offers under the FluidEQ Engine, in
  // place of Equalizer APO's Device Selector.
  ATTACH_FLUID_ENGINE = 'attachFluidEngine',
  DETACH_FLUID_ENGINE = 'detachFluidEngine',
  // A microphone's own effects (its maker's processing) taken off so only
  // the FluidEQ Engine processes it, and put back exactly
  // (`own_effects.h` in the setup helper). One Windows prompt each way.
  SUSPEND_MIC_OWN_EFFECTS = 'suspendMicOwnEffects',
  RESTORE_MIC_OWN_EFFECTS = 'restoreMicOwnEffects',
  // The same for an output: a headset's or a sound card's own effects (THX,
  // Nahimic, the maker's software) off so only the FluidEQ Engine processes
  // it, and back exactly (`output_effects.h`). Pressed on the Output card.
  SUSPEND_OUTPUT_OWN_EFFECTS = 'suspendOutputOwnEffects',
  RESTORE_OUTPUT_OWN_EFFECTS = 'restoreOutputOwnEffects',
  // Each microphone's own sound (`micSound.ts`): read them all, set one
  // mic's (saved, and written to that mic's rack file under the FluidEQ
  // Engine), and remember which mic the Mic tab shows. A mic goes on and off
  // the engine through ATTACH/DETACH_FLUID_ENGINE like an output.
  GET_MIC_SOUND = 'getMicSound',
  SET_MIC_SOUND = 'setMicSound',
  SELECT_MIC = 'selectMic',
  // Whether Windows' "Audio enhancements" are on for one mic: off, Windows
  // loads no effect there and the engine never runs on it.
  GET_MIC_EFFECTS = 'getMicEffects',
  // What Windows itself does with one mic, beside its registered effects:
  // default places, Bluetooth call mode, boost, the apps recording it
  // (`common/micFacts.ts`). Read only.
  GET_MIC_FACTS = 'getMicFacts',
  // Windows' microphone for apps and for calls (`common/windowsMic.ts`); the
  // set makes one mic Windows' microphone for every role.
  GET_WINDOWS_MIC = 'getWindowsMic',
  SET_WINDOWS_MIC = 'setWindowsMic',
  // The DSP rack, system-wide. The renderer already builds this array for the
  // Library player's host; under the FluidEQ Engine the same array is written
  // beside the config so the DLL runs the rack on every output.
  SET_SYSTEM_DSP_CHAIN = 'setSystemDspChain',
  // Everything a bug report needs, already redacted. Gathered in main because
  // the logs and the registry are not reachable from the renderer.
  GATHER_BUG_REPORT = 'gatherBugReport',
  // The report's private route: its email, handed to the mail app. A channel
  // of its own because the window's link handler opens only the web, and main
  // opens this one only when it is addressed to this build's support address.
  OPEN_SUPPORT_EMAIL = 'openSupportEmail',
  // The built-in player's ad blocker. The window owns the switch and remembers
  // it; the main process holds the live value and pushes it to each player.
  SET_VIDEO_AD_BLOCK = 'setVideoAdBlock',
  // A link the player refused to follow, sent to the real browser instead —
  // only ever after the user pressed the button on the notice naming it.
  OPEN_VIDEO_LINK_EXTERNALLY = 'openVideoLinkExternally',
  // Sign out of every site in the player at once, and drop the cache with them.
  // The player's session persists so that logging in is worth doing, and this is
  // the other half of that bargain — see VIDEO_BROWSER_PARTITION.
  CLEAR_VIDEO_SESSION = 'clearVideoSession',
  // The window's own failures, written into the same log the bug reporter
  // reads. One way only, and no reply — the caller is error handling, and
  // error handling that can itself fail is not error handling.
  LOG_ERROR = 'logError',
  LOG_INFO = 'logInfo',
  // What is on screen, for the performance log (`main/ipc/performance.ts`):
  // the page and the graph's look. One way, no reply, like the two above.
  PERFORMANCE_CONTEXT = 'performanceContext',
  // The report the dialog just built left the machine (clipboard, mail app
  // or browser). Carries the moment its logs were gathered, which is where
  // the next report's logs begin. One way, no reply, like the two above.
  BUG_REPORT_DELIVERED = 'bugReportDelivered',
  RECOVER_WINDOW = 'recoverWindow',
  RECOVERY_STATUS = 'recoveryStatus',
}

export default ChannelEnum;
