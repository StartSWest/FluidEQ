/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'रिकॉर्ड किए गए कमरे',
  'dsp.room.recorded.mine': 'मेरे कमरे',
  'dsp.room.recorded.library': 'कमरों की लाइब्रेरी',
  'dsp.room.recorded.hint':
    'असली कमरे, जैसे उनमें बैठे व्यक्ति ने उनके स्पीकर सुने।',
  'dsp.room.recorded.stereo': 'स्टीरियो',
  'dsp.room.recorded.count': '{count} स्पीकर',
  'dsp.room.recorded.own': 'आपकी अपनी रिकॉर्डिंग',
  'dsp.room.recorded.where': 'कहाँ',
  'dsp.room.recorded.speakers': 'स्पीकर',
  'dsp.room.recorded.reverb': 'गूँज',
  'dsp.room.recorded.recordedWith': 'किससे रिकॉर्ड किया',
  'dsp.room.recorded.credit': 'श्रेय',
  'dsp.room.recorded.adapted': '{names}। FluidEQ के लिए ढाला गया।',
  'dsp.room.recorded.licence': 'लाइसेंस',
  'dsp.room.recorded.use': 'यह कमरा इस्तेमाल करें',
  'dsp.room.recorded.pickFiles': 'फ़ाइलें चुनें',
  'dsp.room.recorded.pickFolder': 'फ़ोल्डर चुनें',
  'dsp.room.recorded.pickHint':
    'WAV फ़ाइलें, उनका फ़ोल्डर, HeSuVi या Impulcifer की फ़ाइल, या Equalizer APO का कॉन्फ़िग।',
  'dsp.room.recorded.empty': 'अभी आपका कोई कमरा नहीं है',
  'dsp.room.recorded.mirrored': 'सामने वाले स्पीकर से बनाया गया',
  'dsp.room.recorded.leftOut':
    'इस कॉन्फ़िग का इक्वलाइज़र कमरे का हिस्सा नहीं है, इसलिए छोड़ दिया गया।',
  'dsp.room.recorded.name': 'नाम',
  'dsp.room.recorded.dummyHead': 'नकली सिर',
  'dsp.room.recorded.ownEars': 'मेरे अपने कान, हेडफ़ोन पहले से सुधारे हुए',
  'dsp.room.recorded.save': 'सहेजें और इस्तेमाल करें',
  'dsp.room.recorded.remove': 'हटाएँ',
  'dsp.room.recorded.doubled':
    'यह कमरा आपके हेडफ़ोन को पहले ही सुधारता है, और हेडफ़ोन सुधार भी चालू है।',
  'dsp.room.recorded.resting':
    'दूरी, आकार, दीवारें, सिर और स्पीकर की जगह रिकॉर्डिंग से आती हैं।',
  'dsp.room.recorded.missing': 'इस कमरे की रिकॉर्डिंग नहीं मिली',
  'dsp.room.recorded.engineOld':
    'रिकॉर्ड किए गए कमरों के लिए सबसे नया FluidEQ Engine चाहिए। इंजन अपडेट होते ही कमरा शुरू हो जाएगा।',
  'dsp.room.recorded.refused.oneEar':
    'इस फ़ाइल में हर स्पीकर का एक ही चैनल है। कमरे को दो चाहिए: हर कान के लिए एक।',
  'dsp.room.recorded.refused.channels':
    'इस फ़ाइल के चैनलों की संख्या FluidEQ के जाने किसी भी तरह के कमरे से मेल नहीं खाती।',
  'dsp.room.recorded.refused.mixed':
    'ये फ़ाइलें एक ही कमरे की नहीं हैं: इनके सैंपल रेट या चैनल अलग हैं।',
  'dsp.room.recorded.refused.noFront':
    'इस रिकॉर्डिंग में सामने स्पीकर की जोड़ी नहीं है।',
  'dsp.room.recorded.refused.noRoom': 'यह कॉन्फ़िग कोई कमरा नहीं बनाता।',
  'dsp.room.recorded.refused.network':
    'यह कॉन्फ़िग नेटवर्क की एक फ़ाइल की ओर इशारा करता है, जिसे FluidEQ नहीं खोलता।',
  'dsp.room.recorded.refused.missingFile':
    'इस कमरे की ज़रूरी एक फ़ाइल अपनी जगह पर नहीं है।',
  'dsp.room.recorded.refused.noFiles': 'यहाँ कोई WAV फ़ाइल नहीं है।',
  'dsp.room.recorded.refused.tooLarge': 'यह कमरा होने के लिए बहुत बड़ी है।',
};
