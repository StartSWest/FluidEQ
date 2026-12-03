/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Curve filter's card, on the DSP page and in the Gaming Lab alike
 * (Ivan, 2026-12-02, "One Curve filter"), and the rail's mark on a filter
 * changed since its preset was picked. In a file of its own, as the other
 * stages' are: `dsp.ts` is past the size this project allows.
 */
export default {
  'dsp.curve.title': 'कर्व',
  'dsp.curve.startFrom': 'यहाँ से शुरू करें',
  'dsp.curve.startFromHint':
    'किसी जॉनर प्रीसेट, गेमिंग प्रोफ़ाइल या मेरे कर्व में से किसी एक का कर्व लोड करें',
  'dsp.curve.group.presets': 'जॉनर प्रीसेट',
  'dsp.curve.group.saved': 'आपके प्रीसेट',
  'dsp.curve.group.gaming': 'गेमिंग प्रोफ़ाइलें',
  'dsp.curve.group.mine': 'मेरे कर्व',
  'dsp.curve.changedFrom': '{name} से बदला गया',
  'dsp.curve.putBack': '{name} का कर्व पहले जैसा लौटाएँ',
  'dsp.curve.strength': 'तीव्रता',
  'dsp.curve.addBand': 'बैंड जोड़ें',
  'dsp.curve.removeBand': 'बैंड हटाएँ',
  'dsp.curve.bands': 'कर्व के बैंड',
  'dsp.curve.empty':
    'कोई कर्व नहीं चल रहा। किसी जॉनर प्रीसेट, गेमिंग प्रोफ़ाइल या मेरे कर्व में से किसी एक से शुरू करें।',
  'dsp.curve.descPlaying':
    '{name} का टोन, आपके EQ के ऊपर बजता हुआ। बदलने के लिए कोई बिंदु खींचें।',
  'dsp.curve.descChanged':
    '{name} का टोन, बदला हुआ। डैश वाली रेखा दिखाती है कि {name} कैसा आया था।',
  'dsp.curve.descDraft':
    'आपकी कॉपी का कर्व। प्रीसेट सहेजें दबाने तक कुछ भी नहीं रखा जाता।',
  'dsp.curve.descGame':
    '{name}, इस गेम की कॉपी। यहाँ जो बदलेंगे वह {game} के साथ रहेगा।',
  'dsp.curve.descNone': 'किसी प्रीसेट या गेम का टोन, आपके EQ के ऊपर बजता हुआ।',
  'dsp.rail.changed': 'प्रीसेट चुनने के बाद बदला गया',
};
