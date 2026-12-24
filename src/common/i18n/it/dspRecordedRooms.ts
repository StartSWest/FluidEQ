/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Recorded rooms in the Room's page: the menu's group, its two dialogs, and
 * why a file somebody picked is no room (`dsp.room.recorded.*`).
 */
export default {
  'dsp.room.recorded.title': 'Stanze registrate',
  'dsp.room.recorded.mine': 'Le mie stanze',
  'dsp.room.recorded.library': 'Libreria di stanze',
  'dsp.room.recorded.hint':
    'Stanze vere, così come chi ci stava seduto sentiva i diffusori.',
  'dsp.room.recorded.stereo': 'Stereo',
  'dsp.room.recorded.count': '{count} diffusori',
  'dsp.room.recorded.own': 'Una tua registrazione',
  'dsp.room.recorded.where': 'Dove',
  'dsp.room.recorded.speakers': 'Diffusori',
  'dsp.room.recorded.reverb': 'Riverbero',
  'dsp.room.recorded.recordedWith': 'Registrata con',
  'dsp.room.recorded.credit': 'Autori',
  'dsp.room.recorded.adapted': '{names}. Adattata per FluidEQ.',
  'dsp.room.recorded.licence': 'Licenza',
  'dsp.room.recorded.use': 'Usa questa stanza',
  'dsp.room.recorded.pickFiles': 'Scegli i file',
  'dsp.room.recorded.pickFolder': 'Scegli una cartella',
  'dsp.room.recorded.pickHint':
    'File WAV, una cartella che li contiene, un file di HeSuVi o Impulcifer, o una configurazione di Equalizer APO.',
  'dsp.room.recorded.empty': 'Non hai ancora stanze tue',
  'dsp.room.recorded.mirrored': 'ricavato dal diffusore opposto',
  'dsp.room.recorded.leftOut':
    'L’equalizzatore di questa configurazione non fa parte della stanza ed è stato lasciato fuori.',
  'dsp.room.recorded.name': 'Nome',
  'dsp.room.recorded.dummyHead': 'Una testa artificiale',
  'dsp.room.recorded.ownEars': 'Le mie orecchie, cuffie già corrette',
  'dsp.room.recorded.save': 'Salva e usa',
  'dsp.room.recorded.remove': 'Rimuovi',
  'dsp.room.recorded.doubled':
    'Questa stanza corregge già le tue cuffie, e anche la correzione delle cuffie è attiva.',
  'dsp.room.recorded.resting':
    'Distanza, Dimensione, Pareti, Testa e il posto dei diffusori arrivano con la registrazione.',
  'dsp.room.recorded.missing': 'Manca la registrazione di questa stanza',
  'dsp.room.recorded.engineOld':
    'Le stanze registrate richiedono il FluidEQ Engine più recente. La Stanza parte appena il motore è aggiornato.',
  'dsp.room.recorded.refused.oneEar':
    'Questo file ha un solo canale per diffusore. Una stanza ne richiede due: uno per ogni orecchio.',
  'dsp.room.recorded.refused.channels':
    'Il numero di canali di questo file non corrisponde a nessun tipo di stanza che FluidEQ conosce.',
  'dsp.room.recorded.refused.mixed':
    'Questi file non sono della stessa stanza: frequenze di campionamento o canali non coincidono.',
  'dsp.room.recorded.refused.noFront':
    'In questa registrazione non c’è una coppia di diffusori davanti.',
  'dsp.room.recorded.refused.noRoom':
    'Questa configurazione non forma una stanza.',
  'dsp.room.recorded.refused.network':
    'Questa configurazione punta a un file in rete, che FluidEQ non apre.',
  'dsp.room.recorded.refused.missingFile':
    'Un file di cui questa stanza ha bisogno non è al suo posto.',
  'dsp.room.recorded.refused.noFiles': 'Qui non ci sono file WAV.',
  'dsp.room.recorded.refused.tooLarge':
    'È troppo grande per essere una stanza.',
};
