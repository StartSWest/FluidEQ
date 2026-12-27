/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'Außer Sicht',
  'outOfSight.title': 'Wenn {product} außer Sicht ist',
  'outOfSight.system.name': 'Systemklang und Bibliothek',
  'outOfSight.system.why':
    'Der ganze EQ, jede Kurve und das DSP-Rack, genau wie bei offenem Fenster.',
  'outOfSight.always': 'Spielen immer',
  'outOfSight.video.why': 'Ein Video braucht das Fenster.',
  'outOfSight.karaoke.why': 'Text und Tonhöhe brauchen das Fenster.',
  'outOfSight.ask': 'Mich fragen',
  'outOfSight.keep': 'Weiterspielen',
  'outOfSight.free': 'Anhalten und Speicher freigeben',
  'outOfSight.foot':
    'Minimiert oder im Infobereich gibt {product} den Speicher seines Fensters zurück und holt ihn wieder, wenn Sie es öffnen.',
  'outOfSight.card.what': '{name} · {product} ist außer Sicht',
  'outOfSight.card.video.title': 'Das Video spielt weiter',
  'outOfSight.card.video.detail':
    'Ein Video braucht das Fenster von {product}, also bleibt das Fenster im Speicher: {mb} MB. Halten Sie das Video an, um ihn freizugeben. Es steht dort, wo Sie es verlassen haben.',
  'outOfSight.card.karaoke.title': 'Der Song spielt weiter',
  'outOfSight.card.karaoke.detail':
    'Der Text und Ihre Tonhöhe brauchen das Fenster von {product}, also bleibt das Fenster im Speicher: {mb} MB. Halten Sie den Song an, um ihn freizugeben. Er steht dort, wo Sie ihn verlassen haben.',
  'outOfSight.card.free': 'Anhalten und {mb} MB freigeben',
  'outOfSight.card.always': 'Nicht mehr fragen',
  'outOfSight.card.foot': 'Jederzeit im Menü unter Außer Sicht zu ändern.',
};

export default outOfSight;
