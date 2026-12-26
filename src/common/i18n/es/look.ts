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
  'look.textureStyle': 'Textura',
  'look.texture.none': 'Liso',
  'look.texture.hatch': 'Rayado',
  'look.texture.crosshatch': 'Trama cruzada',
  'look.texture.rules': 'Líneas',
  'look.texture.pinstripe': 'Raya fina',
  'look.texture.dots': 'Puntos',
  'look.texture.grid': 'Cuadrícula',
  'look.texture.weave': 'Tejido',
  'look.texture.scales': 'Escamas',
  'look.texture.chevron': 'Galón',
  'look.texture.static': 'Grano',
  'look.texture.bricks': 'Ladrillos',
  'look.texture.honeycomb': 'Panal',
  'look.texture.waves': 'Ondas',
  'look.texture.speakers': 'Altavoces',
  'look.texture.image': 'Imagen',
  'look.texture.replace': 'Cambiar imagen',
  'look.texture.fit': 'Ajuste',
  'look.texture.fit.cover': 'Imagen completa',
  'look.texture.fit.tile': 'En mosaico',
  'look.texture.tileSize': 'Tamaño del mosaico',
  'look.texture.motion': 'Se mueve con la música',
  'look.texture.motionHint':
    'Se desplaza un poco, más rápido cuando la música crece y en cada golpe. Quieta mientras el movimiento está reducido.',
  'look.texture.tooBig':
    'Esa imagen es demasiado grande para guardarla. Prueba con una más pequeña.',
  'look.texture.unreadable': 'No se pudo leer ese archivo como imagen.',
  'look.channels': 'Canales',
  'look.channels.joined': 'Unidos',
  'look.channels.split': 'Izquierdo y derecho',
  'look.fineDetail': 'Detalle fino',
  'look.fineDetailHint':
    'Cada nota y cada armónico por separado, con los más fuertes nombrados.',
  'look.edit': 'Editar estilo',
  'look.close': 'Cerrar el diseñador de estilos',
  'look.closeHint': 'Cerrar sin guardar (Esc)',
  'look.pickForm': 'Elige la forma con el selector superior o pulsa Espacio.',
  'look.colourBy': 'Colorear por',
  'look.palette.cycle': 'Coloreado',
  'look.palette.needsSecond':
    'Elige un segundo color en Tono, en el menú, para colorear el look por frecuencia, nivel o calor',
  'look.palette.flat': 'Plano',
  'look.palette.flatHint': 'Un color para toda la figura',
  'look.palette.frequency': 'Frecuencia',
  'look.palette.frequencyHint':
    'El color recorre el eje e indica dónde está cada barra en el rango.',
  'look.palette.level': 'Nivel',
  'look.palette.levelHint':
    'El color sube por el eje e indica el volumen de cada barra.',
  'look.palette.heat': 'Calor',
  'look.palette.heatHint':
    'El color sigue el volumen, del primer color al último.',
  'look.palette.auto': 'Auto',
  'look.palette.autoHint':
    'Cada forma con su propio color: una carretera iluminada por el volumen, las barras por su posición.',
  'look.colours': 'Colores',
  'look.coloursFollowWindow':
    'Sigue los colores de la ventana. Cambia uno para que sean de este estilo.',
  'look.colourValue': 'Color {number}: {colour}',
  'look.removeColour': 'Quitar color {number}',
  'look.custom': 'Personalizado',
  'look.customColour': 'Cualquier otro color',
  'look.gradients': 'Degradados',
  'look.windowColours': 'Colores de la ventana',
  'look.gradientHint':
    'Haz clic en la barra para añadir un color. Arrastra uno para moverlo.',
  'look.gradientFull': 'Un degradado admite hasta {count} colores.',
  'look.axis.bass': 'Graves',
  'look.axis.treble': 'Agudos',
  'look.axis.quiet': 'Suave',
  'look.axis.loud': 'Fuerte',
  'look.pieces': 'Piezas',
  'look.gap': 'Separación',
  'look.attack': 'Ataque',
  'look.release': 'Caída',
  'look.releaseHint': 'Cuánto tarda un pico en caer',
  'look.drawnAs': 'Dibujado como',
  'look.filled': 'Relleno',
  'look.stroked': 'Trazo',
  'look.fill': 'Relleno',
  'look.weight': 'Grosor',
  'look.glow': 'Resplandor',
  'look.off': 'Apagado',
  'look.glowHint': 'Cuánto crece y brilla la figura con el ritmo.',
  'look.rainbowBorder': 'Borde colorido',
  'look.rainbowBorderHint':
    'Rodea la gráfica con un color que recorre los colores de la ventana.',
  'look.borderWeight': 'Grosor del borde',
  'look.litPeaks': 'Picos iluminados',
  'look.cut': 'Cuerpo',
  'look.cut.none': 'Entero',
  'look.cut.segments': 'Segmentos',
  'look.cut.pixels': 'Píxeles',
  'look.cut.lamps': 'Lámparas',
  'look.cut.strata': 'Estratos',
  'look.cutSize': 'Tamaño de celda',
  'look.finish': 'Luz',
  'look.finish.flat': 'Plana',
  'look.finish.glass': 'Cristal',
  'look.finish.satin': 'Satén',
  'look.finish.sheen': 'Brillo',
  'look.pulse': 'Pulso del ritmo',
  'look.pulseHint':
    'Cuánto se enciende la figura en sus propios colores en cada golpe.',
  'look.particles': 'Partículas',
  'look.particles.none': 'Ninguna',
  'look.particles.sparks': 'Chispas',
  'look.particles.motes': 'Motas',
  'look.particles.flakes': 'Copos',
  'look.particleAmount': 'Cantidad',
  'look.name': 'Nombre',
  'look.resetAll': 'Restablecer todos los ajustes',
  'look.resetAllHint': 'Restaurar los ajustes originales de esta forma',
  'look.export': 'Exportar este estilo a un archivo',
  'look.exportHint': 'Guardar este estilo en un archivo para compartirlo',
  'look.import': 'Importar un estilo desde un archivo',
  'look.delete': 'Eliminar este estilo',
  'look.save': 'Guardar',
  'look.saveHint': 'Guardar estos cambios en este estilo',
  'look.saveCopy': 'Guardar copia',
  'look.saveCopyHint': 'Guardar estos cambios como un estilo tuyo',
  'look.copyName': 'Nombre para una copia',
  'look.restore': 'Restaurar original',
  'look.restoreHint': 'Dejar este estilo exactamente como viene en FluidEQ',
  'look.full': 'La lista está llena; elimina un estilo para dejar espacio',
  'look.error.emptyFile': 'No se encontraron estilos en ese archivo.',
  'look.error.readFile': 'FluidEQ no pudo leer ese archivo de estilo.',
  'look.meter.bar': 'Barra',
  'look.meter.segments': 'Segmentos',
  'look.meter.leds': 'LEDs',
  'look.meter.fluid': 'Fluido',
  'look.meter.mercury': 'Mercurio',
  'look.meter.needle': 'Aguja',
  'look.meter.pulse': 'Pulso',
  'look.meter.stack': 'Pila',
  'look.meter.flow': 'Flujo',
  'look.meter.center': 'Centro',
  'look.meter.off': 'Apagado',
  'share.save': 'Guardar tarjeta',
  'share.copyCard': 'Copiar tarjeta',
  'share.post.x':
    '{name} es un ecualizador para todo el sistema, gratis y de código abierto, para Windows, macOS y Linux. Ajusta una salida una vez y todas sus apps la siguen.',
  'share.post.linkedin':
    '{name} es un ecualizador para todo el sistema, gratis y de código abierto, para Windows, macOS y Linux. Cada ajuste pertenece a la salida en la que se hizo, así que la afinación correcta sigue al dispositivo correcto sin cambiar nada a mano: una medición publicada de tus auriculares exactos, curvas de sonido seleccionadas y un Auto EQ que recuerda el sonido que le diste a cada canción, todo dibujado sobre la respuesta en vivo.',
  'share.post.facebook':
    'Si tus auriculares suenan mal en la mitad de las apps que usas, esto lo arregla de una vez. {name} es un ecualizador para todo el sistema, gratis y de código abierto, para Windows, macOS y Linux. Ajusta cada salida una vez, con una corrección para tu modelo exacto de auriculares, curvas de sonido y un Auto EQ que recuerda el sonido de cada canción, y sigue a ese dispositivo por sí solo.',
  'share.post.copy':
    '{name} es un ecualizador para todo el sistema, gratis y de código abierto, para Windows, macOS y Linux. Ajusta cada salida una vez, con corrección de auriculares, curvas de sonido y un Auto EQ que recuerda el sonido de cada canción, y la afinación correcta sigue al dispositivo correcto por sí sola.',
  'share.cardCopied': 'Copiada — pégala ahí',
  'share.copyText': 'Copiar texto',
  'share.copied': 'Copiado',
  'share.linkOnly': 'Solo comparte el enlace: pega el texto tú mismo',
  'support.close': 'Cerrar',
  'support.coffee': 'Invítame a un café',
  'support.github': 'Patrocinar en GitHub',
  'support.coffee.hint':
    'Una propina puntual, sin necesidad de cuenta. Pulsa para abrirlo en el navegador o escanea el código con el móvil.',
  'support.pet.title': 'Apoya el trabajo',
  'support.pet.thanks': 'Gracias por apoyar FluidEQ',
  'support.qr.coffee': 'Código QR de la página de Buy me a coffee',
};

export default look;
