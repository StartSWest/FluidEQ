/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'प्रक्रियाएँ…',
  'app.processes.eyebrow': 'प्रक्रियाएँ',
  'app.processes.hint':
    'Windows इन सभी को ऐप के नाम से दिखाता है, क्योंकि ये एक ही प्रोग्राम हैं। यहाँ देखें कि हर एक असल में FluidEQ के लिए क्या करता है।',
  'app.processes.hintSplit':
    'यह बँटवारा जान-बूझकर है: इंटरफ़ेस, ड्रॉइंग और ध्वनि अलग-अलग चलते हैं, ताकि व्यस्त विंडो संगीत को धीमा न करे और एक हिस्से की गड़बड़ी बाकी को अपने साथ न ले जाए।',
  'app.processes.process': 'प्रक्रिया',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'मेमोरी',
  'app.processes.cpu': 'CPU',
  'app.processes.thisWindow': 'यह विंडो',
  'app.processes.unmeasured': 'डैश का मतलब है कि यह आँकड़ा अभी मापा नहीं गया।',
  'app.processes.scene':
    '{place}: {name}, प्रति फ़्रेम {ms} ms, {fps} fps, {drawn} पर बनाकर {shown} पर दिखाया',
  'app.processes.sceneRate':
    '{place}: {name}, {fps} fps, {drawn} पर बनाकर {shown} पर दिखाया',
  'app.processes.place.graph': 'ग्राफ़ का सीन',
  'app.processes.place.studio': 'स्टूडियो का स्टेज',
  'app.processes.name.window': 'इंटरफ़ेस',
  'app.processes.what.window':
    'वही विंडो जो आप देख रहे हैं: कर्व, लाइब्रेरी, प्लेयर और सभी नियंत्रण। हर विंडो के लिए एक प्रोसेस, ताकि भारी री-ड्रॉ आवाज़ को न रोके। सीन इसी के अंदर अपने अलग थ्रेड पर चलते हैं, ताकि भारी सीन नियंत्रणों को न रोके।',
  'app.processes.name.core': 'ऐप कोर',
  'app.processes.what.core':
    'वह हिस्सा जिसकी अपनी कोई विंडो नहीं है। आपकी सेटिंग्स रखता है, ऑडियो डिवाइस और सिस्टम इक्वलाइज़र से बात करता है, अपडेट जाँचता है, और इस सूची की बाकी हर चीज़ शुरू करता है।',
  'app.processes.name.engine': 'ऑडियो इंजन (C++)',
  'app.processes.what.engine':
    'FluidEQ का अपना इंजन। आप जो चलाते हैं उसे डिकोड करता है और साथ-साथ इक्वलाइज़र लगाता है। यह अलग प्रोग्राम है, इसीलिए Windows इसे बाकी से दूर रखता है।',
  'app.processes.name.graphics': 'ग्राफ़िक्स',
  'app.processes.what.graphics':
    'स्क्रीन पर सब कुछ ग्राफ़िक्स कार्ड पर बनाता है: स्पेक्ट्रम, कर्व, हर एनिमेशन और सीन। कुछ भी हिलते ही यह व्यस्त हो जाता है; यहाँ कोई मॉडल नहीं चलता।',
  'app.processes.name.shareCapture': 'ऑडियो कैप्चर',
  'app.processes.what.shareCapture':
    'यह PC जो बजाता है उसे इक्वलाइज़र से पहले कैप्चर करता है — “ऑडियो साझा करें” टैब, दूसरे आउटपुट और स्मार्ट सुधार के लिए। सिर्फ़ तभी चलता है जब इनमें से कोई इस्तेमाल में हो।',
  'app.processes.name.sharePlayback': 'साझा ऑडियो का प्लेबैक',
  'app.processes.what.sharePlayback':
    'कोई दूसरा FluidEQ इस PC के साथ जो आवाज़ साझा करता है, उसे बजाता है, और ऑडियो कैप्चर शुरू करता है, ताकि यह PC जो भेजता है उसमें वह आवाज़ कभी वापस न जाए। सिर्फ़ तभी चलता है जब इनमें से कोई इस्तेमाल में हो।',
  'app.processes.name.volume': 'सिस्टम वॉल्यूम',
  'app.processes.what.volume':
    'FluidEQ के वॉल्यूम स्लाइडरों के लिए Windows का वॉल्यूम और म्यूट देखता रहता है, और जब आप कोई स्लाइडर हिलाते हैं तो उसे सेट करता है। सिर्फ़ तभी चलता है जब कोई स्लाइडर स्क्रीन पर हो।',
  'app.processes.name.games': 'गेम की पहचान',
  'app.processes.what.games':
    'FluidEQ को बताता है कि सामने कौन-सा प्रोग्राम है, ताकि आप किसी गेम पर जाते ही उसे उसकी अपनी आवाज़ मिले। सिर्फ़ तभी चलता है जब किसी गेम की अपनी आवाज़ हो या “गेम प्रीसेट” पेज खुला हो।',
  'app.processes.name.gameCard': 'गेम सूचना',
  'app.processes.what.gameCard':
    'डेस्कटॉप पर दिखने वाली सूचना, जो बताती है कि गेम शुरू होते ही उसकी आवाज़ चालू हो गई, और गेम बंद करने पर आपकी संगीत वाली आवाज़ लौट आई। यह कुछ सेकंड दिखती है और अपने-आप बंद हो जाती है।',
  'app.processes.name.awayCard': 'नज़र से बाहर वाला सवाल',
  'app.processes.what.awayCard':
    'डेस्कटॉप पर दिखने वाली सूचना, जो वीडियो या कराओके गाना बजते समय FluidEQ के नज़र से बाहर होने पर पूछती है कि उसे बजने दिया जाए या रोककर उसकी मेमोरी खाली की जाए। यह तब तक रहती है जब तक आप जवाब न दें या विंडो वापस न लाएँ।',
  'app.processes.name.ornaments': 'विंडो की सजावट',
  'app.processes.what.ornaments':
    'वे लाइटें और चित्र जो आपकी विंडो थीम विंडो के बाहर लगाती है।',
  'app.processes.name.trayMenu': 'ट्रे मेनू',
  'app.processes.what.trayMenu':
    'टास्कबार की ट्रे में FluidEQ के आइकन का मेनू। जब तक पॉइंटर आइकन पर हो या मेनू खुला हो, तब तक यह रहता है, फिर हट जाता है।',
  'app.processes.name.outputs': 'आउटपुट निगरानी',
  'app.processes.what.outputs':
    'जब Windows बताता है कि कोई आउटपुट लगाया, हटाया या बदला गया, तो यह उसे सुनता है, ताकि FluidEQ की विंडो छिपी होने पर भी वह उस आउटपुट की प्रोफ़ाइल पर चला जाए। जब तक FluidEQ चलता है, यह भी चलता है।',
  'app.processes.name.soundCore': 'साउंड कोर',
  'app.processes.what.soundCore':
    'जब तक FluidEQ चलता है, यह ऑडियो इंजन से आपकी साउंड लागू करवाता रहता है, चाहे विंडो कुछ भी कर रही हो, और अगर FluidEQ खुद ऐसा किए बिना बंद हो जाए तो हर आउटपुट से साउंड हटा देता है। जब तक FluidEQ चलता है, यह चलता रहता है।',
  'app.processes.name.mediaWatch': 'दूसरे ऐप का मीडिया',
  'app.processes.what.mediaWatch':
    'Spotify, कोई ब्राउज़र या दूसरा प्लेयर क्या बजा रहा है, यह पढ़ता है ताकि प्लेयर बार उसे दिखा और नियंत्रित कर सके। जब FluidEQ को इसकी ज़रूरत नहीं रहती, यह बंद हो जाता है।',
  'app.processes.name.models': 'कराओके मॉडल',
  'app.processes.what.models':
    'जब कोई गाना कराओके के लिए तैयार होता है, तब आवाज़ को संगीत से अलग करता है और गायक के सुर का पीछा करता है। पहली बार ज़रूरत पड़ने पर शुरू होता है और अलग चलता है, ताकि कोई विफल मॉडल ऐप को साथ न ले डूबे।',
  'app.processes.name.libraryScan': 'लाइब्रेरी स्कैन',
  'app.processes.what.libraryScan':
    'लाइब्रेरी जब आपके संगीत फ़ोल्डर स्कैन करती है, तब उन्हें पढ़ता है: टैग, अवधि और कवर आर्ट। एक स्कैन के लिए शुरू होता है और ख़त्म होने पर बंद हो जाता है।',
  'app.processes.name.sound': 'ब्राउज़र ध्वनि',
  'app.processes.what.sound':
    'Chromium का अपना ऑडियो, ऑनलाइन मीडिया टैब और पेज की आवाज़ों के लिए। आपका संगीत इससे होकर नहीं जाता।',
  'app.processes.name.network': 'नेटवर्क',
  'app.processes.what.network':
    'अपडेट जाँच, कवर आर्ट, और ऑनलाइन मीडिया टैब जो कुछ लोड करता है। इस सूची में और कुछ भी नेटवर्क तक नहीं पहुँचता।',
  'app.processes.name.devices': 'डिवाइस सूची',
  'app.processes.what.devices':
    'जब ऐप Windows से पूछता है कि कौन-से ऑडियो डिवाइस हैं, तब Chromium इसे शुरू करता है; वही अनुरोध वीडियो डिवाइस भी गिनता है। यह कोई कैमरा नहीं खोलता और कुछ भी रिकॉर्ड नहीं करता।',
  'app.processes.name.page': 'वेब पेज',
  'app.processes.what.page':
    'ऑनलाइन मीडिया टैब में खुला एक पेज। यह इंटरफ़ेस से अलग, अपनी ही प्रोसेस में चलता है।',
  'app.processes.name.systemEngine': 'FluidEQ इंजन (Windows ऑडियो)',
  'app.processes.what.systemEngine':
    'Windows की अपनी ऑडियो सेवा के अंदर चलने वाला इक्वलाइज़र, जो इसे आपकी सुनी हर आवाज़ पर लगाता है। Windows यह सेवा आपके साउंड कार्ड के इफ़ेक्ट के साथ साझा करता है, इसलिए इसकी मेमोरी और CPU दिखाए जाते हैं पर कुल में नहीं जोड़े जाते।',
  'app.processes.name.meter': 'प्रोसेस मीटर',
  'app.processes.what.meter':
    'इस सूची के आँकड़े Task Manager की तरह मापता है, ताकि उनका जोड़ सही बैठे। यह सिर्फ़ तभी चलता है जब यह सूची खुली हो।',
  'app.processes.name.lighting': 'डायनेमिक लाइटिंग',
  'app.processes.what.lighting':
    'सीन के रंग Windows Dynamic Lighting के साथ काम करने वाले डिवाइस तक पहुँचाता है। सिर्फ़ तभी चलता है जब लाइटिंग चालू हो या उसका पेज खुला हो।',
  'app.processes.name.helper': 'सहायक सेवा',
  'app.processes.what.helper':
    'ज़रूरत पड़ने पर शुरू होने वाली Chromium सेवा। FluidEQ इसे कभी नाम लेकर नहीं माँगता।',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'GPU मेमोरी',
  'app.processes.io': 'I/O',
  'app.processes.memoryHelp':
    'हर प्रोसेस अकेले RAM में कितना रखता है, टास्क मैनेजर के मेमोरी कॉलम की तरह। जो मेमोरी कई प्रोसेस साझा करते हैं, वह किसी भी आँकड़े में नहीं है, न वहाँ, न यहाँ।',
  'app.processes.cpuHelp':
    'पिछले दो सेकंड में PC के सभी प्रोसेसरों का कितना हिस्सा, टास्क मैनेजर के विवरण टैब की तरह गिना गया।',
  'app.processes.gpuHelp':
    'पिछले दो सेकंड में सबसे व्यस्त ग्राफ़िक्स इंजन का उपयोग, टास्क मैनेजर के GPU कॉलम की तरह। नीचे, कौन सा इंजन। FluidEQ जब ढका या छोटा किया हुआ हो तो कुछ नहीं बनाता, इसलिए टास्क मैनेजर उसके ऊपर हो तो वह कॉलम 0% पर आ जाता है।',
  'app.processes.gpuMemoryHelp':
    'ग्राफ़िक्स कार्ड की अपनी मेमोरी। नीचे, कार्ड PC की RAM से कितना लेता है।',
  'app.processes.ioHelp':
    'हर सेकंड जो कुछ पढ़ा और लिखा जाता है: फ़ाइलें, और FluidEQ के प्रोसेस आपस में काम सौंपते हुए भी, जैसे इंटरफ़ेस अपनी ड्रॉइंग ग्राफ़िक्स को देता है, जो दोनों में एक-एक बार गिना जाता है। केवल डिस्क का आँकड़ा, जो टास्क मैनेजर के डिस्क कॉलम में है, Windows सिर्फ़ एडमिनिस्ट्रेटर के रूप में चलाए गए प्रोग्रामों को देता है।',
  'app.processes.megabytes': '{value} MB',
  'app.processes.megabytesPerSecond': '{value} MB/s',
  'app.processes.gpuShared': '+{value} MB साझा',
  'app.processes.started':
    'इस पंक्ति में यह भी गिना गया, जिसे इस प्रोसेस ने शुरू किया: {names}',
  'app.processes.totalLabel': 'FluidEQ कुल',
  'app.processes.totalWhat':
    'ऊपर की सभी पंक्तियाँ, Windows की ऑडियो सेवा को छोड़कर, जिसे दूसरे प्रोग्राम भी साझा करते हैं। FluidEQ जो प्रोग्राम सिर्फ़ आपके लिए खोलता है, जैसे आपका ब्राउज़र, वह FluidEQ का हिस्सा नहीं है और यहाँ नहीं दिखता।',
  'app.processes.resize':
    '{column} की चौड़ाई बदलने के लिए खींचें। उसकी अपनी चौड़ाई पर लौटाने के लिए डबल-क्लिक करें।',
  'app.processes.counted': 'हर आँकड़ा क्या गिनता है',
  'app.processes.ended': 'समाप्त',
  'app.processes.noScene': 'कोई सीन नहीं चल रहा।',
  'app.processes.sharedTag': 'कुल में नहीं',
  'app.processes.name.crashReporter': 'क्रैश रिपोर्टर',
  'app.processes.what.crashReporter':
    'Chromium का क्रैश रिपोर्टर। यह लगभग कुछ खर्च किए बिना इंतज़ार करता है और रिपोर्ट तभी लिखता है जब इनमें से कोई प्रोसेस क्रैश हो।',
  'app.processes.name.chatRelay': 'Studio चैट रिले (डेवलपमेंट)',
  'app.processes.what.chatRelay':
    'डेवलपमेंट बिल्ड के रीस्टार्ट होने के दौरान Studio की चैट चलती रखता है। इंस्टॉल की गई FluidEQ में यह नहीं होता।',
  'app.processes.name.studioChat': 'Studio चैट',
  'app.processes.what.studioChat':
    'Studio चैट के लिए काम करता आपका अपना Claude Code, उस चैट के लिए चलाया हर प्रोग्राम इसी पंक्ति में गिना गया।',
};

export default appProcesses;
