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
  'help.dialogue.title': 'Dialog: die Stimmen im Film hören',
  'help.dialogue.intro':
    'Dialog hält die Stimmen eines Films über Explosionen, Musik und Effekten. Laute Momente werden an den Stimmen selbst gemessen, sodass Sie nicht ständig an der Lautstärke drehen müssen.',
  'help.dialogue.steps':
    'Öffnen Sie DSP → Dialog, schalten Sie den Filter ein und wählen Sie ein Profil: Film, Synchronfassung, Nacht oder Serien. Die Presets Film und Film · Raum schalten ihn für Sie ein.\nErhöhen Sie Klarheit, bis jedes Wort gut zu verstehen ist: Sie bestimmt, wie weit alles andere zurücktritt, während jemand spricht.\nErhöhen Sie Begrenzung, wenn Explosionen noch herausspringen: Sie bestimmt, wie weit ein lauter Moment über den Stimmen liegen darf.\nSchalten Sie Nur Stimmen ein, um zu hören, was der Filter als Stimmen erkennt, und danach wieder aus.\nFür eine sauberere Trennung laden Sie das Stimmmodell und schalten KI-Stimmen ein. Das braucht mehr Prozessorleistung und verzögert den Ton um etwa 90 ms.',
  'help.dialogue.tip':
    'Wenn der Hintergrund hörbar pumpt, verringern Sie Klarheit. Dialog ist für Filme und Serien gedacht; lassen Sie ihn bei Musik ausgeschaltet.',
  'help.dialogue.keywords':
    'dialog, stimmen, sprache, film, kino, synchronfassung, explosionen, effekte, lautstärke, nacht, serien, klarheit, begrenzung, ki-stimmen',
};
