/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's page (`dsp.dialogue.*`), its profiles' names and its line in
 * Help's DSP list, in a file of their own as the knob EQ's are. The voice
 * model's download says the words the Denoise card already has
 * (`dsp.denoise.voiceDownload` and the two beside it).
 */
export default {
  'dsp.dialogue.title': 'संवाद',
  'dsp.dialogue.description':
    'फ़िल्म की आवाज़ों को धमाकों, संगीत और इफ़ेक्ट्स से ऊपर रखता है, ख़ुद आवाज़ों के हिसाब से मापकर, ताकि आपको बार-बार वॉल्यूम न बदलना पड़े।',
  'dsp.dialogue.engineOld':
    'संवाद को नवीनतम FluidEQ Engine चाहिए। रैक का बाकी हिस्सा चल रहा है; इंजन अपडेट होते ही यह फ़िल्टर शुरू हो जाएगा।',
  'dsp.dialogue.picture': 'डायल फ़िल्म के एक मिनट के साथ क्या करते हैं',
  'dsp.dialogue.voices': 'आवाज़ें',
  'dsp.dialogue.ceiling': 'सबसे तेज़ +{db} dB',
  'dsp.dialogue.asMixed': 'जैसा मिक्स हुआ',
  'dsp.dialogue.asHeard': 'जैसा आप सुनते हैं',
  'dsp.dialogue.clarity': 'स्पष्टता',
  'dsp.dialogue.clarityTitle': 'जब कोई बोल रहा हो',
  'dsp.dialogue.clarityHint': 'बाकी सब पीछे हट जाता है',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'रोक',
  'dsp.dialogue.guardTitle': 'तेज़ पल',
  'dsp.dialogue.guardHint': 'आवाज़ों से इससे ज़्यादा ऊपर कभी नहीं',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'AI आवाज़ें',
  'dsp.dialogue.aiHint':
    'आवाज़ मॉडल से आवाज़ें ढूँढता है, ताकि संगीत और धमाके आवाज़ों को साथ लिए बिना दोगुना पीछे हटें। ज़्यादा प्रोसेसर लेता है और आवाज़ को लगभग 90 ms देर से चलाता है।',
  'dsp.dialogue.aiMissing':
    'आवाज़ मॉडल चाहिए, वही 10 MB डाउनलोड जो शोर निवारण का आवाज़ मॉड्यूल इस्तेमाल करता है। यह इसी PC पर चलता है; कुछ भी कहीं नहीं भेजा जाता।',
  'dsp.dialogue.isolate': 'सिर्फ़ आवाज़ें',
  'dsp.dialogue.isolateHint': 'सिर्फ़ वे आवाज़ें सुनें जो यह फ़िल्टर ढूँढता है',
  'dsp.dialoguePreset.movie': 'फ़िल्म',
  'dsp.dialoguePreset.dubbed': 'डब की गई फ़िल्म',
  'dsp.dialoguePreset.night': 'रात',
  'dsp.dialoguePreset.gentle': 'सीरीज़',
  'help.dsp.dialogue': 'फ़िल्म की आवाज़ों को धमाकों और संगीत से ऊपर रखता है।',
  'help.dialogue.title': 'संवाद: फ़िल्म की आवाज़ें सुनें',
  'help.dialogue.intro':
    'संवाद फ़िल्म की आवाज़ों को धमाकों, संगीत और इफ़ेक्ट्स से ऊपर रखता है। यह तेज़ पलों को ख़ुद आवाज़ों के हिसाब से मापता है, ताकि आपको बार-बार वॉल्यूम न बदलना पड़े।',
  'help.dialogue.steps':
    'DSP → संवाद खोलें, इसे चालू करें और प्रोफ़ाइल चुनें: फ़िल्म, डब की गई फ़िल्म, रात या सीरीज़। फ़िल्म और फ़िल्म · कमरा प्रीसेट इसे अपने आप चालू करते हैं।\nस्पष्टता तब तक बढ़ाएँ जब तक हर शब्द आसानी से समझ न आए: यह तय करती है कि किसी के बोलते समय बाकी सब कितना पीछे हटे।\nधमाके अब भी उछलें तो रोक बढ़ाएँ: यह तय करती है कि तेज़ पल आवाज़ों से कितना ऊपर जा सकता है।\nसिर्फ़ आवाज़ें चालू करके सुनें कि फ़िल्टर किसे आवाज़ मानता है, फिर इसे बंद कर दें।\nऔर साफ़ अलगाव के लिए वॉइस मॉडल डाउनलोड करें और AI आवाज़ें चालू करें। यह ज़्यादा प्रोसेसर लेता है और आवाज़ को करीब 90 ms देर से पहुँचाता है।',
  'help.dialogue.tip':
    'अगर पृष्ठभूमि साँस लेती हुई लगे, तो स्पष्टता घटाएँ। संवाद फ़िल्मों और सीरीज़ के लिए है; संगीत के लिए इसे बंद रखें।',
  'help.dialogue.keywords':
    'संवाद, आवाज़ें, बोल, फ़िल्म, डब, धमाके, इफ़ेक्ट्स, वॉल्यूम, रात, सीरीज़, स्पष्टता, रोक, ai आवाज़ें, dialogue',
};
