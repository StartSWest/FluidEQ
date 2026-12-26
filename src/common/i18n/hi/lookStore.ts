/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** The Store's looks; see `../en/lookStore.ts`. */
const lookStore = {
  'lookStore.place.featured': 'चुनिंदा',
  'lookStore.place.featured.blurb': 'स्टोर में नया',
  'lookStore.place.scenes': 'सीन',
  'lookStore.place.graphs': 'ग्राफ़ स्टाइल',
  'lookStore.place.graphs.blurb': 'ग्राफ़ किस स्टाइल में बनता है',
  'lookStore.place.knobs': 'नॉब',
  'lookStore.place.knobs.blurb': 'EQ, एम्प और DSP के लिए डायल',
  'lookStore.place.sliders': 'स्लाइडर',
  'lookStore.place.sliders.blurb': 'हर स्लाइडर के हैंडल',
  'lookStore.place.waves': 'ऊपरी तरंगें',
  'lookStore.place.waves.blurb': 'टाइटल बार संगीत से क्या बनाता है',
  'lookStore.place.meters': 'मीटर',
  'lookStore.place.meters.blurb': 'EQ के पास आउटपुट मीटर',
  'lookStore.waves.lead':
    'जो चल रहा है उससे टाइटल बार जो तरंग बनाता है, उसके अपने रंगों में',
  'lookStore.meters.lead':
    'साइड बार का आउटपुट मीटर, उसके अपने आकार और रंगों में',
  'lookStore.part.wave': 'ऊपरी तरंग',
  'lookStore.part.meter': 'मीटर',
  'lookStore.page.what.wave':
    'टाइटल बार संगीत से जो तरंग बनाता है, उसे बदलता है।',
  'lookStore.page.what.meter': 'साइड बार का आउटपुट मीटर बदलता है।',
  'lookStore.place.rack': 'DSP स्किन',
  'lookStore.place.rack.blurb': 'हर DSP कार्ड का फ़्रेम और मटीरियल',
  'lookStore.place.theme': 'विंडो थीम',
  'lookStore.place.theme.blurb': 'पूरी विंडो एक साथ',
  'lookStore.place.yours': 'आपके',
  'lookStore.place.yours.blurb': 'आपके लुक और सीन, हर कंप्यूटर पर',
  'lookStore.kind.rack': 'DSP स्किन',
  'lookStore.kind.theme': 'विंडो थीम',
  'lookStore.kind.newer': 'नया लुक',
  'lookStore.newer.chip': 'नए FluidEQ की ज़रूरत है',
  'lookStore.newer.note':
    'यह लुक नया FluidEQ दिखाता है। इसे लगाने के लिए ऐप अपडेट करें; यह आपका ही रहता है।',
  'lookStore.brings': 'इसमें क्या है',
  'lookStore.part.colours': 'विंडो के रंग',
  'lookStore.part.surfaces': 'विंडो की बनावट',
  'lookStore.part.frame': 'विंडो का फ्रेम',
  'lookStore.part.hand': 'अपने अंक, शीर्षक और आइकन',
  'lookStore.part.ornaments': 'विंडो की सजावट',
  'lookStore.part.pet': 'पेट के पहनने की चीज़',
  'lookStore.part.amp': 'कॉम्पैक्ट प्लेयर',
  'lookStore.part.rack': 'DSP स्किन',
  'lookStore.part.knob': 'नॉब',
  'lookStore.part.slider': 'स्लाइडर',
  'lookStore.part.pane': 'स्लाइडर के पीछे की बनावट',
  'lookStore.part.graph': 'ग्राफ़ स्टाइल',
  'lookStore.featured.title': 'चुनिंदा',
  'lookStore.graphs.lead': 'संगीत के साथ चलती ग्राफ़ की स्टाइल',
  'lookStore.knobs.lead': 'नॉब EQ, एम्प और हर DSP कार्ड के लिए डायल',
  'lookStore.sliders.lead': 'EQ के स्लाइडरों और बाकी सभी के हैंडल',
  'lookStore.rack.lead': 'DSP पेज पर नॉब वाले हर कार्ड का फ़्रेम और मटीरियल',
  'lookStore.theme.lead': 'रंग, DSP स्किन और कंट्रोल, एक साथ',
  'lookStore.default.chip': 'डिफ़ॉल्ट थीम',
  'lookStore.default.while':
    'वह थीम जिसके साथ FluidEQ खुलता है: जब तक यह डिफ़ॉल्ट है, खाते वाला कोई भी इसे लगा सकता है। हमेशा के लिए रखने को इसे ख़रीदें।',
  'lookStore.owned': 'हमेशा के लिए आपका',
  'lookStore.plus.included': 'Plus में शामिल',
  'lookStore.plus.yours': 'आपके Plus में',
  'lookStore.plus.while':
    'जब तक आपका Plus चलता है, यह आपका है। इसे हमेशा के लिए रखने के लिए खरीदें।',
  'lookStore.plus.joins': '{date} को Plus में शामिल',
  'lookStore.plus.joinsIn.one': '{count} दिन में Plus में शामिल',
  'lookStore.plus.joinsIn.few': '{count} दिन में Plus में शामिल',
  'lookStore.plus.joinsIn.many': '{count} दिन में Plus में शामिल',
  'lookStore.plus.joinsIn.other': '{count} दिन में Plus में शामिल',
  'lookStore.plus.soonIn.one':
    'इसे अभी पाएँ और यह हमेशा के लिए आपका है, या यह {count} दिन में Plus में शामिल होगा।',
  'lookStore.plus.soonIn.few':
    'इसे अभी पाएँ और यह हमेशा के लिए आपका है, या यह {count} दिन में Plus में शामिल होगा।',
  'lookStore.plus.soonIn.many':
    'इसे अभी पाएँ और यह हमेशा के लिए आपका है, या यह {count} दिन में Plus में शामिल होगा।',
  'lookStore.plus.soonIn.other':
    'इसे अभी पाएँ और यह हमेशा के लिए आपका है, या यह {count} दिन में Plus में शामिल होगा।',
  'lookStore.page.plusNote':
    'यह Plus में है: Plus या उसके मुफ़्त हफ़्ते के साथ आप इसे अभी पहन सकते हैं। क्रेडिट से यह हमेशा के लिए आपका है।',
  'lookStore.band.eyebrow': 'विंडो थीम · Plus',
  'lookStore.band.title': 'हर थीम, Plus के साथ',
  'lookStore.band.body':
    'ये पूरी विंडो सजाती हैं: हेडर, बार, पैनल, नॉब, स्लाइडर, ऊपरी तरंग और मीटर। Plus के साथ आप सभी पहन सकते हैं।',
  'lookStore.band.credits': 'या क्रेडिट से एक हमेशा के लिए रखें',
  'lookStore.plusBand.eyebrow': '{kind} · Plus',
  'lookStore.plusBand.title.knob': 'हर नॉब, Plus के साथ',
  'lookStore.plusBand.title.slider': 'हर स्लाइडर, Plus के साथ',
  'lookStore.plusBand.title.wave': 'हर ऊपरी तरंग, Plus के साथ',
  'lookStore.plusBand.title.meter': 'हर मीटर, Plus के साथ',
  'lookStore.plusBand.title.rack': 'हर DSP स्किन, Plus के साथ',
  'lookStore.plusBand.title.graph': 'हर ग्राफ़ स्टाइल, Plus के साथ',
  'lookStore.plusBand.body':
    'Plus के साथ आप इनमें से कोई भी पहन सकते हैं, और हर नया उस दिन से जब वह Plus में आता है।',
  'lookStore.plusBand.credits':
    'या उसके कार्ड से क्रेडिट देकर कोई एक हमेशा के लिए रखें।',
  'lookStore.parade.body':
    'सबसे नया सीन और हर तरह के लुक में सबसे नया, विंडो थीम से मीटर तक।',
  'lookStore.parade.scenes': 'सीन देखें',
  'lookStore.parade.themes': 'विंडो थीम देखें',
  'lookStore.parade.previous': 'पिछला',
  'lookStore.parade.next': 'अगला',
  'lookStore.band.trialNote':
    'कार्ड की ज़रूरत नहीं। यह अपने आप खत्म होता है और कुछ नहीं लिया जाता।',
  'lookStore.band.previous': 'पिछली थीम',
  'lookStore.band.next': 'अगली थीम',
  'lookStore.arrival.title': 'आप {name} पहने हुए हैं',
  'lookStore.arrival.back': 'स्टोर पर वापस जाएँ',
  'lookStore.soon.title': 'जल्द आ रहा है',
  'lookStore.soon.on': '{date} को आएगा',
  'lookStore.soon.yours': 'आपका · {date} को आएगा',
  'lookStore.soon.note':
    '{date} को आएगा। अभी लें, तो यह आपका है और उसी दिन आएगा।',
  'lookStore.soon.mine': 'यह आपका है। {date} को आएगा।',
  'lookStore.plus.soon':
    'इसे हमेशा के लिए रखने के लिए अभी खरीदें, या यह {date} को Plus में शामिल होगा।',
  'lookStore.shelfParade.title.theme': 'सबसे नई विंडो थीम',
  'lookStore.shelfParade.title.rack': 'सबसे नई DSP स्किन',
  'lookStore.shelfParade.title.knob': 'सबसे नए नॉब',
  'lookStore.shelfParade.title.slider': 'सबसे नए स्लाइडर',
  'lookStore.shelfParade.title.graph': 'सबसे नई ग्राफ़ स्टाइल',
  'lookStore.shelfParade.title.wave': 'सबसे नई ऊपरी तरंगें',
  'lookStore.shelfParade.title.meter': 'सबसे नए मीटर',
  'lookStore.shelfParade.title.scene': 'सबसे नए सीन',
  'lookStore.shelfParade.body.scene':
    'FluidEQ और समुदाय के सबसे नए सीन, सबसे नए पहले।',
  'lookStore.new': 'नया',
  'lookStore.notice.title': 'स्टोर में नया: {name}',
  'lookStore.notice.yours': 'यह आपके Plus में है: इसे अभी इस्तेमाल करें।',
  'lookStore.notice.see': 'देखें',
  'lookStore.notice.manyTitle': 'स्टोर में नया ({count})',
  'lookStore.notice.manyMore': '{names} और {count} और',
  'lookStore.notice.seeAll': 'देखें',
  'lookStore.open': '{name} देखें',
  'lookStore.kind.scene': 'सीन',
  'lookStore.featured.seeAll': 'सभी देखें',
  'lookStore.coming.title': 'लुक आ रहे हैं',
  'lookStore.coming.body':
    'स्टोर के खुलते ही यह शेल्फ़ भर जाएगी। सीन अभी तैयार हैं।',
  'lookStore.coming.scenes': 'सीन देखें',
  'lookStore.search': 'नाम से खोजें',
  'lookStore.search.clear': 'खोज साफ़ करें',
  'lookStore.failed':
    'स्टोर तक नहीं पहुँच सके। कनेक्शन जाँचें और फिर से कोशिश करें।',
  'lookStore.retry': 'फिर से कोशिश करें',
  'lookStore.worn.title': 'रूप',
  'lookStore.worn.own': 'FluidEQ का अपना',
  'lookStore.worn.choose': 'चुनें',
  'lookStore.worn.takeOff': '{name} हटाएँ',
  'lookStore.worn.themePart': '{name} वाले पर लौटें',
  'lookStore.worn.themeBrightness': '{name} की चमक पर लौटें',
  'lookStore.worn.themeKeepsDark': '{name} विंडो को गहरा रखता है',
  'lookStore.worn.themeKeepsLight': '{name} विंडो को हल्का रखता है',
  'lookStore.worn.themeTint': '{name} की रंगत पर लौटें',
  'lookStore.page.back': 'वापस',
  'lookStore.page.photos':
    'FluidEQ की अपनी विंडो की तस्वीरें, यह लुक पहने हुए। लुक आपका होते ही आपके कंप्यूटर पर आ जाता है।',
  'lookStore.page.photo': 'तस्वीर {number} / {count}',
  'lookStore.page.what.theme': 'एक क्लिक, और पूरी विंडो कहीं और।',
  'lookStore.page.what.rackWhole':
    'हर फ़िल्टर को अपने अलग उपकरण के रूप में दिखाता है: DSP के, माइक के और आपके गेम के।',
  'lookStore.page.what.rack':
    'DSP के हर कार्ड को सजाता है: उसका फ़्रेम और उसकी सामग्री।',
  'lookStore.page.what.knob': 'हर नॉब बदलता है: EQ, ऐम्प और हर इफ़ेक्ट के।',
  'lookStore.page.what.slider':
    'हर स्लाइडर का हैंडल बदलता है: EQ और हर इफ़ेक्ट के।',
  'lookStore.page.what.graph':
    'EQ ग्राफ़ कैसे बनता है, यह बदलता है: उसके बार, रंग और चमक।',
  'lookStore.page.sides': 'आपकी विंडो में',
  'lookStore.page.pictures': 'तस्वीरें',
  'lookStore.page.side.dark': 'डार्क विंडो',
  'lookStore.page.side.light': 'लाइट विंडो',
  'lookStore.page.buy': 'खरीदें · {credits}',
  'lookStore.page.wear': 'लगाएँ',
  'lookStore.card.wear': '{name} लगाएँ',
  'lookStore.card.buy': 'खरीदें',
  'lookStore.card.buyName': '{name} खरीदें · {credits}',
  'lookStore.page.worn': 'अभी लगा है',
  'lookStore.page.takeOff': 'हटाएँ',
  'lookStore.page.downloading': 'इस कंप्यूटर पर आ रहा है…',
  'lookStore.page.fetchFailed': 'यह इस कंप्यूटर पर नहीं आ सका।',
  'lookStore.page.fetchPaused':
    'आज के लिए डाउनलोड रुके हुए हैं। वे फिर शुरू होते ही यह आ जाएगा।',
  'lookStore.page.offSale': 'अब बिकता नहीं। आपका, आपका ही रहेगा।',
  'lookStore.buy.title': '{name} खरीदें',
  'lookStore.buy.lead':
    'FluidEQ के लिए एक लुक, हर उस कंप्यूटर पर हमेशा के लिए आपका जिस पर आप साइन इन करते हैं।',
  'lookStore.buy.keep': 'हमेशा के लिए आपका, हर कंप्यूटर पर',
  'lookStore.buy.notPlus':
    'यह Plus नहीं है: आप इसे एक बार खरीदते हैं, और यह आपका है।',
  'lookStore.packs.title': '{name} के लिए क्रेडिट लें',
  'lookStore.packs.lead':
    '{name} की कीमत {price} है और आपके पास {balance} हैं। क्रेडिट का एक पैक इसे दिलाता है, और और सीन व लुक के लिए बहुत कुछ बचता है।',
  'lookStore.buy.use': 'खरीदें · {credits}',
  'lookStore.buy.buying': 'खरीदा जा रहा है…',
  'lookStore.buy.priceChanged':
    'इसकी कीमत अभी बदली है। खरीदने से पहले इसे फिर से देखें।',
  'lookStore.buy.gone': 'यह लुक अब बिकता नहीं।',
  'lookStore.yours.title': 'आपके',
  'lookStore.yours.lead':
    'आपका हर लुक और सीन, हर उस कंप्यूटर पर तैयार जिस पर आप साइन इन करते हैं',
  'lookStore.yours.none': 'आप जो लुक और सीन लेंगे, वे यहाँ दिखेंगे।',
  'lookStore.yours.kinds': 'प्रकार',
  'lookStore.yours.allKinds': 'सभी प्रकार',
  'lookStore.sort.liked': 'सबसे ज़्यादा पसंद',
  'lookStore.sort.new': 'सबसे नए',
  'lookStore.liked.lead': 'जो सबसे ज़्यादा पसंद है और जो अभी आया है',
  'lookStore.liked.eyebrow': 'सबसे ज़्यादा पसंद',
  'lookStore.liked.title': 'जो सबसे ज़्यादा पसंद है',
  'lookStore.liked.body':
    'पिछले 30 दिनों में सबसे ज़्यादा पसंद किए गए, हर तरह का एक।',
  'lookStore.arrivals.title': 'अभी आए',
  'lookStore.like.offline':
    'आपकी पसंद सेव नहीं हुई। कनेक्शन जाँचें और फिर कोशिश करें।',
  'lookStore.scenes.create': 'सीन बनाएँ',
  'lookStore.scenes.createHint': 'Studio में अपना सीन बनाएँ',
};

export default lookStore;
