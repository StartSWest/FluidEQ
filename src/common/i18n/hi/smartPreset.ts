/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const smartPreset = {
  'smartPreset.title': 'Smart EQ',
  'smartPreset.label': 'Smart EQ: FluidEQ का बनाया प्रीसेट',
  'smartPreset.sides': 'कौन ट्यून करे',
  'smartPreset.where': 'FluidEQ के अपने नियम · बिना AI',
  'smartPreset.noAi': 'AI नहीं है? Smart EQ प्रीसेट बनाता है',
  'smartPreset.row.key': 'बिना AI',
  'smartPreset.row.hint':
    'FluidEQ इसे मापता है और अपने नियमों से इसके लिए पूरा प्रीसेट बनाता है',
  'smartPreset.empty.title':
    'किसी रिकॉर्ड के लिए पूरा प्रीसेट, FluidEQ का बनाया।',
  'smartPreset.empty.body':
    'यह रिकॉर्ड को मापता है, उसकी शैली पढ़ता है और उसके लिए कर्व और फ़िल्टर सेट करता है। कुछ लिखना नहीं, कोई AI नहीं।',
  'smartPreset.empty.playing': 'जो गाना चल रहा है',
  'smartPreset.empty.playingNone': 'अपनी लाइब्रेरी का कोई गाना चलाइए',
  'smartPreset.empty.library':
    'या लाइब्रेरी में किसी गाने या एल्बम पर राइट-क्लिक करके Smart EQ चुनिए।',
  'smartPreset.empty.fine':
    'आपकी अपनी फ़ाइलों के माप और FluidEQ के शैली प्रीसेट से बनता है। “कम तीखा” जैसी बातों के लिए AI से ट्यून कीजिए का उपयोग कीजिए।',
  'smartPreset.step.measure': 'रिकॉर्ड मापना',
  'smartPreset.step.style': 'शैली पढ़ना',
  'smartPreset.step.build': 'कर्व और फ़िल्टर बनाना',
  'smartPreset.step.check': 'उसके गानों पर जाँचना',
  'smartPreset.progress.starting': 'मापना शुरू हो रहा है',
  'smartPreset.progress.building': 'प्रीसेट बन रहा है',
  'smartPreset.progress.checking': '{title} पर जाँच हो रही है',
  'smartPreset.measured.songs': '{total} में से {count} गाने',
  'smartPreset.style.label': 'शैली',
  'smartPreset.style.none': 'कोई शैली नहीं',
  'smartPreset.style.noneHint': 'केवल माप से बना',
  'smartPreset.style.hint': 'वह शैली प्रीसेट जिससे यह शुरू होता है',
  'smartPreset.style.fromTags': 'रिकॉर्ड के टैग से पढ़ी गई',
  'smartPreset.style.fromYou': 'आपकी चुनी हुई',
  'smartPreset.style.fromNone': 'टैग में कोई शैली नहीं: केवल माप से बना',
  'smartPreset.retouch.tone': 'टोन',
  'smartPreset.retouch.warmer': 'और गर्म',
  'smartPreset.retouch.brighter': 'और चमकदार',
  'smartPreset.retouch.bass': 'बास',
  'smartPreset.retouch.lessBass': 'कम बास',
  'smartPreset.retouch.moreBass': 'ज़्यादा बास',
  'smartPreset.retouch.strength': 'ज़ोर',
  'smartPreset.retouch.gentler': 'और हल्का',
  'smartPreset.retouch.stronger': 'और तेज़',
  'smartPreset.retouch.note':
    'हर सुधार पर प्रीसेट दोबारा बनता और जाँचा जाता है।',
  'smartPreset.why.excess': 'इस रिकॉर्ड में यहाँ संतुलन से {db} dB ज़्यादा है।',
  'smartPreset.why.lack': 'इस रिकॉर्ड में यहाँ संतुलन से {db} dB कम है।',
  'smartPreset.why.retouch': 'आपका सुधार: {name}।',
  'smartPreset.why.style': 'इस शैली की अपनी बनावट।',
  'smartPreset.why.styleHalved':
    'इस शैली की बनावट, आधी: रिकॉर्ड बहुत ज़्यादा लिमिट किया हुआ है।',
  'smartPreset.why.wide':
    'पहले से चौड़ा: किनारे केंद्र से {db} dB नीचे हैं। और चौड़ा नहीं किया गया।',
  'smartPreset.why.bright':
    'ऊपरी हिस्सा पहले से संतुलन से {db} dB ऊपर है: हार्मोनिक्स नहीं जोड़े गए।',
  'smartPreset.why.deep':
    'निचला हिस्सा पहले से संतुलन से {db} dB ऊपर है: बास नहीं बनाया गया।',
  'smartPreset.why.sibilant':
    'स-ध्वनि वाला हिस्सा अपने नीचे की प्रेज़ेंस से {db} dB ऊपर है।',
  'smartPreset.why.louder': 'यह आपकी आवाज़ से {lu} LU तेज़ था: घटा दिया गया।',
  'smartPreset.why.quieter': 'यह आपकी आवाज़ से {lu} LU धीमा था: बढ़ा दिया गया।',
  'smartPreset.why.peak': 'पीक {dbtp} dBTP तक पहुँचा: सीलिंग घटा दी गई।',
  'smartPreset.note.missed': 'खोले नहीं जा सके: {titles}।',
  'smartPreset.note.unjudged':
    'टोन परखने के लिए आवाज़ बहुत कम है: कर्व शैली का अपना है।',
  'smartPreset.note.compromise':
    'इसके गानों में {db} dB तक का अंतर है: सबके लिए एक प्रीसेट एक समझौता है।',
  'smartPreset.note.asItIs':
    'यह रिकॉर्ड संतुलन पर है: शैली का प्रीसेट जैसा है वैसा ही ठीक बैठता है।',
  'smartPreset.failed.notFound': 'वह रिकॉर्ड अब लाइब्रेरी में नहीं है।',
  'smartPreset.failed.noHost':
    'मापने के लिए FluidEQ का प्लेयर शुरू नहीं हो सका।',
  'smartPreset.failed.unreadable':
    'इसकी फ़ाइलें नहीं खुल सकीं: शायद वे हटाई गई हैं।',
  'smartPreset.failed.cancelled': 'रद्द किया गया। कुछ नहीं बदला।',
  'smartPreset.failed.failed': 'माप पूरा नहीं हुआ।',
  'smartPreset.again': 'फिर कोशिश कीजिए',
  'smartPreset.auto.make': 'Smart EQ से ट्यून कीजिए',
  'smartPreset.auto.hint':
    'रिकॉर्ड को मापता है और उसके लिए पूरा प्रीसेट बनाता है: कर्व और फ़िल्टर। बिना AI के।',
  'smartPreset.auto.album': 'इसका एल्बम',
  'smartPreset.graph.measuring': 'माप रहा है {percent}%',
  'smartPreset.graph.checking': 'प्रीसेट जाँच रहा है',
  'smartPreset.graph.done': 'ड्राफ़्ट चल रहा है',
} as const;

export default smartPreset;
