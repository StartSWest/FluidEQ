/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/outOfSight';

const outOfSight: Record<keyof typeof en, string> = {
  'outOfSight.menu': 'Вне поля зрения',
  'outOfSight.title': 'Когда {product} вне поля зрения',
  'outOfSight.system.name': 'Звук системы и Библиотека',
  'outOfSight.system.why':
    'Весь эквалайзер, каждая кривая и DSP-стойка — точно так же, как при открытом окне.',
  'outOfSight.always': 'Играют всегда',
  'outOfSight.video.why': 'Видео нужно окно.',
  'outOfSight.karaoke.why': 'Тексту и высоте тона нужно окно.',
  'outOfSight.ask': 'Спросить меня',
  'outOfSight.keep': 'Продолжать играть',
  'outOfSight.free': 'Остановить и освободить память',
  'outOfSight.foot':
    'Свёрнутый или в трее, {product} возвращает память своего окна и получает её снова, когда вы его открываете.',
  'outOfSight.card.what': '{name} · {product} вне поля зрения',
  'outOfSight.card.video.title': 'Видео продолжает играть',
  'outOfSight.card.video.detail':
    'Видео нужно окно {product}, поэтому окно остаётся в памяти: {mb} МБ. Остановите видео, чтобы освободить её. Оно будет там, где вы его оставили.',
  'outOfSight.card.karaoke.title': 'Песня продолжает играть',
  'outOfSight.card.karaoke.detail':
    'Тексту и вашей высоте тона нужно окно {product}, поэтому окно остаётся в памяти: {mb} МБ. Остановите песню, чтобы освободить её. Она будет там, где вы её оставили.',
  'outOfSight.card.free': 'Остановить и освободить {mb} МБ',
  'outOfSight.card.always': 'Больше не спрашивать',
  'outOfSight.card.foot':
    'Изменить можно в любое время в меню, в разделе «Вне поля зрения».',
};

export default outOfSight;
