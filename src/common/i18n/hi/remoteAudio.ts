/* FluidEQ — GPL-3.0-or-later */
import { Dictionary } from '../en';

const remoteAudio: Partial<Dictionary> = {
  'remoteAudio.lag.in': 'इनपुट विलंब',
  'remoteAudio.lag.out': 'आउटपुट विलंब',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    'हर दिशा का अनुमानित विलंब: मापे गए नेटवर्क आने-जाने के समय का आधा, साथ में प्राप्त करने वाले कंप्यूटर का प्लेबैक बफ़र, बताया गया आउटपुट विलंब और ज्ञात EQ/DSP विलंब। कैप्चर और हार्डवेयर के अज्ञात विलंब यहाँ नहीं मापे जा सकते। — का मतलब बंद, अनुपलब्ध या नए आँकड़ों की प्रतीक्षा है। कोई अतिरिक्त ऑडियो बफ़र नहीं जुड़ता।',
  'remoteAudio.group.add': 'कंप्यूटर जोड़ें',
  'remoteAudio.group.title': 'पूरा समूह',
  'remoteAudio.group.mix': 'आपका मिक्स',
  'remoteAudio.group.thisPC': 'यह PC',
  'remoteAudio.group.receive': 'प्राप्त करें',
  'remoteAudio.group.send': 'भेजें',
  'remoteAudio.group.share': 'साझा करें',
  'remoteAudio.group.smooth': 'सहज',
  'remoteAudio.group.smoothHint':
    'संगीत के लिए: कभी नहीं कटता, लगभग आधा सेकंड बाद बजता है',
  'remoteAudio.group.options': '{name} के विकल्प',
  'remoteAudio.group.count.one': '{count} कंप्यूटर',
  'remoteAudio.group.count.few': '{count} कंप्यूटर',
  'remoteAudio.group.count.many': '{count} कंप्यूटर',
  'remoteAudio.group.count.other': '{count} कंप्यूटर',
  'remoteAudio.group.sourceOff': 'साझा करना बंद है',
  'remoteAudio.group.offline': 'ऑफ़लाइन',
  'remoteAudio.group.unavailable': 'सिस्टम वॉल्यूम उपलब्ध नहीं है',
  'remoteAudio.group.mute': 'इस PC को म्यूट करें',
  'remoteAudio.group.unmute': 'इस PC का म्यूट हटाएँ',
  'remoteAudio.group.output': 'आउटपुट',
  'remoteAudio.group.hint':
    'समूह में शामिल होने के लिए एक कंप्यूटर जोड़ें। हर कंप्यूटर अपनी आवाज़ सीधे दूसरों को भेजता है; अपने मिक्स में सुनाई देने वाली आवाज़ समायोजित करें।',
  'tabs.share': 'ऑडियो साझा करें',
  'remoteAudio.title': 'अपने कंप्यूटरों के बीच ऑडियो साझा करें',
  'remoteAudio.security': 'कनेक्शन की विशेषताएँ',
  'remoteAudio.badge.local': 'केवल निजी LAN',
  'remoteAudio.badge.lossless': 'लॉसलेस Float32 PCM ट्रांसपोर्ट',
  'remoteAudio.badge.encrypted': 'AES-256-GCM एन्क्रिप्टेड',
  'remoteAudio.link.thisComputer': 'यह कंप्यूटर',
  'remoteAudio.link.thisHint':
    'यह कोड दूसरे कंप्यूटर पर पेस्ट करें, या उस कंप्यूटर का कोड यहाँ पेस्ट करें। दोनों तरह से काम करता है।',
  'remoteAudio.link.or': 'या',
  'remoteAudio.link.otherComputer': 'दूसरे कंप्यूटर का कोड',
  'remoteAudio.link.codeLabel': 'कनेक्शन कोड',
  'remoteAudio.link.placeholder': 'FLUIDEQ-LAN-2… चिपकाएँ',
  'remoteAudio.link.start': 'लिंक करें',
  'remoteAudio.link.otherHint':
    'दोनों कंप्यूटर तुरंत एक-दूसरे की आवाज़ चलाने लगते हैं। अगर सिर्फ़ एक दिशा चाहिए, तो बाद में दूसरी बंद कर दें।',
  'remoteAudio.link.once':
    'बस एक बार। लिंक किए गए कंप्यूटर रीस्टार्ट के बाद एक-दूसरे को फिर ढूँढ लेते हैं, किसी भी तरफ़ से।',
  'remoteAudio.link.many':
    'एक ही कोड से कितने भी कंप्यूटर लिंक हो सकते हैं, और एक का लिंक हटाने से बाकी लिंक बने रहते हैं।',
  'remoteAudio.rule.echoTitle': 'दोनों दिशाओं में, बिना गूँज',
  'remoteAudio.rule.echo':
    'हर कंप्यूटर सिर्फ़ वही भेजता है जो वह खुद चला रहा है — कभी वह आवाज़ नहीं जो उसे मिल रही है — इसलिए कुछ भी वापस नहीं आता।',
  'remoteAudio.rule.eqTitle': 'जहाँ सुनें, वहीं आपका EQ',
  'remoteAudio.rule.eq':
    'आवाज़ बिना बदले जाती है। जिस कंप्यूटर पर आप उसे सुनते हैं, वह अपना EQ, हेडफ़ोन कर्व और DSP लगाता है — एक बार।',
  'remoteAudio.rule.steadyTitle': 'स्थिर, बिना खिसके',
  'remoteAudio.rule.steady':
    'लगभग 30 ms पीछे, और वहीं बनी रहती है: दोनों कंप्यूटरों की घड़ियाँ साथ चलती हैं, न रुकावट, न धीरे-धीरे खिसकना।',
  'remoteAudio.linked.cardLabel': '{name} के साथ लिंक',
  'remoteAudio.linked.bothWays': 'दोनों दिशाओं में',
  'remoteAudio.linked.incomingOnly': 'सिर्फ़ आने वाली',
  'remoteAudio.linked.outgoingOnly': 'सिर्फ़ जाने वाली',
  'remoteAudio.linked.paused': 'रुका हुआ',
  'remoteAudio.linked.lossless': 'लॉसलेस',
  'remoteAudio.linked.unlink': 'लिंक हटाएँ',
  'remoteAudio.linked.reconnect': 'फिर से जोड़ें',
  'remoteAudio.linked.pause': 'रोकें',
  'remoteAudio.linked.resume': 'फिर शुरू करें',
  'remoteAudio.lane.inPaused':
    'रुका हुआ। फिर शुरू करने तक यहाँ कुछ नहीं चलेगा।',
  'remoteAudio.lane.outPaused':
    'रुका हुआ। फिर शुरू करने तक कुछ नहीं भेजा जाएगा।',
  'remoteAudio.lane.volume': '{name} की आवाज़ का वॉल्यूम',
  'remoteAudio.lane.pausedThere': '{name} ने लिंक रोक दिया है।',
  'remoteAudio.linked.noEcho':
    'कोई गूँज नहीं: {name} की आवाज़ कभी उसे वापस नहीं भेजी जाती।',
  'remoteAudio.linked.untouched':
    'दोनों दिशाओं में बिना बदले जाती है — हर कंप्यूटर अपना EQ और DSP लगाता है।',
  'remoteAudio.lane.from': '{name} से',
  'remoteAudio.lane.to': '{name} को',
  'remoteAudio.lane.playsHere': 'यहाँ चलती है',
  'remoteAudio.lane.yourSound': 'आपकी आवाज़',
  'remoteAudio.lane.playItHere': 'यहाँ चलाएँ',
  'remoteAudio.lane.sendMySound': 'मेरी आवाज़ भेजें',
  'remoteAudio.lane.delay': 'देरी',
  'remoteAudio.lane.sent': 'भेजा गया',
  'remoteAudio.lane.received': 'प्राप्त',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mb/s',
  'remoteAudio.lane.receiving': 'मिल रही है',
  'remoteAudio.lane.paused': 'रुका हुआ',
  'remoteAudio.lane.inQuiet': '{name} पर कुछ नहीं चल रहा',
  'remoteAudio.lane.reconnecting': 'फिर से जोड़ रहे हैं…',
  'remoteAudio.lane.unreachable': '{name} इस नेटवर्क पर नहीं मिला',
  'remoteAudio.lane.inOff': 'बंद: {name} की आवाज़ इस कंप्यूटर पर नहीं चलती।',
  'remoteAudio.lane.inNotSent': '{name} पर “मेरी आवाज़ भेजें” बंद है।',
  'remoteAudio.lane.inOld':
    '{name} को अपनी आवाज़ यहाँ भेजने के लिए नवीनतम FluidEQ चाहिए।',
  'remoteAudio.lane.inOneWay':
    'दोनों दिशाओं में चलाने के लिए Windows, या Linux पर FluidEQ Engine चाहिए।',
  'remoteAudio.lane.outQuiet': 'इस कंप्यूटर पर कुछ नहीं चल रहा',
  'remoteAudio.lane.outSounding': 'इस कंप्यूटर पर आवाज़ चल रही है',
  'remoteAudio.lane.outOff': 'नहीं भेज रहे। {name} इस कंप्यूटर को नहीं सुनता।',
  'remoteAudio.lane.outNotPlayed': '{name} पर “यहाँ चलाएँ” बंद है।',
  'remoteAudio.lane.outOld':
    '{name} को इस कंप्यूटर की आवाज़ चलाने के लिए नवीनतम FluidEQ चाहिए।',
  'remoteAudio.lane.outOneWay':
    'दोनों दिशाओं में भेजने के लिए Windows, या Linux पर FluidEQ Engine चाहिए।',
  'remoteAudio.lane.outFailed':
    'इस कंप्यूटर की आवाज़ कैप्चर नहीं हो सकी। फिर से कोशिश करने के लिए “मेरी आवाज़ भेजें” को बंद करके फिर चालू करें।',
  'remoteAudio.singlePlayer.title': 'एक समय पर एक प्लेयर',
  'remoteAudio.singlePlayer.body':
    'लिंक किए गए कंप्यूटरों पर भी लागू होता है: एक पर कुछ शुरू करने से दूसरे पर चल रहा रुक जाता है।',
  'remoteAudio.code.copy': 'कोड कॉपी करें',
  'remoteAudio.code.copied': 'कॉपी हो गया',
  'remoteAudio.code.label': 'इस कंप्यूटर का कोड',
  'remoteAudio.status.preparing': 'तैयार हो रहा है…',
  'remoteAudio.status.noNetwork':
    'इसका कोड पाने के लिए इस कंप्यूटर को किसी नेटवर्क से जोड़ें।',
  'remoteAudio.status.playbackBlocked':
    'ऑडियो सुनने के लिए फिर शुरू करें दबाएँ',
  'remoteAudio.resume': 'ऑडियो फिर शुरू करें',
  'remoteAudio.retry': 'फिर कोशिश करें',
  'remoteAudio.monitor.networkHealthy': 'नेटवर्क स्थिर',
  'remoteAudio.monitor.networkQueued': '{milliseconds} ms कतार में',
  'remoteAudio.note.title': 'कम आवाज़ से शुरू करें।',
  'remoteAudio.note.body':
    'एक साथ चल रहे दो कंप्यूटरों की आवाज़ जुड़ जाती है। पहले लिंक से पहले आवाज़ कम करें।',
  'remoteAudio.error.lan':
    'FluidEQ स्थानीय कनेक्शन नहीं खोल सका। सुनिश्चित करें कि दोनों कंप्यूटर एक ही निजी नेटवर्क पर हैं और फ़ायरवॉल FluidEQ को अनुमति देता है।',
  'remoteAudio.error.code':
    'यह FluidEQ कोड नहीं है, या यह इसी कंप्यूटर का अपना कोड है। दूसरे कंप्यूटर के ऑडियो साझा करें पेज से कोड कॉपी करें।',
  'remoteAudio.error.capture':
    'FluidEQ इस कंप्यूटर का सिस्टम ऑडियो कैप्चर नहीं कर सका। मौजूदा आउटपुट डिवाइस जाँचें, फिर कोशिश करें।',
  'remoteAudio.error.playback':
    'FluidEQ लॉसलेस ऑडियो इंजन शुरू नहीं कर सका। FluidEQ को फिर शुरू करके दोबारा कोशिश करें।',
  'remoteAudio.error.connection':
    'एन्क्रिप्टेड ऑडियो कनेक्शन रुक गया। FluidEQ दूसरे कंप्यूटर को ढूँढता रहता है और उसके लौटने पर अपने-आप फिर जुड़ जाता है।',
  'remoteAudio.sound.inSong': 'गाने की आवाज़ के साथ',
  'remoteAudio.sound.inAlbum': 'एल्बम की आवाज़ के साथ',
  'remoteAudio.sound.outSong': 'गाने की आवाज़ के साथ भेजा गया',
  'remoteAudio.sound.outAlbum': 'एल्बम की आवाज़ के साथ भेजा गया',
  'remoteAudio.sound.playsHere': 'यहाँ बज रही है',
  'remoteAudio.sound.ownPlays': 'आपकी आवाज़ बज रही है',
  'remoteAudio.sound.eqOnly': 'सिर्फ़ EQ',
  'remoteAudio.sound.inHint':
    'वह आवाज़ जो उसका ऑटो EQ इस गाने के लिए बजाता है। यहाँ यह तभी बजती है जब आपने गाने या उसके एल्बम के लिए अपनी कोई आवाज़ नहीं सहेजी हो।',
  'remoteAudio.sound.outHint':
    'आपका ऑटो EQ इस गाने के लिए जो आवाज़ बजाता है, वह गाने के साथ जाती है, ताकि जिस कंप्यूटर पर वह नहीं है वह भी उसे बजा सके।',
};

export default remoteAudio;
