/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'सुविधाएँ',
  'features.preset.everything': 'सब कुछ',
  'features.preset.audio': 'केवल ऑडियो प्रोसेसिंग',
  'features.preset.headphone': 'केवल हेडफ़ोन EQ',
  'features.preset.own': 'आपकी अपनी पसंद',
  'features.fixed': 'EQ और ऑडियो इंजन',
  'features.always': 'हमेशा चालू',
  'features.stops.dsp':
    'बंद: DSP इफ़ेक्ट ध्वनि को प्रोसेस करना बंद कर देते हैं',
  'features.stops.mic': 'बंद: आपका माइक्रोफ़ोन बिना इफ़ेक्ट के सुनाई देता है',
  'features.stops.games': 'बंद: कोई नहीं देखता कि कौन-सा गेम खुला है',
  'features.stops.library':
    'बंद: न संगीत फ़ोल्डर की स्कैनिंग, न म्यूज़िक प्लेयर',
  'features.stops.karaoke': 'बंद: न गानों का अलगाव, न स्टेज',
  'features.stops.video': 'बंद: इसका अंतर्निहित ब्राउज़र कभी शुरू नहीं होता',
  'features.stops.share': 'बंद: न नेटवर्क कनेक्शन, न साझा करने की सेवा',
  'features.offFree': 'बंद: कुछ भी खर्च नहीं',
  'features.welcome.eyebrow': '{product} में आपका स्वागत है',
  'features.welcome.title': 'आप इसका उपयोग किसलिए करेंगे?',
  'features.welcome.body':
    'जो आप बंद छोड़ते हैं, वह न कोई टैब लेता है, न मेमोरी, न प्रोसेसर का समय। EQ और ऑडियो इंजन हमेशा चालू रहते हैं। आप इसे कभी भी मुख्य मेनू से बदल सकते हैं।',
  'features.welcome.each': 'एक-एक करके चुनें',
  'features.welcome.start': 'शुरू करें',
  'features.preset.player': 'ध्वनि और प्लेयर',
  'features.presetFor.everything': 'पूरे FluidEQ के लिए: सभी हिस्से चालू',
  'features.presetFor.player':
    'अपना संगीत सुनने के लिए: पूरी ध्वनि, लाइब्रेरी और कराओके',
  'features.presetFor.audio':
    'हर प्रोग्राम की ध्वनि ट्यून करने के लिए: EQ, DSP, माइक और गेमिंग लैब',
  'features.presetFor.headphone': 'केवल सुधरे हुए हेडफ़ोन के लिए: सिर्फ़ EQ',
  'features.dspOff.hint': 'DSP बंद: {rack}',
  'features.dspOff.notes':
    'DSP बंद है, इसलिए इस प्रीसेट का रैक नहीं चल रहा। इसका कर्व मुख्य EQ में चलता रहता है।',
  'features.dspOff.turnOn': 'पूरी ध्वनि के लिए DSP चालू करें',
  'features.dspOff.editing':
    'DSP बंद है: आप केवल कर्व संपादित कर रहे हैं। रैक जैसा है वैसा रहता है, DSP चालू होने के लिए।',
  'features.dspOff.browse': 'प्रीसेट देखें',
};
