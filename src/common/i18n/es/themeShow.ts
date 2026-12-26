/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const themeShow: Partial<Dictionary> = {
  'themeShow.title': 'Show de temas',
  'themeShow.play': 'Reproducir el show de temas',
  'themeShow.pause': 'Pausar el show de temas',
  'themeShow.previous': 'Tema anterior',
  'themeShow.next': 'Tema siguiente',
  'themeShow.goTo': 'Ir a {name}',
  'themeShow.upNext': 'Sigue {name}',
  'themeShow.now': 'Puesto ahora',
  'themeShow.byHand': 'Te lo pusiste tú',
  'themeShow.byHand.note':
    'El show está en pausa para dejarte {name}. Dale a Play y sigue.',
  'themeShow.byHand.add': 'Añadirlo',
  'themeShow.back': 'Volver a la mía',
  'themeShow.back.note': 'Tu ventana está como la dejó el show.',
  'themeShow.every': 'Cambia cada',
  'themeShow.every.less': 'Menos',
  'themeShow.every.more': 'Más',
  'themeShow.every.unit': 'Unidad',
  'themeShow.unit.seconds': 's',
  'themeShow.unit.minutes': 'min',
  'themeShow.unit.hours': 'h',
  'themeShow.unit.days': 'días',
  'themeShow.order': 'Orden',
  'themeShow.order.list': 'El de la lista',
  'themeShow.order.shuffle': 'Al azar',
  'themeShow.order.shuffle.hint':
    'Cada tema una vez, en un orden nuevo en cada vuelta',
  'themeShow.withPlus': 'Con Plus',
  'themeShow.remove': 'Quitar {name} del show',
  'themeShow.move': 'Mover {name}',
  'themeShow.move.hint': 'Arrástralo, o usa las flechas arriba y abajo',
  'themeShow.waiting': 'Esperan a Plus: {count}. El show sigue con los demás.',
  'themeShow.add': 'Añadir temas',
  'themeShow.none': 'Sin tema',
  'themeShow.empty': 'Tu show está vacío',
  'themeShow.empty.body':
    'Añade dos temas o más y FluidEQ irá cambiando de uno a otro.',
  'themeShow.oneMore': 'Falta un tema más',
  'themeShow.oneMore.body': '{name} ya está. Con otro tema, empieza el show.',
  'themeShow.choose': 'Elegir temas',
  'themeShow.card.add': 'Show',
  'themeShow.page.add': 'Añadir a tu show',
  'themeShow.addName': '{name} en tu show',
  'themeShow.in': 'En tu show',
  'themeShow.sum': '{count} temas · {time}',
};

export default themeShow;
