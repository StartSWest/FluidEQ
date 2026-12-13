/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

const soundChat = {
  'soundChat.title': 'AI से ट्यून कीजिए',
  'soundChat.label': 'AI से ट्यून कीजिए चैट',
  'soundChat.key.working': 'काम चल रहा है',
  'soundChat.key.waiting': 'आपके जवाब का इंतज़ार',
  'soundChat.key.ready': 'सुनने के लिए कुछ है',
  'soundChat.key.hint':
    'कोई गाना, कलाकार या शैली बताइए: आपका संगीत मापा जाता है और उसके लिए साउंड प्रोफ़ाइल बनाई जाती है',
  'soundChat.empty.title':
    'कोई ध्वनि बताइए। Claude उसे मापकर आपकी प्रोफ़ाइल बनाता है।',
  'soundChat.empty.body':
    'कोई गाना, कलाकार, शैली या बस शब्द: “मेटल, पर कम कर्कश”।',
  'soundChat.placeholderFirst': 'कोई संदर्भ बताइए…',
  'soundChat.placeholder': 'कोई बदलाव माँगिए, या दूसरा संदर्भ बताइए',
  'soundChat.missingTitle': 'अपने AI से चैट करके अपनी ध्वनि ट्यून कीजिए',
  'soundChat.fine':
    'सहायक तक आपके संगीत के केवल आँकड़े पहुँचते हैं: हर बैंड का स्तर और लाउडनेस। ऑडियो कभी नहीं।',
  'soundChat.draft.playing': 'ड्राफ़्ट बज रहा है',
  'soundChat.draft.before': 'आप अपनी पहले वाली ध्वनि सुन रहे हैं',
  'soundChat.draft.note':
    'सहेजा नहीं गया। चैट से पहले की आपकी ध्वनि एक क्लिक दूर है।',
  'soundChat.draft.keep': 'रखें',
  'soundChat.draft.keepHint': 'इस ड्राफ़्ट को अपने प्रीसेट के रूप में सहेजें',
  'soundChat.draft.bringBackHint': 'आपकी ध्वनि को चैट से पहले जैसी कर देता है',
  'soundChat.draft.hearBefore': 'पहले',
  'soundChat.draft.hearDraft': 'ड्राफ़्ट',
  'soundChat.draft.compare': 'तुलना करें',
  'soundChat.draft.kept': '{name} के नाम से सहेजा गया',
  'soundChat.draft.keptWhere': 'आपके प्रीसेट में',
  'soundChat.draft.from': '{name} से',
  'soundChat.draft.curveOnly':
    'Equalizer APO के साथ पूरे सिस्टम में केवल कर्व सुनाई देता है। फ़िल्टर लाइब्रेरी के प्लेयर में चलते हैं।',
  'soundChat.draft.checked': '{title} पर जाँचा गया',
  'soundChat.draft.peak': 'पीक {value} dBTP',
  'soundChat.draft.crest': 'क्रेस्ट {value} dB',
  'soundChat.draft.level': 'पहले की तुलना में {value} LU',
  'soundChat.draft.unchecked': 'किसी गाने पर नहीं जाँचा गया',
  'soundChat.basis.measured': 'मापा गया · आपकी फ़ाइल',
  'soundChat.basis.heard': 'लाइव सुना गया',
  'soundChat.basis.notes': 'FluidEQ के नोट्स से',
  'soundChat.basis.knowledge': 'जानकारी से · मापा नहीं गया',
  'soundChat.measure.loudness': 'लाउडनेस',
  'soundChat.measure.truePeak': 'ट्रू पीक',
  'soundChat.measure.crest': 'क्रेस्ट',
  'soundChat.measure.range': 'रेंज',
  'soundChat.measure.through': 'आपकी प्रोफ़ाइल से होकर {value}',
  'soundChat.measure.spectrum': '{title} का स्पेक्ट्रम',
  'soundChat.measure.legendSong': 'गाना',
  'soundChat.measure.legendThrough': 'आपकी प्रोफ़ाइल से होकर',
  'soundChat.live.title': 'जो बज रहा है',
  'soundChat.playingNow': 'बज रही प्रोफ़ाइल',
  'soundChat.progress.measuring': '{title} मापा जा रहा है',
  'soundChat.progress.listening': 'जो बज रहा है उसे सुन रहा है',
  'soundChat.progress.note':
    'बिना आवाज़ के नापा जाता है। आपका संगीत चलता रहता है और नतीजे पर असर नहीं डालता।',
  'soundChat.progress.cancel': 'रद्द करें',
  'soundChat.row.on': 'चालू',
  'soundChat.row.off': 'बंद',
  'soundChat.row.none': '—',
  'soundChat.row.band': 'बैंड {index}',
  'soundChat.row.type.peak': 'पीक',
  'soundChat.row.type.low_shelf': 'लो शेल्फ़',
  'soundChat.row.type.high_shelf': 'हाई शेल्फ़',
  'soundChat.step.read_sound': 'बज रही ध्वनि पढ़ी',
  'soundChat.step.read_soundNow': 'बज रही ध्वनि पढ़ रहा है',
  'soundChat.step.list_presets': 'प्रीसेट देखे',
  'soundChat.step.list_presetsNow': 'प्रीसेट देख रहा है',
  'soundChat.step.read_preset': 'एक प्रीसेट पढ़ा',
  'soundChat.step.read_presetNow': 'एक प्रीसेट पढ़ रहा है',
  'soundChat.step.read_genre_notes': 'एक शैली के नोट्स पढ़े',
  'soundChat.step.read_genre_notesNow': 'एक शैली के नोट्स पढ़ रहा है',
  'soundChat.step.find_tracks': 'आपकी लाइब्रेरी में खोजा',
  'soundChat.step.find_tracksNow': 'आपकी लाइब्रेरी में खोज रहा है',
  'soundChat.step.measure_track': 'एक गाना मापा',
  'soundChat.step.measure_trackNow': 'एक गाना माप रहा है',
  'soundChat.step.listen_live': 'जो बज रहा है उसे सुना',
  'soundChat.step.listen_liveNow': 'जो बज रहा है उसे सुन रहा है',
  'soundChat.step.check_draft': 'एक गाने पर प्रोफ़ाइल जाँची',
  'soundChat.step.check_draftNow': 'एक गाने पर प्रोफ़ाइल जाँच रहा है',
  'soundChat.step.try_draft': 'ड्राफ़्ट लगाया',
  'soundChat.step.try_draftNow': 'ड्राफ़्ट लगा रहा है',
  'soundChat.step.try_draftAgain': 'ड्राफ़्ट में सुधार चाहिए था: फिर से कोशिश',
  'soundChat.step.try_draftAgainHint':
    'FluidEQ हर ड्राफ़्ट को आपके सुनने से पहले आपके संगीत पर जाँचता है। जिसका पीक बहुत ऊँचा हो या आवाज़ बदले, वह सुधार के लिए लौटता है। कुछ ग़लत नहीं हुआ।',
  'soundChat.step.keep_as_preset': 'ड्राफ़्ट सहेजा',
  'soundChat.step.keep_as_presetNow': 'ड्राफ़्ट सहेज रहा है',
  'soundChat.step.bring_back': 'आपकी ध्वनि वापस लाई',
  'soundChat.step.bring_backNow': 'आपकी ध्वनि वापस ला रहा है',
  'soundChat.step.other': 'ध्वनि पर काम किया',
  'soundChat.step.otherNow': 'ध्वनि पर काम कर रहा है',
  'soundChat.ask.web':
    'किसी रिकॉर्ड या कलाकार के बारे में वेब पर पढ़ने के लिए। जो मिलता है उसे ‘मापा नहीं गया’ बताया जाता है।',
  'soundChat.curve.draft':
    '{name}, AI से ट्यून कीजिए का एक ड्राफ़्ट। चैट से पहले का आपका कर्व इसके पीछे बना है।',
  'soundChat.pin.add': 'पिन करें',
  'soundChat.pin.addHint':
    'इस संदेश पर कोई संदर्भ पिन कीजिए। बॉक्स में @ लिखने पर भी यही सूची खुलती है',
  'soundChat.pin.remove': '{name} हटाएँ',
  'soundChat.pin.use': '“{name}” पिन करें',
  'soundChat.pin.none': 'आपकी लाइब्रेरी में कुछ नहीं मिला',
  'soundChat.pin.nothingPlaying': 'कुछ नहीं बज रहा',
  'soundChat.pin.library': 'आपकी लाइब्रेरी का एक गाना',
  'soundChat.pin.libraryHint': 'खोजिए; जो बज रहा है वह सबसे ऊपर है',
  'soundChat.pin.playing': 'जो अभी बज रहा है',
  'soundChat.pin.playingHint': 'कोई भी प्रोग्राम, जैसा बज रहा है वैसा पिन',
  'soundChat.pin.preset': 'एक प्रीसेट',
  'soundChat.pin.presetHint': 'FluidEQ का या आपका अपना',
  'soundChat.pin.genre': 'एक शैली',
  'soundChat.pin.genreHint': 'जिसके नोट्स FluidEQ में हैं, या जो भी आप बताएँ',
  'soundChat.pin.artist': 'एक कलाकार',
  'soundChat.pin.artistHint': 'कोई भी नाम: पहले आपकी लाइब्रेरी, फिर वेब',
  'soundChat.pin.sound': 'एक ध्वनि',
  'soundChat.pin.soundHint': 'आप जो खोज रहे हैं उसके लिए आपका अपना नाम',
  'soundChat.pin.searchLibrary': 'अपनी लाइब्रेरी में खोजिए…',
  'soundChat.pin.searchPreset': 'प्रीसेट में खोजिए…',
  'soundChat.pin.searchGenre': 'कोई शैली बताइए…',
  'soundChat.pin.searchArtist': 'कोई कलाकार बताइए…',
  'soundChat.pin.searchSound': 'ध्वनि को नाम दीजिए…',
  'soundChat.mode.new': 'नया प्रीसेट',
  'soundChat.pin.output': 'आउटपुट, जैसा अभी सुनाई देता है',
  'soundChat.pin.outputHint': 'जो भी बजे, कोई एक गाना नहीं',
  'soundChat.draft.listed': 'यहाँ बना, अभी रखा नहीं गया',
  'soundChat.pin.album': 'आपकी लाइब्रेरी का एक एल्बम',
  'soundChat.pin.albumHint': 'पूरे एल्बम के लिए एक प्रीसेट',
  'soundChat.pin.searchAlbum': 'अपने एल्बम खोजिए…',
  'soundChat.pin.albumSongs': '{count} गाने',
  'soundChat.step.measure_album': 'एल्बम मापा गया',
  'soundChat.step.measure_albumNow': 'एल्बम मापा जा रहा है',
  'soundChat.draft.playThis': 'यह वाला चलाएँ',
  'soundChat.draft.playThisHint':
    'यह संस्करण फिर से लगाता है; पहले, ड्राफ़्ट और रखें फिर इसी पर लागू होते हैं',
  'soundChat.progress.waitingSilent':
    'रुका हुआ: कुछ नहीं बज रहा। फिर से चलाइए, सुनना आगे बढ़ेगा',
  'soundChat.progress.waitingOther':
    'रुका हुआ: कोई और गाना बज रहा है। “{title}” फिर से चलाइए, सुनना आगे बढ़ेगा',
  'soundChat.own.title': 'अपना AI इस्तेमाल करें',
  'soundChat.own.body':
    'FluidEQ के ध्वनि टूल आपके अपने AI सहायक के लिए खोलता है: वह इस चैट की तरह आपकी ध्वनि पढ़ता है, आपके गाने मापता है, ड्राफ़्ट लगाता है और प्रीसेट रखता है। केवल इसी कंप्यूटर पर, आपकी कुंजी के साथ; आपके संगीत के बारे में संख्याएँ, ऑडियो कभी नहीं।',
  'soundChat.own.paste':
    'इसे अपने AI के साथ चैट में चिपकाइए। इसमें लिखा है कि टूल किस काम के हैं और कैसे जुड़ना है; जुड़ जाने के बाद नया सत्र शुरू कीजिए।',
  // The first message, sent by itself when Tune with AI is pressed on a
  // record in the Library.
  'soundChat.start.album':
    'इस एल्बम के लिए एक प्रीसेट ट्यून कीजिए। इसे मापिए, इसकी शैली का ध्यान रखिए, मेरे सुनने के लिए एक ड्राफ़्ट लगाइए और बताइए कि आपने क्या बदला।',
  'soundChat.start.song':
    'इस गाने के लिए एक प्रीसेट ट्यून कीजिए। इसे मापिए, इसकी शैली का ध्यान रखिए, मेरे सुनने के लिए एक ड्राफ़्ट लगाइए और बताइए कि आपने क्या बदला।',
  // Keep, for the song or the album the conversation tunes.
  'soundChat.draft.keepSong': 'इस गाने के लिए रखें',
  'soundChat.draft.keepAlbum': 'इस एल्बम के लिए रखें',
  'soundChat.draft.keepSongHint':
    'इस ड्राफ़्ट को इस गाने की अपनी ध्वनि के रूप में सहेजता है: गाना बजते ही यह बजती है, और उसके बाद आपकी अपनी ध्वनि लौट आती है',
  'soundChat.draft.keepAlbumHint':
    'इस ड्राफ़्ट को इस एल्बम की अपनी ध्वनि के रूप में सहेजता है: एल्बम का हर गाना इसे बजाता है, और उसके बाद आपकी अपनी ध्वनि लौट आती है',
  'soundChat.draft.asPreset': 'प्रीसेट के रूप में',
  'soundChat.draft.keptSong': '{name} अब इस गाने के साथ बजता है',
  'soundChat.draft.keptAlbum': '{name} अब इस एल्बम के साथ बजता है',
  'soundChat.draft.keptElsewhereAlbum':
    'अभी कोई और एल्बम चल रहा है, इसलिए आप अपनी आवाज़ सुन रहे हैं। इस एल्बम का कोई गाना चलते ही यह आवाज़ चलेगी।',
  'soundChat.draft.keptElsewhereSong':
    'अभी कोई और गाना चल रहा है, इसलिए आप अपनी आवाज़ सुन रहे हैं। यह गाना चलते ही यह आवाज़ चलेगी।',
  'soundChat.draft.yours':
    'आपके अपने बदलावों के साथ। रखें इसे वैसे ही सहेजता है जैसा आप सुन रहे हैं; चैट का संस्करण उसके कार्ड से फिर बजता है।',
  'soundChat.start.any':
    'इसके लिए मेरी ध्वनि ट्यून कीजिए। जो चाहिए उसे मापिए या पढ़िए, मेरे सुनने के लिए एक ड्राफ़्ट लगाइए और बताइए कि आपने क्या बदला।',
  'soundChat.start.again':
    'इसे दोबारा ट्यून कीजिए। ध्वनि जैसी अभी है वैसी पढ़िए, जो चाहिए मापिए, नया ड्राफ़्ट लगाइए और बताइए कि आपने क्या बदला।',
} as const;

export default soundChat;
