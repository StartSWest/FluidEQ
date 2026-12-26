/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * EVERY STYLESHEET THE WINDOW HAS, IN THE ORDER THE CASCADE READS THEM.
 *
 * Imported first by `index.tsx`, ahead of everything else, so this list and
 * nothing else decides the order: a production build writes the sheets into
 * `style.css` in the order they are first reached, and development injects a
 * `<style>` for each in the order its module first runs — both of which are
 * this list now. A component importing its own sheet as well is harmless: by
 * then the sheet has already been placed.
 *
 * It exists because most pages are fetched on demand (`workspacePages.ts`).
 * Reached only through a page, a sheet would travel in that page's chunk and
 * arrive after everything else — last in the cascade, where it wins every tie
 * it used to lose. Rules of equal weight here settle a lot of those ties
 * (`Rainbow.scss` beating `App.scss` without `!important` is one written down),
 * so a page opened second would have drawn the rest of the window differently
 * from a page opened first. Held here, every rule has its place from the
 * start. A production build reads the ones only a page can use when that page
 * arrives, each still in this place (`.erb/configs/webpack.pageStyles.ts`).
 *
 * The order is the one the window was built with on 2026-09-25, when the
 * sheets were still reached through the pages: the production `style.css`
 * came out byte for byte the same with this list as without it. A new sheet
 * goes where it should cascade — next to the sheets whose rules it answers —
 * and `stylesheetCascade.test.ts` fails for one that is imported anywhere in
 * the renderer and missing here.
 */
