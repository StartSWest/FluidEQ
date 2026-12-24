/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/** The Look Designer, the support panel, the creature and its game. */
import { Dictionary } from '../en';

const look: Partial<Dictionary> = {
  'look.textureStyle': 'बनावट',
  'look.texture.none': 'सादा',
  'look.texture.hatch': 'तिरछी रेखाएँ',
  'look.texture.crosshatch': 'क्रॉस-हैच',
  'look.texture.rules': 'रेखाएँ',
  'look.texture.pinstripe': 'पतली धारियाँ',
  'look.texture.dots': 'बिंदु',
  'look.texture.grid': 'ग्रिड',
  'look.texture.weave': 'बुनाई',
  'look.texture.scales': 'शल्क',
  'look.texture.chevron': 'शेवरॉन',
  'look.texture.static': 'दाना',
  'look.texture.bricks': 'ईंटें',
  'look.texture.honeycomb': 'मधुकोश',
  'look.texture.waves': 'लहरें',
  'look.texture.speakers': 'स्पीकर',
  'look.texture.image': 'तस्वीर',
  'look.texture.replace': 'तस्वीर बदलें',
  'look.texture.fit': 'फ़िट',
  'look.texture.fit.cover': 'पूरी तस्वीर',
  'look.texture.fit.tile': 'टाइल में',
  'look.texture.tileSize': 'टाइल का आकार',
  'look.texture.motion': 'संगीत के साथ चलता है',
  'look.texture.motionHint':
    'संगीत के उठने और हर बीट पर थोड़ा तेज़, धीरे-धीरे बहता है। गति कम होने पर स्थिर रहता है।',
  'look.texture.tooBig':
    'यह तस्वीर सहेजने के लिए बहुत बड़ी है। कोई छोटी आज़माएँ।',
  'look.texture.unreadable': 'यह फ़ाइल तस्वीर के रूप में नहीं पढ़ी जा सकी।',
  'look.channels': 'चैनल',
  'look.channels.joined': 'एक साथ',
  'look.channels.split': 'बायाँ और दायाँ',
  'look.fineDetail': 'बारीक विवरण',
  'look.fineDetailHint':
    'हर सुर और हर ओवरटोन अलग, सबसे तेज़ वालों की आवृत्ति के साथ।',
  'look.edit': 'रूप संपादित करें',
  'look.close': 'रूप संपादक बंद करें',
  'look.closeHint': 'बिना सहेजे बंद करें (Esc)',
  'look.pickForm': 'ऊपर चयनक से आकार चुनें या Space दबाएँ।',
  'look.colourBy': 'रंग का आधार',
  'look.palette.cycle': 'रंग-योजना',
  'look.palette.needsSecond':
    'लुक को फ़्रीक्वेंसी, लेवल या हीट से रंगने के लिए मेनू में रंगत के नीचे दूसरा रंग चुनें',
  'look.palette.flat': 'एक रंग',
  'look.palette.flatHint': 'पूरी आकृति के लिए एक रंग',
  'look.palette.frequency': 'आवृत्ति',
  'look.palette.frequencyHint':
    'रंग अक्ष पर चलता है और हर पट्टी की स्थिति दिखाता है।',
  'look.palette.level': 'स्तर',
  'look.palette.levelHint':
    'रंग अक्ष पर ऊपर जाता है और हर पट्टी की तीव्रता दिखाता है।',
  'look.palette.heat': 'ताप',
  'look.palette.heatHint': 'रंग आवाज़ के साथ चलता है, पहले रंग से आख़िरी तक।',
  'look.palette.auto': 'ऑटो',
  'look.palette.autoHint':
    'हर आकार अपने रंग में — सड़क तेज़ी से, बार स्थिति से रंगते हैं।',
  'look.colours': 'रंग',
  'look.coloursFollowWindow':
    'विंडो के रंगों का अनुसरण कर रहा है। किसी एक को बदलें ताकि वे इस शैली के अपने हों।',
  'look.colourValue': 'रंग {number}: {colour}',
  'look.removeColour': 'रंग {number} हटाएँ',
  'look.custom': 'कस्टम',
  'look.customColour': 'कोई दूसरा रंग',
  'look.gradients': 'ग्रेडिएंट',
  'look.windowColours': 'विंडो के रंग',
  'look.gradientHint':
    'रंग जोड़ने के लिए पट्टी पर क्लिक करें। किसी रंग को खिसकाने के लिए उसे खींचें।',
  'look.gradientFull': 'एक ग्रेडिएंट में अधिकतम {count} रंग हो सकते हैं।',
  'look.axis.bass': 'बास',
  'look.axis.treble': 'ट्रेबल',
  'look.axis.quiet': 'धीमा',
  'look.axis.loud': 'तेज़',
  'look.pieces': 'खंड',
  'look.gap': 'अंतर',
  'look.attack': 'अटैक',
  'look.release': 'रिलीज़',
  'look.releaseHint': 'गिरने से पहले शिखर कितनी देर ठहरे',
  'look.drawnAs': 'चित्रण',
  'look.filled': 'भरा हुआ',
  'look.stroked': 'रेखांकित',
  'look.fill': 'भराव',
  'look.weight': 'मोटाई',
  'look.glow': 'चमक',
  'look.off': 'बंद',
  'look.glowHint': 'बीट पर आकृति कितनी फैलती और चमकती है।',
  'look.rainbowBorder': 'रंगीन बॉर्डर',
  'look.rainbowBorderHint':
    'विंडो के रंगों से होकर घूमते रंग से ग्राफ़ को घेरता है।',
  'look.borderWeight': 'बॉर्डर की मोटाई',
  'look.litPeaks': 'चमकते शिखर',
  'look.cut': 'आकृति का भराव',
  'look.cut.none': 'पूरा',
  'look.cut.segments': 'खंड',
  'look.cut.pixels': 'पिक्सेल',
  'look.cut.lamps': 'लैंप',
  'look.cut.strata': 'परतें',
  'look.cutSize': 'खाने का आकार',
  'look.finish': 'रोशनी',
  'look.finish.flat': 'सपाट',
  'look.finish.glass': 'काँच',
  'look.finish.satin': 'साटन',
  'look.finish.sheen': 'चमक',
  'look.pulse': 'बीट पल्स',
  'look.pulseHint': 'हर बीट पर आकृति अपने रंगों में कितनी दमकती है।',
  'look.particles': 'कण',
  'look.particles.none': 'कोई नहीं',
  'look.particles.sparks': 'चिंगारियाँ',
  'look.particles.motes': 'धूलकण',
  'look.particles.flakes': 'हिमकण',
  'look.particleAmount': 'मात्रा',
  'look.name': 'नाम',
  'look.resetAll': 'सभी सेटिंग रीसेट करें',
  'look.resetAllHint': 'इस आकार की मूल सेटिंग वापस लाएँ',
  'look.export': 'इस रूप को फ़ाइल में निर्यात करें',
  'look.exportHint': 'साझा करने योग्य फ़ाइल में इस रूप को सहेजें',
  'look.import': 'फ़ाइल से रूप आयात करें',
  'look.delete': 'यह रूप हटाएँ',
  'look.save': 'सहेजें',
  'look.saveHint': 'ये बदलाव इसी रूप में रखें',
  'look.saveCopy': 'कॉपी सहेजें',
  'look.saveCopyHint': 'ये बदलाव अपने एक रूप में रखें',
  'look.copyName': 'कॉपी का नाम',
  'look.restore': 'मूल रूप लाएँ',
  'look.restoreHint': 'इस शैली को ठीक वैसा करें जैसी FluidEQ में आती है',
  'look.full': 'सूची भर गई है — जगह बनाने के लिए कोई रूप हटाएँ',
  'look.error.emptyFile': 'इस फ़ाइल में कोई रूप नहीं मिला।',
  'look.error.readFile': 'FluidEQ इस रूप फ़ाइल को पढ़ नहीं सका।',
  'look.meter.bar': 'बार',
  'look.meter.segments': 'सेगमेंट',
  'look.meter.leds': 'LED',
  'look.meter.fluid': 'फ़्लूइड',
  'look.meter.mercury': 'पारा',
  'look.meter.needle': 'सुई',
  'look.meter.pulse': 'पल्स',
  'look.meter.stack': 'स्टैक',
  'look.meter.flow': 'फ़्लो',
  'look.meter.center': 'केंद्र',
  'look.meter.off': 'बंद',
  'share.save': 'कार्ड सहेजें',
  'share.copyCard': 'कार्ड कॉपी करें',
  'share.post.x':
    '{name} Windows, macOS और Linux के लिए मुफ़्त, ओपन-सोर्स, पूरे सिस्टम का इक्वलाइज़र है। एक आउटपुट को एक बार ट्यून करें और उस पर हर ऐप उसका पालन करता है।',
  'share.post.linkedin':
    '{name} Windows, macOS और Linux के लिए मुफ़्त, ओपन-सोर्स, पूरे सिस्टम का इक्वलाइज़र है। हर सेटिंग उसी आउटपुट की होती है जिस पर वह बनी, इसलिए सही ट्यूनिंग बिना हाथ से बदले सही डिवाइस के साथ चलती है: आपके सटीक हेडफ़ोन का प्रकाशित माप, चुने हुए साउंड कर्व, और हर गाने की आवाज़ याद रखने वाला Auto EQ, सब लाइव रिस्पॉन्स पर बना हुआ।',
  'share.post.facebook':
    'अगर आपके हेडफ़ोन आधे ऐप्स में गलत सुनाई देते हैं, तो यह एक बार में ठीक कर देता है। {name} Windows, macOS और Linux के लिए मुफ़्त, ओपन-सोर्स, पूरे सिस्टम का इक्वलाइज़र है। हर आउटपुट को एक बार ट्यून करें, आपके सटीक हेडफ़ोन मॉडल के सुधार, साउंड कर्व और हर गाने की आवाज़ याद रखने वाले Auto EQ के साथ, और यह उस डिवाइस के साथ अपने आप चलता है।',
  'share.post.copy':
    '{name} Windows, macOS और Linux के लिए मुफ़्त, ओपन-सोर्स, पूरे सिस्टम का इक्वलाइज़र है। हर आउटपुट को एक बार ट्यून करें, हेडफ़ोन सुधार, साउंड कर्व और हर गाने की आवाज़ याद रखने वाले Auto EQ के साथ, और सही ट्यूनिंग अपने आप सही डिवाइस के साथ चलती है।',
  'share.cardCopied': 'कॉपी हुआ — चिपका दें',
  'share.copyText': 'टेक्स्ट कॉपी करें',
  'share.copied': 'कॉपी हो गया',
  'share.linkOnly': 'केवल लिंक साझा होता है — टेक्स्ट स्वयं चिपकाएँ',
  'support.close': 'बंद करें',
  'support.coffee': 'मुझे एक कॉफ़ी पिलाइए',
  'support.github': 'GitHub पर प्रायोजक बनें',
  'support.coffee.hint':
    'एक बार की मदद, खाता बनाने की ज़रूरत नहीं। ब्राउज़र में खोलने के लिए क्लिक करें, या फ़ोन से कोड स्कैन करें।',
  'support.pet.title': 'काम का साथ दें',
  'support.pet.thanks': 'FluidEQ का साथ देने के लिए धन्यवाद',
  'support.qr.coffee': 'Buy me a coffee पेज का QR कोड',
};

export default look;
