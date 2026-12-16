/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The main menu's Features column and the first launch's choice of parts
 * (`common/features.ts`): which parts of FluidEQ run, and what each one
 * stops when it is switched off.
 */
export default {
  'features.title': 'Funzioni',
  'features.preset.everything': 'Tutto',
  'features.preset.audio': 'Solo elaborazione audio',
  'features.preset.headphone': 'Solo EQ delle cuffie',
  'features.preset.own': 'La tua scelta',
  'features.fixed': 'EQ e motore audio',
  'features.always': 'Sempre attivi',
  'features.stops.dsp':
    'Disattivato: gli effetti DSP smettono di elaborare il suono',
  'features.stops.mic':
    'Disattivato: il tuo microfono si sente senza i suoi effetti',
  'features.stops.games': 'Disattivato: niente controlla quale gioco è aperto',
  'features.stops.library':
    'Disattivato: nessuna scansione delle cartelle musicali e nessun lettore',
  'features.stops.karaoke':
    'Disattivato: nessuna separazione dei brani e nessun palco',
  'features.stops.video':
    'Disattivato: il suo browser integrato non viene mai avviato',
  'features.stops.share':
    'Disattivato: nessuna connessione di rete e nessun servizio di condivisione',
  'features.offFree': 'Disattivato: non costa nulla',
  'features.welcome.eyebrow': 'Ti diamo il benvenuto in {product}',
  'features.welcome.title': 'Per cosa lo userai?',
  'features.welcome.body':
    'Ciò che lasci disattivato non occupa schede, memoria né tempo del processore. L’EQ e il motore audio sono sempre attivi. Puoi cambiarlo quando vuoi dal menu principale.',
  'features.welcome.each': 'Scegli una per una',
  'features.welcome.start': 'Inizia',
  'features.preset.player': 'Suono e lettore',
  'features.presetFor.everything': 'Per tutto FluidEQ: ogni parte attiva',
  'features.presetFor.player':
    'Per ascoltare la tua musica: tutto il suono, la Libreria e il Karaoke',
  'features.presetFor.audio':
    'Per regolare il suono di ogni programma: EQ, DSP, Microfono e Laboratorio gaming',
  'features.presetFor.headphone': 'Solo per cuffie corrette: l’EQ e basta',
  'features.dspOff.hint': 'DSP disattivato: {rack}',
  'features.dspOff.notes':
    'Il DSP è disattivato, quindi il rack di questo preset non suona. La sua curva suona ancora nell’EQ principale.',
  'features.dspOff.turnOn': 'Attiva il DSP per il suono completo',
  'features.dspOff.editing':
    'Il DSP è disattivato: modifichi solo la curva. Il rack resta com’è, per quando il DSP sarà attivo.',
  'features.dspOff.browse': 'Sfoglia i preset',
};
