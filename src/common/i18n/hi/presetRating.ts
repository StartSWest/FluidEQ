/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** साझा प्रीसेट की रेटिंग, समीक्षाएँ और रिपोर्ट। देखें `en/presetRating.ts`। */
export default {
  'presetRating.reportPreset': 'प्रीसेट रिपोर्ट करें',
  'presetRating.reportedPreset': 'आपने यह प्रीसेट रिपोर्ट किया है',

  'presetRating.cancel': 'रद्द करें',

  'presetRating.error.suspended': 'यह अकाउंट अभी रेट या रिपोर्ट नहीं कर सकता।',
  'presetRating.error.own': 'यह आपका अपना प्रीसेट है।',
  'presetRating.error.takenDown': 'इस प्रीसेट की आपकी रेटिंग हटा दी गई।',
  'presetRating.error.rateLimited':
    'इस घंटे बहुत ज़्यादा हो गईं। बाद में कोशिश करें।',
  'presetRating.error.hasLink': 'लिंक हटाएँ: समीक्षाओं में पते नहीं होते।',
  'presetRating.error.tooLong': 'ज़्यादा से ज़्यादा 280 अक्षर।',
  'presetRating.error.missing': 'यह प्रीसेट अब साझा नहीं है।',
  'presetRating.error.offline': 'FluidEQ के सर्वर से कोई जवाब नहीं।',

  'presetRating.reportTitle': '{name} रिपोर्ट करें',
  'presetRating.reportReviewTitle': 'यह समीक्षा रिपोर्ट करें',
  'presetRating.reportLead':
    'बताइए क्या गलत है। लेखक नहीं देखेगा कि किसने भेजा।',
  'presetRating.reason.loud': 'बहुत तेज़ या चुभने वाला',
  'presetRating.reason.loudHint':
    'सुनने में तकलीफ़ होती है, या बहुत क्लिप करता है',
  'presetRating.reason.offensive': 'आपत्तिजनक नाम या शब्द',
  'presetRating.reason.offensiveHint': 'नफ़रत, उत्पीड़न या वयस्क सामग्री',
  'presetRating.reason.copied': 'किसी और से कॉपी किया',
  'presetRating.reason.copiedHint': 'किसी और का प्रीसेट अपना बताकर डाला',
  'presetRating.reason.spam': 'स्पैम या विज्ञापन',
  'presetRating.reason.spamHint': 'कुछ बेचने वाला नाम या समीक्षा',
  'presetRating.reportNote': 'तीन रिपोर्ट इसे जाँच होने तक छिपा देती हैं।',
  'presetRating.send': 'रिपोर्ट भेजें',
  'presetRating.sending': 'भेजा जा रहा है…',
} as const;
