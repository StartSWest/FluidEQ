/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'नज़र से बाहर',
  'outOfSight.title': 'जब {product} नज़र से बाहर हो',
  'outOfSight.system.name': 'सिस्टम की आवाज़ और लाइब्रेरी',
  'outOfSight.system.why':
    'पूरा EQ, हर कर्व और DSP रैक, ठीक वैसे ही जैसे विंडो खुली होने पर।',
  'outOfSight.always': 'हमेशा बजते हैं',
  'outOfSight.video.why': 'वीडियो को विंडो चाहिए।',
  'outOfSight.karaoke.why': 'बोल और सुर को विंडो चाहिए।',
  'outOfSight.ask': 'मुझसे पूछें',
  'outOfSight.keep': 'बजाते रहें',
  'outOfSight.free': 'रोकें और मेमोरी खाली करें',
  'outOfSight.foot':
    'मिनिमाइज़ होने पर या ट्रे में, {product} अपनी विंडो की मेमोरी लौटा देता है और जब आप इसे खोलते हैं तब वापस ले लेता है।',
  'outOfSight.card.what': '{name} · {product} नज़र से बाहर है',
  'outOfSight.card.video.title': 'वीडियो बजता रहेगा',
  'outOfSight.card.video.detail':
    'वीडियो को {product} की विंडो चाहिए, इसलिए विंडो मेमोरी में बनी रहती है: {mb} MB। इसे खाली करने के लिए वीडियो रोकें। यह वहीं मिलेगा जहाँ आपने छोड़ा था।',
  'outOfSight.card.karaoke.title': 'गाना बजता रहेगा',
  'outOfSight.card.karaoke.detail':
    'बोल और आपके सुर को {product} की विंडो चाहिए, इसलिए विंडो मेमोरी में बनी रहती है: {mb} MB। इसे खाली करने के लिए गाना रोकें। यह वहीं मिलेगा जहाँ आपने छोड़ा था।',
  'outOfSight.card.free': 'रोकें और {mb} MB खाली करें',
  'outOfSight.card.always': 'मुझसे फिर न पूछें',
  'outOfSight.card.foot': 'इसे मेनू में “नज़र से बाहर” के नीचे कभी भी बदलें।',
};

export default outOfSight;
