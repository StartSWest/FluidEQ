/**
 * The Studio: where members make scenes with their own AI and watch them
 * live. The AI prompt itself is English in every language (see
 * `renderer/studio/aiPrompt.ts`); everything a member reads is here.
 *
 * The problem sentences are keyed by the rule's own code, so a refusal
 * reaches the member as the thing to change, with the line to change it on.
 */
const studio = {
  'studio.notes.failed': 'Could not save the project description. Try again.',
  'studio.stage.loading': 'Loading scene…',
  'studio.stage.updating': 'Updating…',
  'studio.stage.demoSong': 'Playing to the demo song',
  'studio.stage.music': 'With the music',
  'studio.stage.calm': 'Calm',
  'studio.picture.download': 'Save image',
  'studio.picture.downloaded': 'Image saved',
  'studio.picture.downloadFailed': 'Could not save the image.',
  'studio.picture.copy': 'Copy image',
  'studio.picture.copying': 'Copying…',
  'studio.picture.copied': 'Copied',
  'studio.picture.copyFailed': 'Could not copy',
  'studio.picture.separate': 'Separate images ({count})',
  'studio.picture.separateHint':
    'These are parts of one image. Saving them leaves the scene unchanged.',
  // Any picture on the card, opened large over the app.
  'studio.picture.view': 'View {name} larger',
  'studio.picture.previous': 'Previous image',
  'studio.picture.next': 'Next image',
  'studio.picture.position': '{index} of {count}',
  'studio.picture.all': 'All images',
  'studio.picture.close': 'Close',
  'studio.picture.zoomIn': 'Zoom in',
  'studio.picture.zoomOut': 'Zoom out',
  'studio.picture.fit': 'Fit',
  'studio.project.previous': 'Previous project',
  'studio.project.next': 'Next project',
  'studio.project.position': '{at} of {total}',
  'studio.project.positionNone': '– of {total}',
  'studio.title': 'Studio',
  'studio.description': 'Make scenes with your AI and watch them live',
  'studio.rail.blurb': 'Build your own scenes',

  'studio.maker.title': 'Make it with your AI',
  'studio.maker.describe': 'Describe your scene',
  'studio.maker.placeholder':
    'What it shows, and what moves with the beat, the bass or the treble. A photo of yours can come alive too.',
  'studio.maker.examples': 'Or start from one:',
  'studio.maker.openTitle': 'Open the project folder in your AI assistant',
  'studio.maker.openBody':
    'Any assistant that works on files: Claude, Cursor, Codex, Copilot. With a chat instead, save the files it gives you in this folder.',
  'studio.maker.openNoProject':
    'Start a project first: its folder is what your AI works in.',
  'studio.maker.copyPath': 'Copy path',
  'studio.maker.pathCopied': 'Path copied',
  'studio.maker.pathCopyFailed':
    'The clipboard is not available. The path is selected; press Ctrl+C.',
  'studio.maker.pasteTitle': 'Paste this prompt into it',
  'studio.maker.pasteBody':
    'It tells your AI how FluidEQ scenes are made, with your idea at the end. Every file it saves plays on the stage right away.',
  'studio.maker.copied': 'Copied',
  'studio.maker.showPrompt': 'See the prompt',
  'studio.maker.hidePrompt': 'Hide the prompt',

  'studio.action.copyPrompt': 'Copy AI prompt',
  'studio.action.showFolder': 'Show folder',
  'studio.action.addToLooks': 'Add to my looks',
  'studio.action.playOnGraph': 'Play on the graph',
  'studio.action.export': 'Export…',
  'studio.action.publish': 'Publish…',
  'studio.action.import': 'Open a scene file…',

  'studio.project.label': 'Project',
  'studio.project.group': 'Your projects',
  'studio.project.groupOfficial': 'FluidEQ scenes to look inside',
  'studio.project.groupMember': 'Members’ scenes to look inside',
  'studio.project.groupPinned': 'Pinned',
  'studio.pin.add': 'Pin to the top',
  'studio.pin.remove': 'Unpin',
  'studio.project.inspect': 'Look inside a FluidEQ scene…',
  'studio.project.none': 'Choose a project',
  'studio.project.empty': 'No project yet',
  'studio.project.add': 'Open a folder…',
  'studio.project.rescan': 'Find new projects',
  'studio.project.rescanning': 'Looking for new projects…',
  'studio.project.rescanNone': 'No new projects',
  'studio.project.rescanOne': '1 new project found',
  'studio.project.rescanMany': 'New projects found: {count}',
  'studio.project.rescanHint':
    'Look in your projects folder for scenes that are not on this list yet',
  'studio.project.published': 'Published',
  'studio.project.publishedHint':
    'This version is in the gallery for everyone, and nothing has changed since',
  'studio.project.inReview': 'In review',
  'studio.project.inReviewHint':
    'This version is waiting for review, and nothing has changed since',
  'studio.project.changed': 'Changed',
  'studio.project.changedHint':
    'Changed since the version in the gallery, and not published yet',
  'studio.project.aiWorking': 'AI working',
  'studio.project.aiReplied': 'AI replied',
  'studio.project.aiWorkingElsewhere': 'An AI is working on another scene',
  'studio.project.aiRepliedElsewhere': 'Another scene’s AI replied',
  'studio.project.aiWaiting': 'Waiting for you',
  'studio.project.aiWaitingElsewhere':
    'An AI is waiting for your OK on another scene',
  'studio.project.forget': 'Remove {name} from the list',
  'studio.project.new': 'New project…',
  'studio.project.forgetHint':
    'The folder and its files stay on your computer.',
  'studio.project.rename': 'Rename {name}…',
  'studio.rename.title': 'Rename project',
  'studio.rename.lead':
    'The scene and its folder both take the new name. FluidEQ lets go of its files while the folder is renamed, then opens the scene again.',
  'studio.rename.where': 'Folder',
  'studio.rename.save': 'Rename',
  'studio.rename.saving': 'Renaming…',
  'studio.rename.exists':
    'There is already a folder called {name} beside it. Choose another name.',
  'studio.rename.failed':
    'The folder could not be renamed. Close anything using its files, then try again.',

  'studio.new.title': 'New project',
  'studio.new.lead':
    'Give it a name. FluidEQ makes its folder, with a scene that already moves.',
  'studio.new.name': 'Name',
  'studio.new.placeholder': 'Northern lights',
  'studio.new.where': 'It goes in',
  'studio.new.change': 'Change…',
  'studio.new.create': 'Create project',
  'studio.new.creating': 'Creating…',
  'studio.new.cancel': 'Cancel',
  'studio.new.exists':
    'There is already a folder called {name} there. Choose another name.',
  'studio.new.invalid':
    'That name cannot be a folder name. Try letters and numbers.',
  'studio.new.failed':
    'The folder could not be made there. Choose another place with Change.',

  // Publishing to the Plus gallery. Asked with the terms' own points the
  // first time, then only the category and the picture.
  'studio.publish.videoUploading': 'Uploading preview…',
  'studio.publish.videoChanged':
    'The scene changed after recording. Open Publish to record the current version.',
  'studio.publish.videoUploadFailed':
    'The preview could not be attached. Open Publish and try again.',
  'studio.publish.videoTitle': 'Video preview',
  'studio.publish.videoOnSend':
    'Recorded when you send the scene: ten seconds of it moving to the demo song, at the time of day above, with no sound.',
  'studio.publish.videoStarting': 'Starting the recording…',
  'studio.publish.videoDone':
    'Recorded. It plays on the Preview video tab above.',
  'studio.publish.videoNotRecorded':
    'The preview video could not be recorded. Send the scene again to try once more.',
  'studio.publish.videoStopped': 'Stopped. Nothing was sent.',
  'studio.publish.timeOfDayFor':
    "The time of day your covers and the preview video are shot at, from night to full day. The app's own Daylight stays as it is.",
  'studio.publish.askNote':
    "There is no line on what's new yet. Do you want AI to write it?",
  'studio.publish.askNoteFirst':
    'This scene has no description yet. Do you want AI to write it?',
  'studio.publish.askNoteMine': "I'll write it",
  'studio.publish.videoPreparing': 'Preparing the scene for recording…',
  'studio.publish.videoRecording': 'Recording preview · {seconds} / 10 s',
  'studio.publish.videoPaused': "Paused while it's quiet · {seconds} / 10 s",
  'studio.publish.videoWaitingView':
    'The preview video is recorded in the Normal view.',
  'studio.publish.videoHeldView':
    'Paused in this view · {seconds} / 10 s. It carries on in the Normal view.',
  'studio.publish.videoEncoding': 'Finishing the video…',
  'studio.publish.videoChecking': 'Checking video playback…',
  'studio.publish.videoCancel': 'Cancel recording',
  'studio.publish.clipLocked':
    'This clip is being published. If publishing fails, you can record it again.',
  'studio.publish.videoPlay': 'Play scene preview',
  'studio.publish.viewChoice': 'What the frame shows',
  'studio.publish.viewLive': 'Live scene',
  'studio.publish.viewRecorded': 'Preview video',
  'studio.publish.videoWatermark': 'FluidEQ · Preview',

  'studio.publish.title': 'Publish {name}',
  'studio.publish.titleUpdate': 'Update {name} in the gallery',
  'studio.publish.version': 'Version {version}',
  'studio.publish.publishedVersion': 'In the gallery now: version {version}',
  'studio.publish.note': "What's new in this version",
  'studio.publish.notePlaceholder':
    'One line listeners will see, like: the peaks no longer get cut on wide panels',
  'studio.publish.capture': 'Capture this moment',
  'studio.publish.nightToDay': 'Night to day',
  'studio.publish.nightToDayHint':
    'The preview video runs from night to full day across its ten seconds. Off, it is shot at the time of day above.',
  'studio.publish.timeOfDay': 'Time of day',
  'studio.publish.capturing': 'Capturing…',
  'studio.publish.cover': 'Cover',
  'studio.publish.coverHint':
    'Capture the moment the scene looks its best. The cover with the tick is the one the gallery shows.',
  'studio.publish.auto': 'Auto',
  'studio.publish.shot': 'Cover {number}',
  'studio.publish.missed': 'That moment could not be captured. Try again.',
  'studio.publish.stageHeavy':
    'The scene is too heavy to play here. The covers below still work.',
  'studio.publish.stageUnavailable':
    'The scene cannot play here right now. The covers below still work.',
  'studio.publish.category': 'Categories',
  'studio.publish.categoryHint': 'Up to two. Its card shows the first.',
  'studio.publish.stillNeeded': 'Still needed:',
  'studio.publish.missing.name': 'your name and @handle, at the top',
  'studio.publish.missing.category': 'a category',
  'studio.publish.missing.size': 'a smaller scene',
  'studio.publish.missing.grid': 'a passed grid check',
  'studio.publish.missing.note': 'a line on what is new',
  'studio.publish.missing.noteFirst': 'a line about the scene',
  'studio.publish.missing.under': '{what}, under {section}',
  'studio.publish.writingButton': 'Writing the line…',
  'studio.publish.recordingButton': 'Recording the preview…',
  'studio.publish.gridButton': 'Checking the grid…',
  'studio.publish.needNote': 'Say what is new in this version first',
  'studio.publish.noteFirst': 'About this scene',
  'studio.publish.notePlaceholderFirst':
    'One line listeners will see, like: a lighthouse whose beam sweeps with the bass',
  'studio.publish.noteWritingFirst':
    'Your scene’s chat is writing what the scene is…',
  'studio.publish.needNoteFirst': 'Say what the scene is first',
  'studio.publish.noteUnreadable':
    'Your scene’s chat left a line FluidEQ can’t read. Type the line here, or ask the chat to write it again.',
  'studio.publish.noteYours': 'yours',
  'studio.publish.noteFallback': 'for any language left out',
  'studio.publish.noteFollows': 'follows your line when you send',
  'studio.publish.noteMore': '{count} more languages',
  'studio.publish.noteMoreWritten': '{count} more languages, all written',
  'studio.publish.noteMoreAsWritten': '{count} more languages, as written',
  'studio.publish.noteRowEmpty': 'Goes out as written',
  'studio.publish.noteTranslating': 'Translating into {count} languages…',
  'studio.publish.noteTranslatingHint': 'Your scene’s chat is writing them.',
  'studio.publish.noteNotTranslated':
    'Not translated: shown as written in every language.',
  'studio.publish.noteStopWaiting': 'Stop waiting',
  'studio.publish.shapeChoice': 'View to check',
  'studio.publish.shapeNormal': 'Normal',
  'studio.publish.shapeUltra': 'Ultra wide',
  'studio.publish.shapeAmp': 'Amp',
  'studio.publish.shapeHint':
    'Check it in every view before you send it. The covers and the preview video are the Normal view.',
  'studio.publish.coversNormal': 'Covers are caught in the Normal view',
  'studio.publish.noteWriting': 'Your scene’s chat is writing what is new…',
  'studio.publish.noteNeeded': 'Needed',
  'studio.publish.noteWriteAi': 'Write with AI',
  'studio.publish.point1':
    'Anyone signed in can see it in the Scenes gallery, watch it for a few seconds and get it with a credit. It plays free for you.',
  'studio.publish.point3':
    'You can unpublish it so nobody new can get it. Whoever already has it keeps it.',
  'studio.publish.point3Update':
    'Members who added it see Update, and keep the old version until they press it.',
  'studio.publish.read': 'Read the terms',
  'studio.publish.cancel': 'Cancel',
  'studio.publish.done': '{name} is in the gallery and playing on your graph.',
  'studio.publish.updated':
    'The gallery has the new version of {name}, and so does your graph.',
  'studio.publish.noPicture':
    'The picture could not be taken. Let the scene play, then try again.',
  'studio.publish.offline': 'Publishing needs a connection. Try again online.',
  'studio.publish.rateLimited':
    'That is a lot of publishing for one hour. Try again later.',
  'studio.publish.tooManyThisMonth':
    'You have sent as many scenes as a month allows. You can publish again next month.',
  'studio.publish.tooManyScenes':
    'You have {count} scenes in the gallery or waiting for review, the most one member can have. Unpublish one in Your scenes to publish a new one.',
  'studio.publish.signedOut': 'Sign in to publish your scene.',
  'studio.publish.size': 'Package size',
  'studio.publish.sizeOf': '{size} of {limit}',
  'studio.publish.sizeArtwork': 'Artwork',
  'studio.publish.sizeModels': '3D models',
  'studio.publish.sizeCode': 'Code and settings',
  'studio.publish.tooLarge':
    'This scene is over {limit}, the most a scene can be published at. Make its artwork smaller (fewer or smaller pictures), or ask your AI to slim it down.',
  'studio.publish.grid': 'Grid and scale',
  'studio.publish.gridChecking': 'Checking {done} of {total}',
  'studio.publish.gridPassed': 'On the grid',
  'studio.publish.gridFailed': 'Off the grid',
  'studio.publish.gridStopped': 'Stopped',
  'studio.publish.gridUnchecked': 'Not checked',
  'studio.publish.gridCheckingLine':
    'Each tone and each level is played to the scene and found on the graph and its dB scale: on every panel, at every span, looking closer and with the wave lowered.',
  'studio.publish.gridPassedLine':
    'Every tone lands on its line and every level on the dB scale: on every panel, at every span, looking closer and with the wave lowered.',
  'studio.publish.gridStoppedLine':
    'A graph scene is published once it has been checked.',
  'studio.publish.gridUncheckedLine':
    'This computer could not draw the check. The scene can be published without it.',
  'studio.publish.gridDark':
    'Nothing lights up where a tone plays. A graph scene draws the sound along the graph: the bass on the left, the treble on the right.',
  'studio.publish.gridShiftedUp':
    'Every tone lands {octaves} octaves to the right of its line, toward the treble.',
  'studio.publish.gridShiftedDown':
    'Every tone lands {octaves} octaves to the left of its line, toward the bass.',
  'studio.publish.gridStretchedWide':
    'The tones stand wider apart than the grid’s lines: the scene spreads the sound over more than the graph.',
  'studio.publish.gridStretchedNarrow':
    'The tones stand closer together than the grid’s lines: the scene squeezes the sound into less than the graph.',
  'studio.publish.gridUneven': 'Some tones land off their lines.',
  'studio.publish.gridCheckingHeights': 'Checking heights {done} of {total}',
  'studio.publish.gridHeightsFlat':
    'Nothing rises when the music plays. A graph scene draws each level up the dB scale beside the graph: 0 dB on its top line, −40 dB at its floor.',
  'studio.publish.gridHeightsLow':
    'Every level stands about {db} dB under its line on the dB scale beside the graph.',
  'studio.publish.gridHeightsHigh':
    'Every level stands about {db} dB over its line on the dB scale beside the graph.',
  'studio.publish.gridHeightsSquashed':
    'Loud and quiet music stand too close together: the scene rises only {percent} as far as the dB scale beside the graph.',
  'studio.publish.gridHeightsStill':
    'Loud and quiet music stand at the same height: the scene does not rise along the dB scale beside the graph.',
  'studio.publish.gridHeightsStretched':
    'Loud and quiet music stand too far apart: the scene rises {percent} as far as the dB scale beside the graph.',
  'studio.publish.gridHeightsUneven':
    'Some levels stand off their lines on the dB scale.',
  'studio.publish.gridFixHint':
    'The scene’s chat can run this same check and fix it. The check runs again by itself whenever the scene changes.',
  'studio.publish.gridOnGraph': 'EQ graph',
  'studio.publish.gridCloser': '{times}× closer at {hz}',
  'studio.publish.gridStop': 'Stop',
  'studio.publish.gridCheck': 'Check',
  'studio.publish.gridAgain': 'Check again',
  'studio.publish.gridAskChat': 'Ask the chat to fix it',
  'studio.publish.gridChatWorking': 'The chat is working…',
  'studio.publish.gridRequest':
    'Publishing is held: this graph scene is off the EQ grid or its dB scale. {problem} ({where}) Run check_grid, fix what it reports, and run check_grid again until it passes.',
  'studio.publish.failed': 'The scene could not be published. Try again.',
  'studio.publish.officialCopy':
    'Most of this scene is one of FluidEQ’s own. Take ideas from them, but make the scene your own before you publish it.',
  'studio.publish.outdated':
    'The terms have a newer version. Update FluidEQ to read it and publish.',
  'studio.publish.versionTaken':
    'This scene was published again a moment ago. Try once more and it will go out as the next version.',
  'studio.publish.packDiffers':
    'Nothing was published: the gallery read this scene differently from how it plays here. Update FluidEQ and publish again; if it happens again, send a bug report.',
  'studio.publish.takenDown':
    "FluidEQ took this scene down from the gallery, so it can't take a new version. It can only come back as it was, if FluidEQ restores it.",
  'studio.publish.deleted':
    "FluidEQ deleted this scene from the gallery for good, so it can't be published again.",
  'studio.publish.blockedAccount':
    'You can’t publish or export scenes until {date}.',
  'studio.publish.identityRequired':
    'Choose a display name and a handle first: the gallery shows your scenes under them. Set them in the Account panel that has just opened, then publish again.',
  'studio.publish.blockedScene':
    'You can’t publish or export this scene until {date}.',

  // The pictures a scene asks for: any photo for each, fitted by FluidEQ.
  'studio.picture.files': 'Pictures',
  'studio.picture.missing':
    'The scene uses pictures of yours, and the folder has none yet.',
  'studio.picture.hint':
    'Choose them below, in Pictures in the scene. Any photo works.',
  'studio.picture.title': 'Pictures in the scene',
  'studio.picture.lead':
    'The scene asks for these. Choose any photo for each and FluidEQ fits it in.',
  'studio.picture.pick': 'Choose a photo…',
  'studio.picture.replace': 'Change…',
  'studio.picture.empty': 'No photo yet',
  'studio.picture.size': '{width} × {height}',
  'studio.picture.unnamed': 'Picture {number}',
  'studio.picture.saving': 'Saving the picture…',
  'studio.picture.saved': 'Your picture is in the scene.',
  'studio.picture.noSlot': 'This scene does not use a picture.',
  'studio.picture.askTitle': 'Ask for one in the chat',
  'studio.picture.askExample':
    '“A photo of the night sky behind the stage.” The chat makes the picture, puts it in the scene, and it appears here, where you can change it for one of your own.',
  'studio.picture.badSlot':
    'pack.json asks for a picture FluidEQ cannot make. Ask your AI for a plain file name and a size up to 4096 × 2048.',
  'studio.picture.tooLarge':
    'That file is over 40 MB. Choose a smaller picture.',
  'studio.picture.unreadable':
    'FluidEQ could not read that picture. Try a JPG or PNG.',
  'studio.picture.failed':
    'The picture could not be saved in the project folder. Try again.',

  'studio.notice.copyFailed':
    'The clipboard is not available. The prompt is selected below; press Ctrl+C.',
  'studio.notice.added': '{name} is in your looks, under Made by you.',
  'studio.notice.updated':
    '{name} is updated in your looks, under Made by you.',
  'studio.notice.addFailed': 'This version can be added once it plays.',
  'studio.unfit.lead': 'This scene doesn’t play yet. {reason}',
  'studio.unfit.show': 'See the problems',
  'studio.unfit.noDaylight': 'It has no Daylight control.',
  'studio.unfit.missingFile': 'A file it needs is missing.',
  'studio.unfit.badJson': 'Its pack.json can’t be read.',
  'studio.unfit.world': 'Its 3D world can’t be built.',
  'studio.unfit.tooLarge': 'It’s larger than a scene can be.',
  'studio.unfit.compile': 'Its shader doesn’t compile.',
  'studio.unfit.heavy': 'It’s too heavy for this computer.',
  'studio.unfit.unavailable': 'This computer can’t draw it.',
  'studio.unfit.file': '{file} needs fixing.',
  'studio.notice.signedOut': 'Sign in to keep this scene in your looks.',
  'studio.notice.saveFailed':
    'This version couldn’t be saved to your looks. Try again.',
  'studio.notice.exported':
    '{file} is ready. Whoever you send it to can open it in FluidEQ.',

  // Asked once, before the first export: the scene is the member's, and
  // sending it lets other members play it. The full text is in the Plus terms.
  'studio.share.title': 'Share scenes you make',
  'studio.share.lead':
    'Your scenes stay yours. Exporting one lets other members open it, and they play it once they own it.',
  'studio.share.point1':
    'Anyone you give the file to plays it only once they own the scene, with a credit after it is published. They cannot sell it.',
  'studio.share.point3':
    'Comments are removed from the shader, and your display name goes with the scene.',
  'studio.share.read': 'Read the terms',
  'studio.share.cancel': 'Not now',
  'studio.share.agree': 'Agree and export',
  'studio.share.running': 'Exporting…',

  'studio.export.offline': 'Exporting needs a connection. Try again online.',
  'studio.export.rateLimited':
    'That is a lot of exports for one hour. Try again later.',
  'studio.export.refused':
    'FluidEQ could not accept this version. Fix what it shows and save.',
  'studio.export.signedOut': 'Sign in to export your scene.',
  'studio.export.failed': 'The scene could not be exported. Try again.',
  'studio.export.officialCopy':
    'Most of this scene is one of FluidEQ’s own. Take ideas from them, but make the scene your own before you export it.',
  'studio.inspect.title': 'A FluidEQ scene, to look inside',
  'studio.inspect.body':
    'See how it is made and take ideas for your own scenes. Try any change here you like; it can’t be added to your looks, published or exported.',
  'studio.inspect.locked':
    'This is a FluidEQ scene, opened to look inside. It can’t be added to your looks, published or exported.',
  'studio.memberCopy.title': '{maker}’s scene, to look inside',
  'studio.memberCopy.titleNoName': 'A member’s scene, to look inside',
  'studio.memberCopy.body':
    'Your own copy of version {version}, to read and try changes on. The scene in the gallery is never touched, and this copy can’t be added to your looks, published or exported.',
  'studio.export.banned': 'This account can no longer share scenes.',
  'studio.export.outdated':
    'The terms have a newer version. Update FluidEQ to read it and export.',

  'studio.import.done': '{name} by {author} is in your looks.',
  'studio.import.doneAnonymous': '{name} is in your looks.',
  'studio.import.own': '{name} is yours. It is back in your looks.',
  'studio.import.ownRestored':
    '{name} is yours. It is back in your looks, and open here to keep working on.',
  'studio.import.unreadable': 'That file is not a FluidEQ scene.',
  'studio.import.signedOut': 'Sign in to open a scene file.',
  'studio.new.signedOut': 'Sign in to start a project.',
  'studio.import.changed':
    'That file was changed after it was exported, so FluidEQ will not play it.',
  'studio.import.blocked': 'That scene is no longer available.',

  'studio.idea.line.label': 'Studio line',
  'studio.idea.line.text':
    "A spectrum analyser as fine as studio gear: one glowing line over the graph's real frequencies, each frequency over its own grid line, smooth and sharp however close I look. A soft fill under it breathes with the music, a dimmer second line lingers where the music just was, and it all reflects in a polished black studio desk. The line warms from blue in the bass to gold in the treble. In silence it rests low and calm. Sliders for glow, smoothness and tilt.",
  'studio.idea.columns.label': 'Glass columns',
  'studio.idea.columns.text':
    "A 3D row of glass columns on a mirror floor, one for each third of an octave, each standing exactly over its frequency on the graph's grid. They leap with the music and drop back quickly, while a bright peak above each one holds and floats down slowly. Their tops glow on loud notes, the floor reflects every column, and a deep blue hall fades into the dark behind them. In silence they rest as short glowing stubs. Sliders for glow, peak hold and colour.",
  'studio.idea.ridge.label': 'Aurora ridge',
  'studio.idea.ridge.text':
    "A night landscape whose mountain ridge is my spectrum: every peak of the skyline stands over its own frequency on the graph's grid, bass on the left and treble on the right, rising and settling with the music. An aurora above it ripples with the mids and the stars twinkle with the treble. On each big moment a wave of light runs along the ridge. In silence the ridge lies low under a still sky. Sliders for aurora, ridge height and stars.",
  'studio.idea.city.label': 'Neon city',
  'studio.idea.city.text':
    "A neon city at night after the rain. The skyline is my spectrum: each tower stands over its own frequency on the graph's grid, bass on the left and treble on the right, and rises with its part of the music. Windows flicker on with the mids, rooftop beacons blink on the beat, and the wet street mirrors it all. On each big moment a train crosses the bridge in front. In silence only the traffic crawls. Sliders for rain, windows and neon glow.",
  'studio.idea.sea.label': 'Deep sea',
  'studio.idea.sea.text':
    "Deep in the ocean at night. Across the seabed, a reef of glowing coral is my spectrum: each branch stands over its own frequency on the graph's grid and grows with its part of the music. A jellyfish pulses with the bass above the reef, plankton sparkles with the treble and light rays drift down with the mids. On each big moment a whale's shadow glides across the back. In silence the reef glows faintly and sways. Sliders for glow, depth and plankton.",
  'studio.idea.fire.label': 'Campfire',
  'studio.idea.fire.text':
    "A campfire in a pine forest under the stars. The flames are my spectrum: each tongue of fire stands over its own frequency on the graph's grid and leaps with its part of the music. Embers fly up on the hi-hats, the logs glow deeper with the bass, the trees catch the firelight with the mids and the stars twinkle with the treble. On each big moment a spiral of sparks climbs into the night. In silence it burns low and steady. Sliders for fire size, embers and smoke.",

  'studio.prompt.label': 'The AI prompt',

  'studio.hears.level': 'overall loudness',
  'studio.hears.beat': 'a pulse on every beat',
  'studio.hears.bass': 'the bass line and the kick drum',
  'studio.hears.mid': 'voices and chords',
  'studio.hears.treble': 'hi-hats and air',
  'studio.hears.voice': 'the singing voice: how open, and the note',
  'studio.hears.spectrum': 'every frequency, fast or smooth',
  'studio.hears.accent': 'a rare big moment, every few seconds',
  'studio.hears.balance': 'where the music leans, left or right',
  'studio.hears.width': 'how wide the stereo is',
  'studio.hears.tempo':
    "the music's clock: the four beats of the bar, the one it is in, and the tempo in BPM",
  'studio.hears.sure':
    'how sure the clock is of the beat; dances calm down as it falls',
  'studio.hears.kick': 'the kick drum, on each hit',
  'studio.hears.snare': 'the snare and claps, on each hit',
  'studio.hears.hats': 'hi-hats and cymbals, on each hit',
  'studio.hears.momentum':
    'a wheel the music spins: kicks and loud parts speed it up, and it slows on its own',
  'studio.hears.intensity': 'how intense this part of the song is',
  'studio.hears.build': 'the song building towards something',
  'studio.hears.drop':
    'a drop landing; the number counts them, so each can look different',

  'studio.status.problem':
    'Your latest save doesn’t play. The stage keeps the last one that worked.',
  'studio.status.waiting': 'Nothing plays yet. Waiting for a save that works.',
  'studio.line.unpublished':
    'Only on this computer. It isn’t in the gallery yet.',
  'studio.line.same':
    'Version {version} is in the gallery, exactly as you see it.',
  'studio.line.changed':
    'You’ve changed it since version {version} went to the gallery.',
  'studio.line.elsewhere':
    'Version {version} is in the gallery. This computer can’t tell whether it has changed since.',
  'studio.line.inGallery': 'Version {version} is in the gallery.',
  'studio.line.review':
    'Version {version} is waiting for review. The gallery keeps version {live} until then.',
  'studio.line.firstReview':
    'Version {version} is waiting for review. It goes into the gallery once it’s approved.',
  'studio.line.rejected':
    'Version {version} wasn’t approved. The gallery still has version {live}.',
  'studio.line.firstRejected':
    'Version {version} wasn’t approved, so it isn’t in the gallery.',
  'studio.line.unknown': 'The gallery can’t be checked right now.',
  'studio.line.inspect': 'Version {version} of this scene.',
  'studio.line.seeWhy': 'See why',
  'studio.line.inLooks': 'In my looks',
  'studio.line.looksOlder': 'My looks have an older copy',

  // The line beside the project (`versionLine.ts`): what people have
  // in the gallery and what is on the bench, in one sentence. The stage's own
  // lines above it are said only when the stage has news.
  'studio.version.group': 'Versions',
  'studio.version.looksCurrent': 'Your looks have exactly this scene.',
  'studio.version.looksBehind':
    'Your looks have an earlier save of version {version}. Add to my looks brings them up to date.',
  'studio.empty': 'Nothing to show yet',
  'studio.stage.label': '{name}, playing live',
  'studio.stage.ultraBand': 'Ultra-wide graph',
  'studio.stage.ultraRest': 'The rest of the window, behind the app',
  'studio.stage.ultraWhole': 'Whole picture',
  'studio.stage.ultraWholeHint':
    'Show the part behind the app at full strength too',
  'studio.stage.resize': 'Drag to resize the preview',
  'studio.stage.zoomHint':
    'Ctrl + wheel zooms; hold Space and drag to move round',
  'studio.stage.sceneZoomHint':
    "Ctrl + Shift + wheel zooms the scene's frequencies; Shift + wheel moves along them",
  'studio.stage.startTitle': 'Your scene plays here',
  'studio.stage.startBody':
    'Start a project and FluidEQ makes its folder, with a scene that already moves. Your AI changes it from there.',

  'studio.meters.title': 'What it hears now',
  'studio.meters.sound': 'Sound',
  'studio.meters.rhythm': 'Rhythm',
  'studio.meters.song': 'Song',
  'studio.meter.level': 'Level',
  'studio.meter.beat': 'Beat',
  'studio.meter.bass': 'Bass',
  'studio.meter.mid': 'Mids',
  'studio.meter.treble': 'Treble',
  'studio.meter.voice': 'Voice',
  'studio.meter.voiceNotes': 'C C♯ D D♯ E F F♯ G G♯ A A♯ B',
  'studio.meter.accent': 'Accent',
  'studio.meter.balance': 'Balance',
  'studio.meter.width': 'Width',
  'studio.meter.tempo': 'Tempo',
  'studio.meter.sure': 'Confidence',
  'studio.meter.kick': 'Kick',
  'studio.meter.snare': 'Snare',
  'studio.meter.hats': 'Hats',
  'studio.meter.momentum': 'Spin',
  'studio.meter.intensity': 'Intensity',
  'studio.meter.build': 'Build',
  'studio.meter.drop': 'Drop',

  'studio.test.title': 'Trying the scene',
  'studio.ship.title': 'When it’s ready',
  'studio.work.label': 'Work on the scene',
  'studio.work.make': 'Make with AI',
  'studio.work.pictures': 'Pictures',
  'studio.work.animations': 'Animations',
  'studio.animation.title': 'Animations in the scene',
  'studio.animation.lead':
    'Each plays as it does in the scene. Open one to step through its frames, try it on a ground and see it bigger.',
  'studio.animation.hint':
    'Want another? The scene’s chat animates a picture from your scene, or lays out frames you bring.',
  'studio.animation.askChat': 'Ask the scene’s chat',
  'studio.animation.askDraft': 'Make an animation of ',
  'studio.animation.emptyTitle': 'No animations yet',
  'studio.animation.emptyText':
    'Ask the scene’s chat for one: it animates a picture from your scene, or lays out frames you bring. Or bring in a sprite sheet, a GIF or an Aseprite file with Import.',
  'studio.animation.menu': 'More for {name}',
  'studio.animation.menuOpen': 'Open',
  'studio.animation.menuRename': 'Rename',
  'studio.animation.menuShow': 'Show in folder',
  'studio.animation.menuDelete': 'Delete',
  'studio.animation.removing': 'The chat is removing it',
  'studio.animation.renameTitle': 'Rename the animation',
  'studio.animation.renameLead':
    'Its file, its sheet and its history take the new name. The scene keeps playing as it is.',
  'studio.animation.renameRule':
    'Use lowercase letters, digits and hyphens, starting with a letter: up to 40.',
  'studio.animation.renameTaken': 'Another animation is already called {name}.',
  'studio.animation.renameFailed': 'It could not be renamed. Try again.',
  'studio.animation.deleteTitle': 'Delete {name}?',
  'studio.animation.deleteLead':
    'The scene may be using it. The scene’s chat removes it and fixes every place the scene uses it, so nothing is left broken.',
  'studio.animation.unused': 'Not used in the scene',
  'studio.animation.deleteLeadUsed':
    'The scene uses it. The scene’s chat removes it and fixes every place the scene uses it, so nothing is left broken.',
  'studio.animation.deleted': 'Deleted {name}.',
  'studio.animation.undeleteTaken':
    '{name} could not come back: another animation has its name now.',
  'studio.animation.deleteFailed': '{name} could not be changed. Try again.',
  'studio.animation.deleteAsk': 'Ask the chat to remove it',
  'studio.animation.deleteRequest':
    'Remove the animation “{name}” ({file} and its sheet) from this project, and fix every place the scene uses it, so nothing is left broken.',
  'studio.animation.history': 'Versions',
  'studio.animation.undo': 'Undo',
  'studio.animation.redo': 'Redo',
  'studio.animation.original': 'Back to the original',
  'studio.animation.meta': '{count} frames · {fps} fps · loops',
  'studio.animation.metaOnce': '{count} frames · {fps} fps · plays once',
  'studio.animation.open': 'Open {name}',
  'studio.animation.unreadable': 'Its picture could not be read',
  'studio.animation.back': 'Animations',
  'studio.animation.frameOf': 'Frame {frame} / {count}',
  'studio.animation.frameLabel': '{name}, frame {frame}',
  'studio.animation.background': 'Background',
  'studio.animation.ground.none': 'None',
  'studio.animation.ground.ground': 'Ground',
  'studio.animation.ground.sky': 'Sky',
  'studio.animation.ground.water': 'Water',
  'studio.animation.slope': 'Slope of the ground',
  'studio.animation.slope.flat': 'Flat',
  'studio.animation.slope.up': 'Uphill',
  'studio.animation.slope.down': 'Downhill',
  'studio.animation.baseline': 'Base line · the feet stand on it',
  'studio.animation.backgroundNote':
    'The background is only for working on it here: the cards, the scene and anything published show the animal alone.',
  'studio.animation.previous': 'Previous frame',
  'studio.animation.next': 'Next frame',
  'studio.animation.play': 'Play',
  'studio.animation.playLoops': 'Plays on repeat until you pause it',
  'studio.animation.repeatsHere':
    'Plays once in the scene. Here it repeats so you can watch it.',
  'studio.animation.pause': 'Pause',
  'studio.animation.speed': 'Speed',
  'studio.animation.fps': '{fps} fps',
  'studio.animation.asMade': 'The speed it was made at',
  'studio.animation.onion': 'Show the frame before',
  'studio.animation.strip': 'Every frame',
  'studio.animation.frame': 'Frame {frame}',
  'studio.animation.expand': 'See it bigger',
  'studio.animation.close': 'Back to the Studio',
  'studio.animationImport.formats':
    'A sprite sheet, an animated GIF, PNG or WebP, an Aseprite file, one picture per frame, or a sheet with its TexturePacker, Phaser or Aseprite JSON.',
  'studio.animationImport.button': 'Import',
  'studio.animationImport.drop': 'Drop to import',
  'studio.animationImport.title': 'Import an animation',
  'studio.animationImport.lead':
    'Check how it plays, then add it. It is saved as a sheet in the scene’s art folder, like the animations the scene’s chat makes.',
  'studio.animationImport.reading': 'Reading {file}…',
  'studio.animationImport.kind.grid': 'A sprite sheet, cut into frames:',
  'studio.animationImport.kind.atlas':
    'A sheet cut by its JSON, with the timing it gives each frame.',
  'studio.animationImport.kind.animated':
    'An animated picture, with the timing it gives each frame.',
  'studio.animationImport.kind.aseprite':
    'An Aseprite file: its visible layers, its tags and the timing it gives each frame.',
  'studio.animationImport.kind.sequence':
    'One picture per frame, in the order of their names.',
  'studio.animationImport.columns': 'Across',
  'studio.animationImport.rows': 'Down',
  'studio.animationImport.count': 'Frames',
  'studio.animationImport.gridFound':
    'Read from the gaps between the frames. Change it if the lines do not fall between them.',
  'studio.animationImport.gridGuess':
    'Set how many frames the sheet has across and down, and how many there are: the lines show where each one is cut.',
  'studio.animationImport.clips': 'Animations in this file',
  'studio.animationImport.include': 'Add this one',
  'studio.animationImport.name': 'Name',
  'studio.animationImport.nameRule':
    'Use lowercase letters, digits and hyphens, starting with a letter.',
  'studio.animationImport.nameTaken':
    'The scene already has an animation called {name}.',
  'studio.animationImport.loop': 'Loops',
  'studio.animationImport.saved': 'Saved as {file}',
  'studio.animationImport.add': 'Add to the scene',
  'studio.animationImport.addCount': 'Add {count} animations',
  'studio.animationImport.cancel': 'Cancel',
  'studio.animationImport.again': 'Choose other files',
  'studio.animationImport.refused.mixed':
    'Choose one animation’s files at a time: one picture, a sheet and its JSON, or one picture for each frame.',
  'studio.animationImport.refused.tooLarge':
    '{file} is too large to import: a picture may be up to 40 MB, and a JSON up to 4 MB.',
  'studio.animationImport.refused.tooMany':
    'That is more than {most} frames, the most an animation can have.',
  'studio.animationImport.refused.unreadable':
    '{file} could not be read as a PNG, JPEG, WebP, GIF or Aseprite file of at most 16384 pixels on a side.',
  'studio.animationImport.refused.noFrames':
    '{file} names no frames that fit inside the picture chosen with it.',
  'studio.animationImport.failed.full':
    'The scene already has {most} animations, the most it can hold.',
  'studio.animationImport.failed.write':
    '{name} could not be written into the scene’s folder.',
  'studio.animationImport.failed.closed':
    'The scene was closed before the animation could be added.',
  'studio.work.tune': 'Tune',
  'studio.ship.more': 'More',
  'studio.signals.title': 'Preview audio',
  'studio.signals.hint':
    'Listeners always see the scene react to their own music. Test signals only drive this preview: they are not saved or published and never change your audio.',
  'studio.signal.live': 'Your music',
  'studio.signal.silence': 'Silence',
  'studio.signal.bass': 'Bass',
  'studio.signal.mid': 'Mids',
  'studio.signal.treble': 'Treble',
  'studio.signal.beat': 'Beat',
  'studio.signal.accent': 'Accent',
  'studio.signal.showcase': 'Simulated mix',
  'studio.signalHint.live':
    'What is playing on this computer, as the scene will hear it on the graph.',
  'studio.signalHint.silence':
    'Nothing at all. A good scene rests here, with only a slow drift.',
  'studio.signalHint.bass':
    'Only the bass of what is playing. Shows what moves with the low end.',
  'studio.signalHint.mid':
    'Only the mids of what is playing: voices and chords.',
  'studio.signalHint.treble':
    'Only the treble of what is playing: hi-hats and air.',
  'studio.signalHint.beat': 'A kick on every beat, at 118 BPM.',
  'studio.signalHint.accent':
    'One big moment every 7.5 seconds, like a chorus hitting.',
  'studio.signalHint.showcase':
    'Every channel busy at once, as when a cover is taken.',
  'studio.meters.heard': 'played',
  'studio.meters.got': 'what the scene gets',

  // The scene's settings: its own controls, and how it answers the music.
  'studio.settings.title': 'Scene settings',
  'studio.settings.controls': 'Its controls',
  'studio.settings.controlsLead':
    'The sliders this scene brings, named as its code names them.',
  'studio.settings.response': 'How it answers the music',
  'studio.settings.responseLead':
    'Bend what it hears before it hears it. At 100% and zero it hears the music as it is.',
  'studio.settings.ambient': 'Elements in the window',
  'studio.settings.ambientLead':
    'What this scene adds around the app in the Ambient mode.',
  'studio.settings.ambientOff':
    'Switch the window look to Ambient to see them.',
  'studio.settings.sensitivity': 'Sensitivity',
  'studio.settings.sensitivityHint':
    'How strongly it reacts. More for a quiet track, less when a loud one keeps it pinned.',
  'studio.settings.threshold': 'Threshold',
  'studio.settings.thresholdHint':
    'Below this it hears nothing, so it can rest through the quiet parts.',
  'studio.settings.attack': 'Attack',
  'studio.settings.attackHint':
    'How fast it rises to what it hears. Short is punchy, long swells.',
  'studio.settings.release': 'Release',
  'studio.settings.releaseHint':
    'How slowly it falls back. Long leaves a glow after each hit.',
  'studio.settings.percent': '{percent}%',
  'studio.settings.ms': '{ms} ms',
  'studio.settings.reset': 'Reset',
  'studio.settings.undo': 'Undo',
  'studio.settings.undoHint':
    'Undo puts back the settings you had before Reset.',
  'studio.settings.resetsToScene':
    'Reset puts these back to the scene’s own settings.',
  'studio.settings.resetsToPublished':
    'Reset puts these back to version {version}, the one you published.',
  'studio.settings.carries':
    'Saved into the scene when you let go: your looks and the gallery get it too.',
  'studio.settings.saving': 'Saving into the scene…',
  'studio.settings.saved': 'Saved into the scene.',
  'studio.settings.savedLook': 'Saved into the scene and your look of it.',
  'studio.settings.failed': 'The settings could not be saved. Try again.',

  // Framing a photo into one of the scene's pictures.
  'studio.picture.adjust': 'Frame…',
  'studio.framing.title': 'Frame “{name}”',
  'studio.framing.hint':
    'Drag to move the photo. Scroll or use the slider to zoom.',
  'studio.framing.stage':
    '{name} in its place. The arrow keys move the photo, plus and minus zoom.',
  'studio.framing.role': 'photo framing',
  'studio.framing.fit': 'How the photo fits',
  'studio.framing.cover': 'Fill the space',
  'studio.framing.contain': 'Whole photo',
  'studio.framing.zoom': 'Zoom',
  'studio.framing.percent': '{percent}%',
  'studio.framing.reset': 'As the scene suggests',
  'studio.framing.another': 'Another photo…',
  'studio.framing.cancel': 'Cancel',
  'studio.framing.use': 'Use this photo',
  'studio.framing.saving': 'Saving…',

  'studio.size.full': 'Fullscreen',
  'studio.size.ultraWide': 'Ultra-wide graph',
  'studio.size.ultraWideHint':
    'The scene as the EQ graph shows it on an ultra-wide monitor, 3440 pixels across: five and a half times as wide as it is tall.',
  'studio.size.player': 'Compact player',
  'studio.size.playerHint':
    "The scene in the Compact player's frame: its whole column, framed to the top panel where the song and the controls sit, and running on down the rest of the window.",
  'studio.size.playerParts': 'Player on top',
  'studio.size.playerPartsHint':
    "Lays the Compact player's song, controls and frosted panels over the scene, as the player shows them. Off, the scene alone in the player's frame.",
  'studio.size.workPane': 'Work pane',
  'studio.size.workPaneHint': 'Tune, Code and the rest, over the scene',
  'studio.size.workPaneHeight': 'Work pane height',
  'studio.size.hidePane': 'Hide the work pane',
  'studio.size.chat': 'Chat',
  'studio.size.chatHint': "Your AI's chat, beside the scene",
  'studio.size.exit': 'Exit fullscreen',
  'studio.wave.title': 'Wave on the graph',
  'studio.wave.hint':
    'Saved into the scene and published with it, so it opens as you left it. Anyone using it can still change these under View on the graph, and put yours back. Try the extremes: a low wave, or one lifted to the middle.',

  // A switch under the size: the whole app in the colour of the scene on the
  // stage, for judging it as a theme without leaving the Studio.
  'studio.tint.label': 'FluidEQ with this scene',
  // Under the window’s colours: the app’s own Brightness, which every
  // scene’s Daylight follows.
  'studio.brightness.hint':
    'The whole app’s Brightness, the same slider as in Window colours. Every scene goes from night at 0 to full day at 100 with it: try yours at both ends before you publish.',
  'studio.tint.hint':
    'Only here, while you work: the graph’s Window colours stay as you set them. Both give the window this scene’s colours, the second with its elements flying around the window too, so you see and feel it as every listener will.',
  // The line under the tiles; the whole of studio.tint.hint is behind the "i".
  'studio.tint.short': 'Only here, while you work.',
  'studio.grid.label': 'Show the graph grid',
  'studio.grid.hint':
    'Its frequency and level lines over the scene, with the room they take on the graph, so you can measure where the wave and each part of the scene land.',

  'studio.performance.title': 'Performance',
  'studio.performance.hint':
    'One choice for the graph and this stage: the same rows as the graph’s menu.',
  'studio.cost.full': 'Runs smoothly',
  'studio.cost.reading': '{ms} ms · {fps} fps · {size}%',
  'studio.cost.readingRate': '{fps} fps · {size}%',
  'studio.cost.scaled': 'Drawn at {percent}% size',
  'studio.cost.heavy': 'Too heavy for this computer',
  'studio.cost.unavailable': "This computer can't draw scenes right now",

  'studio.file.pack': 'pack.json',
  'studio.file.source': 'The shader',
  'studio.file.artwork': 'The picture',
  'studio.file.world': 'The 3D world',
  'studio.problem.heading': 'This version cannot play yet',
  'studio.problem.line': '{file}, line {line}',
  'studio.problem.too-large': 'The shader is over 256 KB.',
  'studio.problem.unterminated-comment': 'A /* comment is never closed.',
  'studio.problem.preprocessor':
    'Lines that start with # are not allowed. Use const instead of #define.',
  'studio.problem.non-ascii':
    'Only plain ASCII characters are allowed outside comments.',
  'studio.problem.while':
    'while loops are not allowed. Use a for loop with a fixed count.',
  'studio.problem.do':
    'do loops are not allowed. Use a for loop with a fixed count.',
  'studio.problem.main': 'A scene must not define main(). FluidEQ writes it.',
  'studio.problem.loop-shape':
    'A loop must count from one fixed number to another.',
  'studio.problem.loop-bound': 'A loop runs more than 128 times.',
  'studio.problem.loop-assign':
    'A loop changes its own counter, or hands it to a function that has an out or inout parameter. Pass a copy instead.',
  'studio.problem.loop-budget':
    'Loops inside loops, and the functions they call, run too many times per pixel. Nest less or use fewer turns.',
  'studio.problem.entry-point':
    'There is no vec4 sceneColour(vec2 uv) function.',
  'studio.problem.not-a-pack': 'This is not a scene FluidEQ can read.',
  'studio.problem.bad-id':
    'The id must be 2 to 48 lowercase letters, digits and dashes.',
  'studio.problem.names-missing': 'An English name is required.',
  'studio.problem.name-too-long': 'A name is longer than 40 characters.',
  'studio.problem.bad-swatch': 'swatch needs 2 to 4 colours like #00e5cf.',
  'studio.problem.bad-artwork':
    'The picture is not a WebP of the size pack.json gives.',
  'studio.problem.bad-param':
    'A control in params needs an id of a-z, 0-9 and _, an English name, and a min below its max.',
  'studio.problem.too-many-params':
    'A scene can have at most 8 controls in params.',
  'studio.problem.bad-palette':
    'A palette in params needs an id of a-z, 0-9 and _, an English name, and 2 to 8 stops like #ff3030; positions, if given, are one per stop, 0 to 1, in order.',
  'studio.problem.too-many-palettes':
    'A scene can have at most 2 palettes in params.',
  'studio.problem.bad-choice':
    'A choice in params needs an id of a-z, 0-9 and _, an English name, and 2 to 8 options, each with an English name of up to 40 characters; min, if given, is 0 and max one less than the options.',
  'studio.problem.bad-colour':
    'A colour in params needs an id of a-z, 0-9 and _, an English name, and a value like #00b3a4; a scene can have at most 4.',
  'studio.problem.bad-show-when':
    'showWhen in params names a choice by its id with the option numbers that show the control, like "style": [0, 2]; at most 2 choices.',
  'studio.problem.no-daylight':
    'Every scene needs the Daylight control, {control} in params, and draws night at 0 and day at 100.',
  'studio.problem.bad-ambient':
    'Some ambient elements or controls in pack.json were left out. Check their shapes, motions, colours, counts and what each control moves.',
  'studio.problem.bad-window-colours':
    'windowColours/windowColourStops in pack.json needs surface, accent and glow, each a colour like #00e5cf.',
  'studio.windowColours.failed': 'The colours could not be saved. Try again.',
  'studio.windowColours.note':
    'Saved into the scene, so everyone who plays it sees these colours.',
  'studio.windowColours.none':
    "FluidEQ works this scene's colours out from its picture once it plays. Ask your AI to choose them if you want your own.",
  'studio.windowColours.title': 'Window colours',
  'studio.windowColours.sourceAi': 'Chosen by your AI',
  'studio.windowColours.sourceYou': 'Chosen by you',
  'studio.windowColours.resetHint':
    'Put back the colours this scene was published with, for this time of day',
  'studio.problem.bad-world':
    'The 3D world has nothing this version can draw. Check its nodes, materials and formulas.',
  'studio.problem.bad-model':
    'A 3D model must be a .glb that carries every buffer and image inside it, with no lights, instancing or compression of its own.',
  'studio.problem.model-too-heavy':
    'The 3D models together have more than 500,000 triangles or more than 16 million pixels of pictures.',
  'studio.problem.pack-too-large':
    'The whole scene is larger than 10 MB, the most a scene can be shared as. Use lighter models or a smaller picture.',
  'studio.problem.bad-json': 'pack.json is not valid JSON.',
  'studio.problem.missing-file': 'A file the scene needs is missing.',
  'studio.problem.unsafe-path':
    'File names must be plain names of files in this folder.',
  'studio.problem.file-too-large': 'A file is larger than a scene allows.',
  'studio.world.heading': 'The 3D world was not drawn, only its sky',
  'studio.world.partial': 'Part of the 3D world was left out',
  'studio.worldNote.engine-missing':
    'FluidEQ cannot run its 3D engine here, so the sky plays alone.',
  'studio.worldNote.engine-failed':
    'The 3D engine stopped with an error: {detail}',
  'studio.worldNote.engine-unsupported':
    'This computer’s graphics cannot draw a 3D world into the scene.',
  'studio.worldNote.material':
    'A material’s GLSL did not compile. The graphics driver says:',
  'studio.worldNote.model-refused':
    'Model “{model}” is not one FluidEQ can read, so it was left out.',
  'studio.worldNote.model-unreadable':
    'Model “{model}” could not be read: {detail}',
  'studio.compile.heading': 'The shader did not compile',
  'studio.compile.hint': 'Fix it and save, or paste the error into your AI.',
  'studio.compileNote.heading': 'This version is slow to load on Windows',
  'studio.compileNote.repeated-subsystem':
    '“{name}” is built again at each of its {sites} calls. Send everything that needs it through one loop and call it once.',
  'studio.compileNote.nearest-offers':
    'The list of nearest things “{name}” keeps is filled from {sites} places. Gather every candidate in one loop with a single insertion.',
  'studio.compileNote.loop-invariant':
    'This loop redoes work that is the same on every turn. Work it out once, before the loop.',
  'studio.compileNote.hint':
    'It still plays. Ask your AI to make it quicker to build.',
  'studio.heavy.body':
    "It couldn't keep smooth motion even at an eighth of its size, so FluidEQ stopped it before it could freeze the screen. Try fewer loop steps, fewer texture reads, or fewer layers.",

  // The code pane under the stage.
  'studio.code.title': 'Code',
  'studio.code.label': 'Code of {file}',
  'studio.code.watching': 'Updates as it is saved',
  'studio.code.save': 'Save',
  'studio.code.saving': 'Saving…',
  'studio.code.undo': 'Undo',
  'studio.code.redo': 'Redo',
  'studio.code.discard': 'Discard',
  'studio.code.checking': 'Checking…',
  'studio.code.ready': 'Ready to save',
  'studio.code.problemOne': '1 problem',
  'studio.code.problems': '{count} problems',
  'studio.code.noCompile': 'Does not compile',
  'studio.code.saveBlocked': 'Fix what is shown in red first',
  'studio.code.atLine': 'Line {line}',
  'studio.code.badJson':
    'This is not valid JSON from here: a comma, quote or bracket is missing or one too many.',
  'studio.code.badAnimation':
    'This is not an animation FluidEQ can play. Its sheet stays art/<name>.png, count and columns are whole numbers, fps is 1 to 60 and loop is true or false.',
  'studio.code.compileError': 'The shader does not compile: {detail}',
  'studio.code.checkedBy': "Checked by the same rules as your AI's saves",
  'studio.code.playsDraft': 'The stage plays your draft once it builds',
  'studio.code.notEditable':
    "This file can't be changed here. Use your own editor or ask the AI.",
  'studio.code.failed': 'It could not be saved. Try again.',
  'studio.code.changed':
    'The file changed outside the Studio while you were typing here.',
  'studio.code.load': 'Load the new version',
  'studio.code.keep': 'Keep my edits',
  'studio.code.missing': 'This project has no scene file to show yet.',
  'studio.code.showChanges': 'Show changes',
  'studio.code.showCode': 'Back to the code',
  'studio.code.updatedAt': 'Changed outside at {time}',
  'studio.code.unchanged': '{count} unchanged lines',
  'studio.code.delta': '{added} lines added, {removed} removed',
  'studio.code.expandAll': 'Expand all',
  'studio.code.collapseAll': 'Collapse all',
  'studio.code.lines': '{count} lines',
  'studio.code.oneLine': '1 line',
  'studio.code.viewOnly': 'View only',
  'studio.code.viewOnlyHint':
    'Shown as it is on disk. To change it, use your own editor or ask the AI.',
  'studio.notes.description': 'Description',
  'studio.notes.descriptionHint':
    'Your scene in your own words. Your AI reads this first.',
  'studio.notes.whatsNew': "What's new",
  'studio.notes.whatsNewHint':
    'One line about this version. Publish offers it as the note.',
  'studio.notes.count': '{count} / {max}',
  'studio.notes.unsaved': 'Not saved',
  'studio.notes.showFile': 'Show the file',
  'studio.notes.saveFailed': "The notes couldn't be saved. Try again.",
  'studio.notes.changedOutside':
    'The notes changed on disk while you were typing. Save writes yours over them; Discard keeps the new ones.',
  'studio.code.tooLargeToShow': 'This file is too large to show here ({size}).',
  'studio.code.role.scene': 'Scene',
  'studio.code.role.pack': 'Details',
  'studio.code.role.world': '3D world',
  'studio.code.role.material': 'Material',
  'studio.code.role.animation': 'Animation',
  'studio.code.role.notes': 'Notes',
  'studio.publish.pointReview':
    'FluidEQ reviews every scene before it appears in the gallery. You will be told when it is approved.',
  'studio.publish.pointReviewUpdate':
    'FluidEQ reviews every new version too. Everyone who has the scene keeps the current version until this one is approved.',
  'studio.publish.pointQuality':
    'A scene has to meet the gallery’s quality standard to be approved. If yours isn’t approved, it stays yours to play on your own computer, but it doesn’t go into the gallery and earns you nothing.',
  'studio.publish.goReview': 'Send for review',
  'studio.publish.goReviewUpdate': 'Send update for review',
  'studio.publish.agreeReview': 'Agree and send for review',
  'studio.publish.runningReview': 'Sending…',
  'studio.publish.submitted':
    '{name} is playing on your graph and was sent for review. You will be told when it is approved.',
  'studio.publish.submittedUpdate':
    'The new version of {name} is playing on your graph and was sent for review. Everyone else keeps the current version until it is approved.',
  // The switch that lets the member's own AI look at the stage over MCP, and
  // its one-time setup. The assistants' names are theirs, in every language.
  'studio.agent.title': 'Let your AI see the stage',
  'studio.agent.body':
    'Your AI assistant looks at the scene it is writing, drawn by FluidEQ exactly as it plays, and reads FluidEQ’s own reasons when it cannot play. It also learns how the song you play moves, never the sound itself or the song’s name. The prompt you copy connects it by itself. Only on this computer, only with your key, and only your Studio projects.',
  'studio.agent.failed':
    'FluidEQ could not turn it on. Turn it off and on again.',
  'studio.agent.setupTitle': 'Connect your AI once',
  'studio.agent.byHand': 'Connect an AI by hand',
  'studio.agent.assistant': 'Your AI assistant',
  'studio.agent.claude': 'Claude Code',
  'studio.agent.codex': 'Codex',
  'studio.agent.other': 'Other',
  'studio.agent.claudeHint':
    'Run this in a terminal, then start a new Claude Code session.',
  'studio.agent.codexHint':
    'Add this at the end of .codex/config.toml in your user folder, then start a new Codex session.',
  'studio.agent.otherHint':
    'Most AI tools take this in their MCP server settings. Start a new session after adding it.',
  'studio.agent.copy': 'Copy setup',
  'studio.agent.copyFailed':
    'Your computer would not copy it. It is shown in full and selected below; press Ctrl+C.',
  'studio.agent.newKey': 'New key',
  'studio.agent.keyHint':
    'The key lets only your AI in. A new key locks out every AI you gave the old one.',
  // The Studio hearing the music for the member's AI, on the same card.
  'studio.agent.hearing': 'Listening for your AI',
  'studio.agent.hearingIdle': 'Play the song you want the scene for.',
  'studio.agent.hearingSong': '{time} of this song so far',
  'studio.edit.switch': 'Edit',
  'studio.edit.switchHint':
    'Pick things in the scene to move them by hand or tell the AI about them',
  'studio.edit.tool.move': 'Move',
  'studio.edit.tool.turn': 'Turn',
  'studio.edit.tool.size': 'Resize',
  'studio.edit.snap': 'Snap',
  'studio.edit.snapHint': 'Move in quarter steps, turn in 15° steps',
  'studio.edit.freeze': 'Freeze the music',
  'studio.edit.freezeHint': 'Hold the scene still while you edit',
  'studio.edit.undo': 'Undo',
  'studio.edit.redo': 'Redo',
  'studio.edit.saving': 'Saving…',
  'studio.edit.view.free': 'Look around',
  'studio.edit.view.freeHint':
    "Drag to look around, Shift-drag to slide, wheel to move closer. The scene's own camera stays as it is.",
  'studio.edit.view.top': 'Top',
  'studio.edit.view.front': 'Front',
  'studio.edit.view.side': 'Side',
  'studio.edit.view.keep': "Use as the scene's camera",
  'studio.edit.view.keepHint': 'Viewers will see the scene from here',
  'studio.edit.list.title': 'In this scene',
  'studio.edit.list.find': 'Find a thing…',
  'studio.edit.list.empty': 'Nothing matches.',
  'studio.edit.kind.mesh': 'Shape',
  'studio.edit.kind.instances': 'Copies',
  'studio.edit.kind.points': 'Points',
  'studio.edit.kind.ribbon': 'Ribbon',
  'studio.edit.kind.terrain': 'Ground',
  'studio.edit.kind.model': '3D model',
  'studio.edit.kind.light': 'Light',
  'studio.edit.kind.group': 'Group',
  'studio.edit.kind.words': 'Lettering',
  'studio.edit.unnamed': '{kind} {number}',
  'studio.edit.hide': 'Hide',
  'studio.edit.rename': 'Rename',
  'studio.edit.copy': 'Make a copy',
  'studio.edit.group': 'Group',
  'studio.edit.delete': 'Delete',
  'studio.edit.ask': 'Ask the AI about this',
  'studio.edit.add': 'Add',
  'studio.edit.add.box': 'Box',
  'studio.edit.add.ball': 'Ball',
  'studio.edit.add.light': 'Light',
  'studio.edit.add.group': 'Empty group',
  'studio.edit.add.ask': 'Ask the AI to make something',
  'studio.edit.add.askDraft': 'Add to the scene: ',
  'studio.edit.place': 'Place',
  'studio.edit.turn': 'Turn',
  'studio.edit.size': 'Size',
  'studio.edit.shadow': 'Casts a shadow',
  'studio.edit.follows': 'Moves on its own',
  'studio.edit.stay': 'Make it stay here',
  'studio.edit.stayHint':
    'Replaces its motion with the numbers shown. Dragging keeps the motion and shifts it.',
  'studio.edit.hint':
    'Click a thing to pick it. Click it again to pick a part of it.',
  'studio.edit.flat.title': 'A painted scene',
  'studio.edit.flat.body':
    'This scene is one picture painted by code, so it has no separate things to grab. Mark the part you mean and the AI changes just that.',
  'studio.edit.flat.pin': 'Pin a spot',
  'studio.edit.flat.box': 'Box an area',
  'studio.edit.flat.clear': 'Clear marks',
  'studio.edit.flat.removeMark': 'Remove mark {number}',
  'studio.edit.flat.send': 'Send the marks to the AI',
  'studio.edit.flat.rebuild': 'Ask the AI to rebuild it in 3D',
  'studio.edit.flat.rebuildWhy': 'Dragging things by hand needs a 3D scene.',
  'studio.edit.flat.rebuildDraft':
    'Rebuild this scene as a 3D world, keeping its look, so I can move its things by hand.',
  'studio.edit.failure.mismatch':
    "Some things in this scene's file aren't drawn, so it can't be edited by hand. Ask the AI to fix the scene.",
  'studio.edit.failure.formula':
    "This value's formula is too long to shift any further. Ask the AI to change it.",
  'studio.edit.failure.refused': "The scene can't hold that change.",
  'studio.edit.failure.missing':
    'That thing changed since you picked it. Pick it again.',
  'studio.edit.failure.failed': "The change couldn't be saved.",
  'studio.edit.save': 'Save',
  'studio.edit.saveHint': 'Nothing is written to your scene until you save',
  'studio.edit.discard': 'Discard',
  'studio.edit.discardHint':
    'Forget every change since the last save: the scene goes back exactly as it was',
  'studio.edit.unsaved': '{count} not saved',
  'studio.edit.many': '{count} things',
  'studio.edit.show': 'Show',
  'studio.edit.lockShort': 'Lock',
  'studio.edit.parent': 'Whole',
  'studio.edit.parentHint': 'Pick the whole thing this is a part of',
  'studio.edit.solo': 'Solo',
  'studio.edit.soloHint':
    'Show only what is picked and hide the rest while you work. Nothing in the scene is changed.',
  'studio.edit.copyNote':
    'One copy of many that a single rule draws. To change just this one, ask the AI; to move them all, pick the whole.',
  'studio.edit.expand': 'Open',
  'studio.edit.collapse': 'Close',
  'studio.edit.unlock': 'Unlock',
  'studio.edit.lockedHint':
    'Locked: you can pick it and ask about it, but not move it. Press to unlock.',
  'studio.edit.unlockedHint':
    'Unlocked: it can be moved. Press to lock it again.',
  'studio.edit.lockedWhy': 'Locked. Unlock it to move or delete it.',
  'studio.edit.hideHint':
    "Hide while editing. The scene itself doesn't change.",
  'studio.edit.soloOn': 'Shown alone. Press to show everything again.',
  'studio.edit.soloInside': 'Something inside is shown alone',
  'studio.edit.offInScene': 'Off in the scene',
  'studio.edit.turnOn': 'Turn on',
  'studio.edit.turnOnHint':
    'Switched off in the scene itself. Turn it back on; Save keeps it.',
  'studio.edit.panHint': 'Hold Space and drag to move the view.',
} as const;

export default studio;
