/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { Dictionary } from '../en';

const subscription: Partial<Dictionary> = {
  'subscription.name': 'Plus',
  'subscription.get': 'Plus लें',
  'subscription.getAgain': 'Plus फिर से लें',
  'subscription.manage': 'Plus प्रबंधित करें',
  'subscription.included': 'Plus में शामिल',
  'subscription.veil.withPlus': 'आपके Plus के साथ चलती है',

  'subscription.plan.monthly': 'मासिक',
  'subscription.plan.yearly': 'वार्षिक',
  'subscription.plan.perMonth': '{price} प्रति माह',
  'subscription.plan.perYear': '{price} प्रति वर्ष',
  'subscription.plan.both': '{monthly} प्रति माह या {yearly} प्रति वर्ष',
  'subscription.plan.cancelAnytime': 'कभी भी रद्द करें।',
  'subscription.plan.monthlyEquivalent': 'यानी {price} प्रति माह।',
  'subscription.plan.save': '{percent}% बचाएँ',

  'subscription.status.grace':
    'FluidEQ सर्वर से आपके Plus की जाँच नहीं कर पाया। यह {date} तक चलता रहेगा।',
  'subscription.status.waiting':
    'Stripe के भुगतान की पुष्टि का इंतज़ार है। Plus यहाँ अपने आप चालू हो जाएगा।',

  'subscription.ways.title': 'Plus या क्रेडिट?',
  'subscription.ways.credits.each': 'एक बार में एक सीन, हर एक {credits}',
  'subscription.ways.credits.keep': 'हमेशा के लिए आपका, Plus के बिना भी',
  'subscription.ways.plus.every': 'सीन का हर सीन, नए भी',
  'subscription.ways.plus.while': 'सदस्य रहने तक',

  'subscription.scene.twoWays': 'इसे पाने के दो तरीके',
  'subscription.scene.keep.title': 'यह सीन रखें',
  'subscription.scene.keep.body':
    'हर अपडेट के साथ, हमेशा के लिए आपका। {credits}।',
  'subscription.scene.plus.title': 'Plus के साथ हर सीन',
  'subscription.scene.plus.body':
    'यह और बाकी सब, जब तक आप सदस्य हैं। {prices}।',
  'subscription.scene.member.note':
    'जब तक आपके पास Plus है, आपके ग्राफ़ और आपकी लाइटों पर चलता है, और FluidWallpapers में आपके डेस्कटॉप पर।',
  'subscription.scene.member.keep':
    'Plus खत्म होने के बाद भी चाहिए? इसे एक क्रेडिट से रखें, हमेशा के लिए आपका।',
  'subscription.scene.member.keepButton': 'हमेशा रखें · {credits}',

  'subscription.lapse.title': 'आपकी Plus सदस्यता समाप्त हो गई',
  'subscription.lapse.body':
    'ये सीन Plus से चलते थे, और इनके डाउनलोड इस कंप्यूटर से हटा दिए गए। हमेशा रखने के लिए किसी एक को क्रेडिट से लें, या हर सीन के लिए Plus फिर से लें।',
  'subscription.lapse.more': '+{count} और',
  'subscription.lapse.find': 'खोजें',
  'subscription.lapse.notNow': 'अभी नहीं',

  'subscription.sheet.eyebrow': 'सीन',
  'subscription.sheet.description':
    'सीन का हर सीन, FluidEQ के अपने और समुदाय के।',
  'subscription.sheet.heading': 'जब तक आपके पास Plus है, हर सीन',
  'subscription.sheet.lead':
    'ये यहाँ आपके ग्राफ़ और आपकी लाइटों पर चलते हैं, और FluidWallpapers में आपके डेस्कटॉप पर, हर उस कंप्यूटर पर जिसमें आप साइन इन करते हैं।',
  'subscription.sheet.choose': 'भुगतान कैसे करें',
  'subscription.sheet.renews':
    'Plus रद्द करने तक नवीनीकृत होता रहता है। Stripe के पेज पर कभी भी रद्द करें।',
  'subscription.sheet.ends':
    'Plus समाप्त होने पर इससे चलने वाले सीन रुक जाते हैं, और उनके डाउनलोड इस कंप्यूटर से हटा दिए जाते हैं।',
  'subscription.sheet.pay': 'भुगतान पर जाएँ · {price}',
  'subscription.sheet.again': 'Stripe का पेज फिर से खोलें',
  'subscription.sheet.waiting':
    'अपने ब्राउज़र में Stripe के पेज पर पूरा करें। Plus यहाँ अपने आप चालू हो जाएगा।',
  'subscription.sheet.fine':
    'जारी रखने पर शर्तों के प्रति आपकी सहमति दर्ज होती है। भुगतान Stripe के पेज पर होता है; FluidEQ आपका कार्ड कभी नहीं देखता।',
  'subscription.sheet.notNow': 'अभी नहीं',
  'subscription.sheet.done.title': 'Plus चालू है',
  'subscription.sheet.done.body': 'अब सीन का हर सीन आपके लिए चलता है।',
  'subscription.sheet.done.see': 'सीन देखें',

  'subscription.error.termsChanged':
    'शर्तें अपडेट हो गई हैं। उन्हें पढ़ें, फिर जारी रखें।',
  'subscription.error.needsEmail':
    'पहले अपना ईमेल पता पुष्टि करें, फिर से कोशिश करें।',
  'subscription.error.needsUpdate': 'Plus लेने के लिए FluidEQ अपडेट करें।',
  'subscription.error.alreadySubscribed': 'इस खाते के पास पहले से Plus है।',
  'subscription.error.notOnSale': 'Plus अभी बिक्री पर नहीं है।',
  'subscription.error.banned': 'यह खाता अभी Plus नहीं ले सकता।',
  'subscription.error.signedOut': 'Plus लेने के लिए फिर से साइन इन करें।',
  'subscription.error.failed':
    'Stripe का पेज नहीं खुल सका। अपना कनेक्शन जाँचें और फिर से कोशिश करें।',

  'subscription.manage.opened': 'Stripe का पेज आपके ब्राउज़र में खुल गया।',
  'subscription.manage.none':
    'इस खाते के पास प्रबंधित करने के लिए कोई Plus सदस्यता नहीं है।',
  'subscription.manage.signedOut':
    'Plus प्रबंधित करने के लिए फिर से साइन इन करें।',
  'subscription.manage.failed':
    'Stripe का पेज नहीं खुल सका। अपना कनेक्शन जाँचें और फिर से कोशिश करें।',

  'subscription.cardGet': 'पाएँ',
  'subscription.makeScenes': 'FluidWallpapers में अपने सीन बनाएँ',
  'subscription.banner.title': 'Plus: गैलरी का हर सीन',
  'subscription.banner.body':
    'सब चलाएँ और जोड़ें, नए भी। FluidEQ और FluidWallpapers के लिए एक ही सदस्यता।',
  'subscription.banner.credit':
    'Plus के बिना भी कोई सीन चाहिए? उसे क्रेडिट से लें, वह हमेशा आपका रहेगा।',
  'subscription.banner.or': 'या {price}',
  'subscription.line.renews':
    'हर सीन आपके लिए · {date} को नवीनीकरण · FluidWallpapers में भी',
  'subscription.line.ends':
    '{date} तक हर सीन आपके लिए · FluidWallpapers में भी',
  'subscription.line.plain': 'हर सीन आपके लिए · FluidWallpapers में भी',
  'subscription.sheet.both':
    'FluidEQ और FluidWallpapers के लिए एक ही सदस्यता: किसी भी ऐप में लें, दोनों में चलेगी।',
  'subscription.sheet.keepOne':
    'या Plus के बिना भी सिर्फ़ {name} को हमेशा के लिए रखें:',

  'subscription.account.yours': 'गैलरी का हर सीन आपके लिए',
  'subscription.account.renews': '{date} को नवीनीकरण · FluidWallpapers में भी',
  'subscription.account.ends': '{date} को समाप्त · FluidWallpapers में भी',
  'subscription.welcome.title': 'या Plus के साथ हर सीन',
  'subscription.welcome.body':
    'गैलरी का हर सीन, नए भी, FluidEQ और FluidWallpapers में। लुक क्रेडिट से मिलते हैं, और हर एक स्टोर में दिखाई गई तारीख़ को Plus में शामिल होता है।',
  'subscription.welcome.signIn': 'Plus लेने के लिए साइन इन करें',
  'subscription.renew': 'Plus नवीनीकृत करें',
  'subscription.pass.member': 'सदस्य',
  'subscription.pass.ending': 'रद्द · तब तक आपका ही',
  'subscription.everyScene.title': 'हर सीन आपका है',
  'subscription.everyScene.body':
    'गैलरी का हर सीन इस खाते का है, इसलिए Plus इसमें कुछ नहीं जोड़ता।',
  'subscription.chip.until': 'Plus {date} तक',
  'subscription.trial.button': 'Plus को {days} दिन मुफ़्त आज़माएँ',
  'subscription.trial.dialFree': 'दिन मुफ़्त',
  'subscription.trial.title': 'Plus, {days} दिन मुफ़्त',
  'subscription.trial.lead':
    'दृश्य का हर दृश्य, FluidEQ और FluidWallpapers में, पूरे एक हफ़्ते।',
  'subscription.trial.noCard': 'कार्ड नहीं',
  'subscription.trial.noCardDetail': 'कुछ भरना नहीं, कोई शुल्क नहीं।',
  'subscription.trial.ends': 'यह बस ख़त्म हो जाता है',
  'subscription.trial.endsDetail':
    '{date} को, अगर आप उससे पहले Plus नहीं चुनते।',
  'subscription.trial.kept': 'आपके दृश्य रहते हैं',
  'subscription.trial.keptDetail': 'क्रेडिट से ख़रीदे गए दृश्य हमेशा आपके हैं।',
  'subscription.trial.start': 'मेरा मुफ़्त हफ़्ता शुरू करें',
  'subscription.trial.starting': 'शुरू हो रहा है…',
  'subscription.trial.plans': 'इसके बजाय प्लान देखें',
  'subscription.trial.once':
    'हर खाते के लिए एक मुफ़्त हफ़्ता। शुरू करके आप इनसे सहमत होते हैं:',
  'subscription.trial.startedTitle': 'आपका मुफ़्त हफ़्ता शुरू हो गया',
  'subscription.trial.startedBody':
    '{date} तक हर दृश्य चलेगा। कोई शुल्क नहीं लगेगा।',
  'subscription.trial.explore': 'दृश्य देखें',
  'subscription.trial.daysLeft': 'मुफ़्त हफ़्ता · {count} दिन बाकी',
  'subscription.trial.lastDay': 'मुफ़्त हफ़्ता · आख़िरी दिन',
  'subscription.trial.lineEnds': '{date} को ख़त्म। कोई शुल्क नहीं।',
  'subscription.trial.keep': 'Plus रखें',
  'subscription.trial.during':
    'आपका मुफ़्त हफ़्ता चल रहा है। {date} के बाद Plus रखने के लिए एक प्लान चुनें।',
  'subscription.trial.reminderTitle': 'आपका मुफ़्त हफ़्ता {date} को ख़त्म होगा',
  'subscription.trial.reminderBody':
    'हर दृश्य रखने के लिए Plus चुनें। वरना यह बस ख़त्म हो जाएगा और कोई शुल्क नहीं लगेगा।',
  'subscription.trial.reminderDismiss': 'छिपाएँ',
  'subscription.trial.endedTitle': 'आपका मुफ़्त हफ़्ता ख़त्म हो गया',
  'subscription.trial.endedBody':
    'कोई शुल्क नहीं लगा। क्रेडिट से ख़रीदे गए दृश्य आपके ही रहेंगे।',
  'subscription.trial.endedDismiss': 'अभी नहीं',
  'subscription.trial.exitTitle': 'Plus लेने से आपको किसने रोका?',
  'subscription.trial.exitHint': 'वैकल्पिक, एक टैप।',
  'subscription.trial.exitThanks': 'धन्यवाद, इससे मदद मिलती है।',
  'subscription.trial.reasonPrice': 'कीमत',
  'subscription.trial.reasonNotEnough': 'पसंद के दृश्य कम हैं',
  'subscription.trial.reasonFreeIsEnough': 'मुफ़्त दृश्य काफ़ी हैं',
  'subscription.trial.reasonNoTime': 'आज़माने का समय नहीं मिला',
  'subscription.trial.reasonProblems': 'कुछ काम नहीं किया',
  'subscription.trial.reasonPayment': 'भुगतान नहीं कर पाया',
  'subscription.trial.reasonOther': 'कुछ और',
  'subscription.trial.ineligible': 'इस खाते का मुफ़्त हफ़्ता हो चुका है।',
  'subscription.trial.unavailable': 'मुफ़्त हफ़्ता अभी उपलब्ध नहीं है।',
  // A gift of Plus (premium 0144).
  'subscription.pass.gift': 'उपहार',
  'subscription.gift.lineUntil':
    'हर दृश्य आपका है, {date} तक उपहार · FluidWallpapers में भी काम करता है',
  'subscription.gift.line':
    'हर दृश्य आपका है, उपहार · FluidWallpapers में भी काम करता है',
  'subscription.gift.accountUntil':
    '{date} तक उपहार · FluidWallpapers में भी काम करता है',
  'subscription.gift.account':
    'बिना समाप्ति तिथि का उपहार · FluidWallpapers में भी काम करता है',
};

export default subscription;
