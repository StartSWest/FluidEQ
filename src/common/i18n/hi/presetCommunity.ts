/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** प्रीसेट टैब में चुनिंदा और समुदाय। देखें `en/presetCommunity.ts`। */
export default {
  'presetCommunity.fromPeople': 'लोगों से',
  'presetCommunity.featured': 'चुनिंदा',
  'presetCommunity.community': 'समुदाय',
  'presetCommunity.pick': 'FluidEQ की पसंद',
  'presetCommunity.member': 'एक FluidEQ सदस्य',

  'presetCommunity.sort.label': 'क्रम',
  'presetCommunity.sort.top': 'सबसे पसंदीदा',
  'presetCommunity.sort.new': 'नए',
  'presetCommunity.sort.week': 'इस हफ़्ते',

  'presetCommunity.likes':
    'पसंद: {count}। पसंद का मतलब है चार या पाँच सितारों की रेटिंग।',
  'presetCommunity.byline': '{author} ने साझा किया · {date}',
  'presetCommunity.trying':
    'अभी यही बज रहा है। कोई दूसरा चुनते ही आपकी आवाज़ लौट आएगी।',
  'presetCommunity.cantTry':
    'आपका EQ Equalizer APO की अपनी फ़ाइल में बदला गया है, इसे आज़माने से वह बदलाव खो जाएगा। सुनने के लिए प्रीसेट जोड़ें।',
  'presetCommunity.inYours': 'पहले से आपके में है',
  'presetCommunity.copyLink': 'लिंक कॉपी करें',
  'presetCommunity.linkCopied': 'लिंक कॉपी हो गया',
  'presetCommunity.report': 'इस प्रीसेट की रिपोर्ट करें',
  'presetCommunity.reported': 'रिपोर्ट की गई',
  'presetCommunity.more': 'और',
  'presetCommunity.searching': 'समुदाय में खोजा जा रहा है…',

  'presetCommunity.loading': 'FluidEQ से प्रीसेट लाए जा रहे हैं…',
  'presetCommunity.offline':
    'FluidEQ अपने सर्वर तक नहीं पहुँच पाया। कनेक्शन जाँचें और फिर कोशिश करें।',
  'presetCommunity.retry': 'फिर कोशिश करें',
  'presetCommunity.empty':
    'यहाँ अभी कुछ नहीं है। अपना कोई प्रीसेट साझा करें: आपके में उसका ⋯ मेन्यू खोलें और समुदाय में दिखाएँ चुनें।',
  'presetCommunity.emptyWeek':
    'इस हफ़्ते अभी कुछ साझा नहीं हुआ। बाकी सबसे पसंदीदा और नए में है।',

  'presetCommunity.list': 'समुदाय में दिखाएँ',
  'presetCommunity.unlist': 'समुदाय से हटाएँ',
  'presetCommunity.listed': 'समुदाय में है',
  'presetCommunity.listedHint':
    'सदस्य इसे समुदाय में आपके नाम के साथ पाते हैं। जब चाहें हटा दें।',
  'presetCommunity.notListed':
    'इसे सिर्फ़ लिंक वाले लोग देखते हैं। हर सदस्य तक पहुँचाने के लिए इसे समुदाय में दिखाएँ।',
  'presetCommunity.listing': 'सहेजा जा रहा है…',
  'presetCommunity.unlisted': 'समुदाय से हटा दिया',
  'presetCommunity.notYours':
    'यह किसी दूसरे सदस्य के लिंक से आया है, इसलिए इसे साझा करना उन्हीं का काम है।',
  'presetCommunity.hidden':
    'FluidEQ इसकी रिपोर्टें देख रहा है, तब तक यह छिपा है। रखा गया तो लौट आएगा।',
} as const;
