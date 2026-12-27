/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'Fuera de la vista',
  'outOfSight.title': 'Cuando {product} no está a la vista',
  'outOfSight.system.name': 'Sonido del sistema y Biblioteca',
  'outOfSight.system.why':
    'Todo el EQ, cada curva y el rack DSP, exactamente igual que con la ventana abierta.',
  'outOfSight.always': 'Siempre suenan',
  'outOfSight.video.why': 'Un vídeo necesita la ventana.',
  'outOfSight.karaoke.why': 'La letra y el tono necesitan la ventana.',
  'outOfSight.ask': 'Preguntarme',
  'outOfSight.keep': 'Seguir sonando',
  'outOfSight.free': 'Parar y liberar memoria',
  'outOfSight.foot':
    'Minimizado o en la bandeja, {product} devuelve la memoria de su ventana y la recupera cuando lo abres.',
  'outOfSight.card.what': '{name} · {product} no está a la vista',
  'outOfSight.card.video.title': 'El vídeo sigue sonando',
  'outOfSight.card.video.detail':
    'Un vídeo necesita la ventana de {product}, así que la ventana sigue en memoria: {mb} MB. Para el vídeo para liberarla. Estará donde lo dejaste.',
  'outOfSight.card.karaoke.title': 'La canción sigue sonando',
  'outOfSight.card.karaoke.detail':
    'La letra y tu tono necesitan la ventana de {product}, así que la ventana sigue en memoria: {mb} MB. Para la canción para liberarla. Estará donde la dejaste.',
  'outOfSight.card.free': 'Parar y liberar {mb} MB',
  'outOfSight.card.always': 'No volver a preguntarme',
  'outOfSight.card.foot':
    'Se cambia cuando quieras en el menú, en Fuera de la vista.',
};

export default outOfSight;