import './ConfigInspector.scss';
import './RichPick.scss';
import './Games.scss';
import './GamingShare.scss';
import './GamingShareActions.scss';
import './App.scss';
// The cover full screen changes behind, and the transitions it holds.
import './WindowRefit.scss';
import './Rainbow.scss';
// The header's logo and name ("Signal"): over `.brand-mark`, and with
// Rainbow mode's own turn for them.
import './SignalBrand.scss';
// The titlebar's camera, and the picture in its dialog.
import './CaptureKey.scss';
import './BandMenu.scss';
import './ArrowButton.scss';
import './NumberInput.scss';
import './RangeInput.scss';
import './Slider.scss';
import './FrequencyBand.scss';
import './MainContent.scss';
// The same row over a theme's drawing of it, over all four of these.
import './EqDeviceRow.scss';
// The EQ page's tabs under its graph, over the page's own rules.
import './EqLayers.scss';
// The same tabs on the graph's card under every other page.
import './GraphCard.scss';
import './MultiSelect.scss';
import './Spinner.scss';
import './Button.scss';
import './Dropdown.scss';
import './List.scss';
import './TextInput.scss';
// A box's Paste button, over the button's own sizes.
import './PasteButton.scss';
import './Knob.scss';
import './Switch.scss';
import './GenreNotes.scss';
import './VoicingQuickPick.scss';
import './ActiveLayers.scss';
import './LatencyReadout.scss';
import './GameModeSwitch.scss';
import './EngineStrip.scss';
import './TitleRate.scss';
import './SongEqBadge.scss';
import './SongSoundChip.scss';
import './NowPlayingBar.scss';
import './EqAutoPanel.scss';
import './EqAutoSounds.scss';
import './AnimatedHeight.scss';
// A page's left rail (`StudioRail`), ahead of the pages that host one, so a
// page's own rules for its rail win the ties.
import './StudioRail.scss';
import './Dsp.scss';
// A theme's device over any page, and its hands over the controls' own sizes.
import './DeviceBoard.scss';
import './CrossfadeDevice.scss';
// The one plate under the equaliser's and the rack's pages, after the
// column's cards (`App.scss`), the tab rows (`EqLayers.scss`,
// `GraphCard.scss`) and the rack's page, whose faces it takes over.
import './DevicePlate.scss';
// The Gaming Lab's frame and rail (`GamingLabFrame`), after the rail and the
// rack it borrows, so its page's rules stand over theirs.
import './GamingLab.scss';
// A game's page while its sound is off, after the Lab's own rules.
import './GamingSoundSheet.scss';
// The Mic tab, after the rack it borrows, as the Gaming Lab is: its frame and
// header, then its rack (delay, rail rows), then its cards' live parts.
import './Mic.scss';
import './MicRack.scss';
import './MicCards.scss';
import './EqModeSelect.scss';
import './BandLayoutMenu.scss';
import './BandLabels.scss';
import './RestartAudioDialog.scss';
import './SupportPet.scss';
import './MemoryTrace.scss';
import './Support.scss';
import './SupportNote.scss';
import './ShareFluidEq.scss';
import './SponsorLink.scss';
import './ProfileNameForm.scss';
import './SceneHands.scss';
import './ScenePreview.scss';
import './SceneBand.scss';
import './PlusTerms.scss';
import './AccountForms.scss';
import './SignOutConfirm.scss';
import './About.scss';
import './Account.scss';
import './AccountProfile.scss';
import './PlusToastStack.scss';
import './Review.scss';
import './Gallery.scss';
// The 3D label on a gallery card and a scene's stage, and its tip of keys.
import './SceneMove.scss';
import './PlusWelcome.scss';
import './CreditCoin.scss';
import './CoinCelebration.scss';
import './AccountWelcome.scss';
import './VisualizersSignedOutOffer.scss';
import './VisualizersSignedOut.scss';
import './Studio.scss';
import './StudioVersionLine.scss';
import './StudioControls.scss';
import './SceneChoice.scss';
import './Lighting.scss';
import './StudioCode.scss';
import './LiveFigure.scss';
import './ThemeWindowsFigure.scss';
import './StudioMeters.scss';
import './StudioDialogs.scss';
import './StudioStage.scss';
import './StudioStageLight.scss';
import './StudioUltraWideFrame.scss';
import './StudioPublish.scss';
import './StudioPublishNote.scss';
import './StudioPublishCovers.scss';
import './StudioPublishSize.scss';
import './StudioPublishShapes.scss';
import './StudioPublishGrid.scss';
import './StudioPictures.scss';
import './StudioPictureLightbox.scss';
import './StudioPictureCopy.scss';
import './StudioAnimations.scss';
import './StudioAnimationImport.scss';
import './StudioAsk.scss';
import './PaneResizer.scss';
import './ColumnResizer.scss';
import './StudioMaker.scss';
import './StudioWork.scss';
import './StudioStarter.scss';
import './StudioChat.scss';
import './StudioChatReply.scss';
import './StudioChatComposer.scss';
import './StudioChatPop.scss';
import './StudioChatAdd.scss';
import './StudioIdeaBoard.scss';
import './StudioChatAsk.scss';
import './StudioChatPast.scss';
import './StudioChatSketch.scss';
import './StudioChatAccounts.scss';
// Tune with AI: the Studio's chat on the DSP page, over the Studio chat's
// own rules.
import './SoundPins.scss';
import './SoundCard.scss';
import './SoundChat.scss';
// The tabs of the records being tuned at once, over the chat they switch.
import './SoundTuningTabs.scss';
// Use your own AI in the same pane, after the chat whose classes it reuses.
import './SoundAgent.scss';
import './SoundAgentHowTo.scss';
import './SmartEq.scss';
// The Studio's full screen: the stage, the work and the chat it lays over
// one another, after every sheet whose rules it answers.
import './StudioFullscreen.scss';
import './CommunityRail.scss';
import './Community.scss';
import './VisualsNews.scss';
import './PlusRail.scss';
import './ReadingSize.scss';
import './ForumLoading.scss';
import './Forum.scss';
import './ForumList.scss';
import './ForumThread.scss';
import './ForumPost.scss';
import './ForumProse.scss';
import './ForumComposer.scss';
import './Processes.scss';
import './Modal.scss';
import './BugReport.scss';
import './AudioTroubleshooter.scss';
import './SideBar.scss';
// After the side bar they answer: Punch's dial under Auto normalize, then the
// small-screen sizes, which take room back from both.
import './SideBarPunch.scss';
import './SideBarSmallScreen.scss';
import './VideoBrowser.scss';
// Online Media's search field, its rail (after `StudioRail.scss`, whose rows
// it draws) and its notices over the page.
import './VideoSearch.scss';
import './VideoRail.scss';
import './VideoNotices.scss';
import './LibraryStageArt.scss';
import './LibraryFolderArt.scss';
import './LibraryCoverFlow.scss';
import './Library.scss';
import './LibraryPlaceBar.scss';
import './LibrarySections.scss';
import './Karaoke.scss';
import './LookDesigner.scss';
import './GraphSceneRemove.scss';
import './LookPicker.scss';
// The grips of a menu its reader sizes: the look picker's window and the
// Studio's project picker (`ResizableMenu.tsx`).
import './ResizableMenu.scss';
import './GraphTheme.scss';
// The curves' names in the plot's corner, over the strip's own button rule.
import './GraphCornerLegend.scss';
// The graph's looks as a gallery, over the strip the legend hangs from.
import './GraphGallery.scss';
// Every page's options row (`ViewBar`): the graph's strip, the Karaoke's,
// the films' in full screen. After the sheets that place each of them.
import './ViewBar.scss';
// The ear tags on a band's handle and strip, over the graph's own rules.
import './EqChannels.scss';
import './PresetsBar.scss';
import './SidebarSection.scss';
import './AutoEQ.scss';
import './EqCurveChart.scss';
import './ImportEarsPick.scss';
import './AutoEQPanel.scss';
import './MyCurves.scss';
import './MyCurveRow.scss';
// The same lists on a theme's device, over the page's own rows and fields.
import './HeadsetDevice.scss';
import './MyCurveAdd.scss';
import './DeviceProfiles.scss';
import './OutputEditButton.scss';
import './BatteryLevel.scss';
import './ExtraOutputs.scss';
import './DriverPicker.scss';
import './WaveformVisualizer.scss';
// The playing preset's plate over the titlebar's wave, and its card: over
// the meter's own rules and the pick's.
import './WavePreset.scss';
// Its panel's search, rows and stars, after the panel they live in.
import './WavePresetSearch.scss';
import './Convolution.scss';
import './LabelledKnob.scss';
import './DspRoom.scss';
// The Room's recorded rooms: their dialog, and the drawing its menu shares.
import './RecordedRooms.scss';
import './LanguagePicker.scss';
import './ActionsMenu.scss';
// The menu's Features column, after the menu it sits in.
import './FeaturesSection.scss';
import './SongEqNotice.scss';
import './PlusTermsNotice.scss';
import './SceneReviewNotice.scss';
import './MemberNotice.scss';
import './StarterWelcome.scss';
// The first launch's Features step, beside the other first-run welcome.
import './FeaturesWelcome.scss';
import './SceneReviewMark.scss';
import './ProfileRecoveredNotice.scss';
import './SceneAnnouncement.scss';
import './MandatoryUpdate.scss';
import './DisclaimerGate.scss';
import './SuspensionScreen.scss';
import './WhatsNew.scss';
import './AppNews.scss';
import './FeatureTour.scss';
import './HelpGuide.scss';
// The list of keys, opened from the same menu in the same kind of dialog.
import './KeysList.scss';
import './PlayerIcon.scss';
import './ToneKnob.scss';
// Tilt's two directions beside its dial, on the EQ page and in the amp.
import './ToneTiltEnds.scss';
import './WindowModeSwitch.scss';
import './MiniPlayer.scss';
// The song's wave behind its line, over the Library bar's slider and the
// Compact player's, both above.
import './SeekWave.scss';
// The curves over the amp's top panel while its sound is tuned.
import './PlayerTuneCurves.scss';
import './RemoteAudio.scss';
import './RemoteAudioGroup.scss';
import './Euphoria.scss';
// A scene's window colours: under the Window colours menu and on the Tune tab.
import './SceneWindowColours.scss';
// The small window painted in them, under the swatches.
import './WindowColoursPreview.scss';
// FluidEQ's colour picker, opened from those swatches.
import './ColourPickerPopover.scss';
import './SceneAmbient.scss';
// What a scene throws from the hand, over its picture and under the app's
// glass: beside the window's own scene layers, before the Backdrop's.
import './ScenePointerLayer.scss';
import './SceneColumn.scss';
import './EngineTroubleNotice.scss';
import './EngineUpdateNotice.scss';
// A new look's notice (its pictures, several looks in one), before the stack
// that places it.
import './NewLookNotice.scss';
// What joined Plus, in the same corner, and the box for its emails.
import './PlusNewsNotice.scss';
import './NewsMailCheck.scss';
// The stack every notice above is drawn in, after the sheets of the notices
// it places.
import './NoticeDock.scss';
import './AudioEngineDialog.scss';
import './EngineKeyDialog.scss';
// Every dialog's frame and the small frame for questions and notices, after
// every sheet that sizes or places one: it reached the window through the
// dialogs' own imports, after this whole list, and every dialog was built
// and checked against it winning a tie. A dialog's own rule that has to win
// is written against the frame's class as well.
import './DialogFrame.scss';
// The Output card's own-effects switch and its spatial sound line. Each
// reached the window only through its component, which placed it after
// every sheet above; listed here at that same place, so no tie changes.
import './OutputOwnEffects.scss';
import './OutputSpatialSound.scss';
// Where desktop backgrounds went (FluidWallpapers): the graph menu's line,
// the gallery's card and the notice for the one who used them, over the
// menu, the gallery and the dialog frame they sit in.
import './FluidWallpapersPointers.scss';
// The sliders' handles and the knobs a listener picks (the menu's Controls),
// the Store's among them: over the sliders, the amp's faders, the knobs and
// the switches they draw on, so last.
import './SliderCaps.scss';
import './ControlsPack.scss';
import './ControlsArt.scss';
// What a worn window theme gives the shell, after every sheet of the shell
// and the plate, whose ties both have to win: its side columns' own
// surfaces, then the frame that makes the columns three panes between the
// window's two rails. `ThemeSides.scss` reached the window only through
// `App.tsx`, after this whole list; it is listed where that put it.
import './ThemeSides.scss';
import './ThemeFrame.scss';
import './ThemeSurfaceInk.scss';
// The frame a theme makes of the window's title bar, transport bar, tabs and
// name, after the frame of panes whose rails it dresses.
import './ThemeRails.scss';
// The theme's mark on the rack's choices and switches, after the switch, the
// segments and the stage's own sheets, whose faces it replaces.
import './ThemeDspControls.scss';
// The theme's dress for every control in the window: only variables, which
// the faces read (`_dress.scss`), so its place settles no tie.
import './ThemeControls.scss';
// What is lit, in the plate's metal: over the marks' dress, so after it.
import './ThemeLit.scss';
// The theme's own numbers, titles and places' icons, over the sheets that
// set each of them.
import './ThemeHand.scss';
// The corners and scrollbars a theme's panes take (`ThemeScrollCorners.scss`),
// over the frame's panes and the window's own scrollbars. It reached the
// window only through `App.tsx`, after this whole list; it is listed here,
// after every theme sheet, where that put it.
import './ThemeScrollCorners.scss';
// The frame a theme gives what floats: menus, tips, dialogs, notices
// (`ThemeFloats.scss`). Only variables, which the surfaces' mixins read, so
// its place settles no tie.
import './ThemeFloats.scss';
// The app's own pages as plain software, where no theme draws them
// (`_plainScope.scss`): over every sheet of theirs, so after them all.
import './PlainFinish.scss';
// What a theme draws whole outside the pages: the left column with the title
// bar's wave, and the graph's line and nodes, over what the app draws there.
import './FrontDevices.scss';
import './BandWidthGrips.scss';
import './GraphEqDevice.scss';
// The whole window on a theme's sheet, over every face the sheets above gave
// the bars and the panes, and the controls in its line: after all of them.
import './ThemeSheet.scss';
import './SheetPanels.scss';
import './SheetDraughtsman.scss';
import './WindowDrawing.scss';
// The meter in the room under the sound panel's cards, where no theme draws.
import './StereoFieldMeter.scss';
// After the window's own sheets: the tooltip layer is installed by
// `index.tsx` once the whole tree is imported, and its bubble floats over
// every surface. The crash screen stays last of all.
import './Tooltip.scss';
import './ErrorBoundary.scss';
