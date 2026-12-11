/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ's page (`dsp.knobEq.*`), its five sound textures and its
 * profiles' names, in a file of their own as the Dynamics stage's are. Its
 * ranges, Gain, Freq and Texture are the words the rack already has
 * (`eq.tone.*`, `dsp.eq.gain`, `dsp.exciter.bandFreq`,
 * `dsp.exciter.texture`).
 */
export default {
  'dsp.knobEq.title': 'नॉब EQ',
  'dsp.knobEq.description':
    'कान से बजाया जाने वाला इक्वलाइज़र: बेस, मिड और ट्रेबल नॉब पर, और एनालॉग रंगत के लिए बनावट। यह कोई देरी नहीं जोड़ता।',
  'dsp.knobEq.engineOld':
    'नॉब EQ को सबसे नया FluidEQ Engine चाहिए। रैक का बाकी हिस्सा चल रहा है; इंजन अपडेट होते ही यह फ़िल्टर शुरू हो जाएगा।',
  'dsp.knobEq.focus': 'फ़ोकस',
  'dsp.knobEq.meters': 'आउटपुट स्तर, बायाँ और दायाँ',
  'dsp.knobEq.voices': 'ध्वनि बनावट',
  'dsp.knobEq.voice.valve': 'वाल्व',
  'dsp.knobEq.voice.tape': 'टेप',
  'dsp.knobEq.voice.iron': 'आयरन',
  'dsp.knobEq.voice.transistor': 'ट्रांज़िस्टर',
  'dsp.knobEq.voice.silk': 'सिल्क',
  'dsp.knobEq.voiceHint.valve':
    'गर्म और गोल: आवाज़ और बेस को भरा-पूरा करता है।',
  'dsp.knobEq.voiceHint.tape':
    'चोटियों और कड़े ट्रेबल को नरम करता है और मिक्स को जोड़े रखता है।',
  'dsp.knobEq.voiceHint.iron': 'बेस में वज़न और धमक, ज़्यादा घने मिड।',
  'dsp.knobEq.voiceHint.transistor':
    'साफ़ और तेज़ शुरुआत वाला: ज़्यादा उपस्थिति और धार।',
  'dsp.knobEq.voiceHint.silk': 'ऊपरी सिरे पर महीन चमक: बिना कड़ेपन की हवा।',
  'dsp.knobEqPreset.warmVinyl': 'गर्म विनाइल',
  'dsp.knobEqPreset.tapeDeck': 'टेप डेक',
  'dsp.knobEqPreset.bigIron': 'भारी आयरन',
  'dsp.knobEqPreset.radioVoice': 'रेडियो आवाज़',
  'dsp.knobEqPreset.openAir': 'खुली हवा',
  'dsp.knobEqPreset.loudness': 'लाउडनेस',
  'dsp.knobEqPreset.punchyBass': 'दमदार बेस',
};
