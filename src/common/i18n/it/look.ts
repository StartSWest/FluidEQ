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
  'look.textureStyle': 'Trama',
  'look.texture.none': 'Liscio',
  'look.texture.hatch': 'Tratteggio',
  'look.texture.crosshatch': 'Tratteggio incrociato',
  'look.texture.rules': 'Righe',
  'look.texture.pinstripe': 'Gessato',
  'look.texture.dots': 'Punti',
  'look.texture.grid': 'Griglia',
  'look.texture.weave': 'Intreccio',
  'look.texture.scales': 'Squame',
  'look.texture.chevron': 'Chevron',
  'look.texture.static': 'Grana',
  'look.texture.bricks': 'Mattoni',
  'look.texture.honeycomb': 'Nido d’ape',
  'look.texture.waves': 'Onde',
  'look.texture.speakers': 'Altoparlanti',
  'look.texture.image': 'Immagine',
  'look.texture.replace': 'Cambia immagine',
  'look.texture.fit': 'Adattamento',
  'look.texture.fit.cover': 'Immagine intera',
  'look.texture.fit.tile': 'Affiancata',
  'look.texture.tileSize': 'Dimensione riquadro',
  'look.texture.motion': 'Si muove con la musica',
  'look.texture.motionHint':
    'Scorre un poco, più veloce quando la musica cresce e a ogni battito. Ferma mentre il movimento è ridotto.',
  'look.texture.tooBig':
    'Questa immagine è troppo grande da conservare. Provane una più piccola.',
  'look.texture.unreadable':
    'Non è stato possibile leggere questo file come immagine.',
  'look.channels': 'Canali',
  'look.channels.joined': 'Uniti',
  'look.channels.split': 'Sinistro e destro',
  'look.fineDetail': 'Dettaglio fine',
  'look.fineDetailHint':
    'Ogni nota e ogni armonico a sé, con la frequenza dei più forti.',
  'look.edit': 'Modifica aspetto',
  'look.close': 'Chiudi l’editor dell’aspetto',
  'look.closeHint': 'Chiudi senza salvare (Esc)',
  'look.pickForm': 'Scegli la forma dal selettore sopra o premi Spazio.',
  'look.colourBy': 'Colora per',
  'look.palette.cycle': 'Colorazione',
  'look.palette.needsSecond':
    'Scegli un secondo colore in Tinta, nel menu, per colorare il look per frequenza, livello o calore',
  'look.palette.flat': 'Uniforme',
  'look.palette.flatHint': 'Un colore per tutta la figura',
  'look.palette.frequency': 'Frequenza',
  'look.palette.frequencyHint':
    'Il colore percorre l’asse e indica la posizione di ogni barra.',
  'look.palette.level': 'Livello',
  'look.palette.levelHint':
    'Il colore sale lungo l’asse e indica l’intensità di ogni barra.',
  'look.palette.heat': 'Calore',
  'look.palette.heatHint':
    "Il colore segue il volume, dal primo colore all'ultimo.",
  'look.palette.auto': 'Auto',
  'look.palette.autoHint':
    'Ogni forma con il proprio colore: una strada illuminata dal volume, le barre dalla posizione.',
  'look.colours': 'Colori',
  'look.coloursFollowWindow':
    'Segue i colori della finestra. Cambiane uno per renderli di questo stile.',
  'look.colourValue': 'Colore {number}: {colour}',
  'look.removeColour': 'Rimuovi colore {number}',
  'look.custom': 'Personalizzato',
  'look.customColour': 'Qualsiasi altro colore',
  'look.gradients': 'Sfumature',
  'look.windowColours': 'Colori della finestra',
  'look.gradientHint':
    'Fai clic sulla barra per aggiungere un colore. Trascinane uno per spostarlo.',
  'look.gradientFull': 'Una sfumatura contiene fino a {count} colori.',
  'look.axis.bass': 'Bassi',
  'look.axis.treble': 'Acuti',
  'look.axis.quiet': 'Piano',
  'look.axis.loud': 'Forte',
  'look.pieces': 'Elementi',
  'look.gap': 'Spaziatura',
  'look.attack': 'Attacco',
  'look.release': 'Rilascio',
  'look.releaseHint': 'Quanto resta un picco prima di scendere',
  'look.drawnAs': 'Disegno',
  'look.filled': 'Riempito',
  'look.stroked': 'Contorno',
  'look.fill': 'Riempimento',
  'look.weight': 'Spessore',
  'look.glow': 'Bagliore',
  'look.off': 'Disattivato',
  'look.glowHint': 'Quanto la figura cresce e si illumina a ritmo.',
  'look.rainbowBorder': 'Bordo colorato',
  'look.rainbowBorderHint':
    'Circonda il grafico con un colore che percorre i colori della finestra.',
  'look.borderWeight': 'Spessore bordo',
  'look.litPeaks': 'Picchi luminosi',
  'look.cut': 'Corpo',
  'look.cut.none': 'Intero',
  'look.cut.segments': 'Segmenti',
  'look.cut.pixels': 'Pixel',
  'look.cut.lamps': 'Lampade',
  'look.cut.strata': 'Strati',
  'look.cutSize': 'Dimensione cella',
  'look.finish': 'Luce',
  'look.finish.flat': 'Piatta',
  'look.finish.glass': 'Vetro',
  'look.finish.satin': 'Raso',
  'look.finish.sheen': 'Riflesso',
  'look.pulse': 'Pulsazione',
  'look.pulseHint':
    'Quanto la figura si accende nei suoi colori a ogni battito.',
  'look.particles': 'Particelle',
  'look.particles.none': 'Nessuna',
  'look.particles.sparks': 'Scintille',
  'look.particles.motes': 'Pulviscolo',
  'look.particles.flakes': 'Fiocchi',
  'look.particleAmount': 'Quantità',
  'look.name': 'Nome',
  'look.resetAll': 'Ripristina tutte le impostazioni',
  'look.resetAllHint': 'Ripristina le impostazioni originali della forma',
  'look.export': 'Esporta questo aspetto in un file',
  'look.exportHint': 'Salva questo aspetto in un file condivisibile',
  'look.import': 'Importa un aspetto da un file',
  'look.delete': 'Elimina questo aspetto',
  'look.save': 'Salva',
  'look.saveHint': 'Tieni queste modifiche su questo aspetto',
  'look.saveCopy': 'Salva copia',
  'look.saveCopyHint': 'Tieni queste modifiche come un aspetto tuo',
  'look.copyName': 'Nome per una copia',
  'look.restore': 'Ripristina originale',
  'look.restoreHint':
    'Riporta questo stile esattamente a come lo fornisce FluidEQ',
  'look.full': 'L’elenco è pieno — elimina un aspetto per fare spazio',
  'look.error.emptyFile': 'Nessun aspetto trovato in questo file.',
  'look.error.readFile':
    'FluidEQ non ha potuto leggere questo file di aspetto.',
  'look.meter.bar': 'Barra',
  'look.meter.segments': 'Segmenti',
  'look.meter.leds': 'LED',
  'look.meter.fluid': 'Fluido',
  'look.meter.mercury': 'Mercurio',
  'look.meter.needle': 'Ago',
  'look.meter.pulse': 'Impulso',
  'look.meter.stack': 'Pila',
  'look.meter.flow': 'Flusso',
  'look.meter.center': 'Centro',
  'look.meter.off': 'Spento',
  'share.save': 'Salva scheda',
  'share.copyCard': 'Copia scheda',
  'share.post.x':
    '{name} è un equalizzatore per tutto il sistema, gratuito e open source, per Windows, macOS e Linux. Regola un’uscita una volta e tutte le app su di essa la seguono.',
  'share.post.linkedin':
    '{name} è un equalizzatore per tutto il sistema, gratuito e open source, per Windows, macOS e Linux. Ogni impostazione appartiene all’uscita su cui è stata fatta, così la taratura giusta segue il dispositivo giusto senza cambiare nulla a mano: una misura pubblicata delle tue cuffie esatte, curve di suono scelte e un Auto EQ che ricorda il suono che hai dato a ogni brano, tutto disegnato sulla risposta dal vivo.',
  'share.post.facebook':
    'Se le tue cuffie suonano male in metà delle app che usi, questo lo risolve una volta per tutte. {name} è un equalizzatore per tutto il sistema, gratuito e open source, per Windows, macOS e Linux. Regola ogni uscita una volta, con una correzione per il tuo modello esatto di cuffie, curve di suono e un Auto EQ che ricorda il suono di ogni brano, e segue quel dispositivo da solo.',
  'share.post.copy':
    '{name} è un equalizzatore per tutto il sistema, gratuito e open source, per Windows, macOS e Linux. Regola ogni uscita una volta, con la correzione delle cuffie, curve di suono e un Auto EQ che ricorda il suono di ogni brano, e la taratura giusta segue il dispositivo giusto da sola.',
  'share.cardCopied': 'Copiata — incollala',
  'share.copyText': 'Copia testo',
  'share.copied': 'Copiato',
  'share.linkOnly': 'Condivide solo il link: incolla il testo tu stesso',
  'support.close': 'Chiudi',
  'support.coffee': 'Offrimi un caffè',
  'support.github': 'Sostieni su GitHub',
  'support.coffee.hint':
    'Una mancia una tantum, senza account. Clicca per aprirlo nel browser oppure scansiona il codice col telefono.',
  'support.pet.title': 'Sostieni il lavoro',
  'support.pet.thanks': 'Grazie per sostenere FluidEQ',
  'support.qr.coffee': 'Codice QR della pagina Buy me a coffee',
};

export default look;
