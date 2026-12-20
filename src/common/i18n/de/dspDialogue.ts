/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue's page (`dsp.dialogue.*`), its profiles' names and its line in
 * Help's DSP list, in a file of their own as the knob EQ's are. The voice
 * model's download says the words the Denoise card already has
 * (`dsp.denoise.voiceDownload` and the two beside it).
 */
export default {
  'dsp.dialogue.title': 'Dialog',
  'dsp.dialogue.description':
    'Hält die Stimmen eines Films über Explosionen, Musik und Effekten, gemessen an den Stimmen selbst, damit Sie nie an der Lautstärke drehen müssen.',
  'dsp.dialogue.engineOld':
    'Dialog braucht die neueste FluidEQ Engine. Der Rest des Racks spielt; dieser Filter startet, sobald die Engine aktualisiert ist.',
  'dsp.dialogue.picture': 'Was die Regler mit einer Minute Film machen',
  'dsp.dialogue.voices': 'Stimmen',
  'dsp.dialogue.ceiling': 'Am lautesten +{db} dB',
  'dsp.dialogue.asMixed': 'Wie gemischt',
  'dsp.dialogue.asHeard': 'Wie Sie es hören',
  'dsp.dialogue.clarity': 'Klarheit',
  'dsp.dialogue.clarityTitle': 'Während jemand spricht',
  'dsp.dialogue.clarityHint': 'Alles andere tritt zurück',
  'dsp.dialogue.clarityFigure': '−{db} dB',
  'dsp.dialogue.guard': 'Begrenzung',
  'dsp.dialogue.guardTitle': 'Laute Momente',
  'dsp.dialogue.guardHint': 'Nie mehr als so viel über den Stimmen',
  'dsp.dialogue.guardFigure': '+{db} dB',
  'dsp.dialogue.ai': 'KI-Stimmen',
  'dsp.dialogue.aiHint':
    'Findet die Stimmen mit dem Stimmmodell, sodass Musik und Explosionen doppelt so weit zurücktreten, ohne die Stimmen mitzunehmen. Braucht mehr Prozessorleistung und verzögert den Ton um etwa 90 ms.',
  'dsp.dialogue.aiMissing':
    'Braucht das Stimmmodell, den 10-MB-Download, den das Modul Stimme der Rauschentfernung nutzt. Es läuft auf diesem PC; nichts wird irgendwohin gesendet.',
  'dsp.dialogue.isolate': 'Nur Stimmen',
  'dsp.dialogue.isolateHint':
    'Nur die Stimmen hören, so wie dieser Filter sie findet',
  'dsp.dialoguePreset.movie': 'Film',
  'dsp.dialoguePreset.dubbed': 'Synchronfassung',
  'dsp.dialoguePreset.night': 'Nacht',
  'dsp.dialoguePreset.gentle': 'Serien',
  'help.dsp.dialogue':
    'Hält die Stimmen eines Films über Explosionen und Musik.',
};
