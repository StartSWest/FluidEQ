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
  'look.textureStyle': 'Textur',
  'look.texture.none': 'Schlicht',
  'look.texture.hatch': 'Schraffur',
  'look.texture.crosshatch': 'Kreuzschraffur',
  'look.texture.rules': 'Linien',
  'look.texture.pinstripe': 'Nadelstreifen',
  'look.texture.dots': 'Punkte',
  'look.texture.grid': 'Raster',
  'look.texture.weave': 'Geflecht',
  'look.texture.scales': 'Schuppen',
  'look.texture.chevron': 'Chevron',
  'look.texture.static': 'Korn',
  'look.texture.bricks': 'Ziegel',
  'look.texture.honeycomb': 'Waben',
  'look.texture.waves': 'Wellen',
  'look.texture.speakers': 'Lautsprecher',
  'look.texture.image': 'Bild',
  'look.texture.replace': 'Bild ändern',
  'look.texture.fit': 'Anpassung',
  'look.texture.fit.cover': 'Ganzes Bild',
  'look.texture.fit.tile': 'Gekachelt',
  'look.texture.tileSize': 'Kachelgröße',
  'look.texture.motion': 'Bewegt sich mit der Musik',
  'look.texture.motionHint':
    'Driftet leicht, schneller, wenn die Musik anzieht, und auf jedem Beat. Still, solange Bewegung reduziert ist.',
  'look.texture.tooBig':
    'Dieses Bild ist zu groß zum Speichern. Wählen Sie ein kleineres.',
  'look.texture.unreadable':
    'Diese Datei konnte nicht als Bild gelesen werden.',
  'look.channels': 'Kanäle',
  'look.channels.joined': 'Zusammen',
  'look.channels.split': 'Links & rechts',
  'look.fineDetail': 'Feine Details',
  'look.fineDetailHint':
    'Jeder Ton und jeder Oberton für sich, die lautesten mit Frequenz.',
  'look.edit': 'Darstellung bearbeiten',
  'look.close': 'Darstellungseditor schließen',
  'look.closeHint': 'Ohne Speichern schließen (Esc)',
  'look.pickForm': 'Oben eine Form wählen oder die Leertaste drücken.',
  'look.colourBy': 'Einfärben nach',
  'look.palette.cycle': 'Färbung',
  'look.palette.needsSecond':
    'Wählen Sie im Menü unter Farbton eine zweite Farbe, um den Look nach Frequenz, Pegel oder Hitze einzufärben',
  'look.palette.flat': 'Einheitlich',
  'look.palette.flatHint': 'Eine Farbe für die gesamte Form',
  'look.palette.frequency': 'Frequenz',
  'look.palette.frequencyHint':
    'Die Farbe läuft über die Achse und zeigt die Position jedes Balkens.',
  'look.palette.level': 'Pegel',
  'look.palette.levelHint':
    'Die Farbe läuft die Achse hinauf und zeigt die Lautstärke jedes Balkens.',
  'look.palette.heat': 'Hitze',
  'look.palette.heatHint':
    'Die Farbe folgt der Lautstärke, von der ersten Farbe bis zur letzten.',
  'look.palette.auto': 'Auto',
  'look.palette.autoHint':
    'Jede Form in ihrer eigenen Färbung – eine Straße nach Lautstärke, Balken nach Position.',
  'look.colours': 'Farben',
  'look.coloursFollowWindow':
    'Folgt den Farben des Fensters. Ändern Sie eine, damit sie zu diesem Stil gehören.',
  'look.colourValue': 'Farbe {number}: {colour}',
  'look.removeColour': 'Farbe {number} entfernen',
  'look.custom': 'Benutzerdefiniert',
  'look.customColour': 'Eine andere Farbe',
  'look.gradients': 'Verläufe',
  'look.windowColours': 'Farben des Fensters',
  'look.gradientHint':
    'Klicken Sie auf den Balken, um eine Farbe hinzuzufügen. Ziehen Sie eine, um sie zu verschieben.',
  'look.gradientFull': 'Ein Verlauf fasst bis zu {count} Farben.',
  'look.axis.bass': 'Bass',
  'look.axis.treble': 'Höhen',
  'look.axis.quiet': 'Leise',
  'look.axis.loud': 'Laut',
  'look.pieces': 'Teile',
  'look.gap': 'Abstand',
  'look.attack': 'Attack',
  'look.release': 'Release',
  'look.releaseHint': 'Wie lange eine Spitze stehen bleibt, bevor sie abfällt',
  'look.drawnAs': 'Zeichenart',
  'look.filled': 'Gefüllt',
  'look.stroked': 'Kontur',
  'look.fill': 'Füllung',
  'look.weight': 'Stärke',
  'look.glow': 'Leuchten',
  'look.off': 'Aus',
  'look.glowHint': 'Wie stark die Form im Takt wächst und aufleuchtet.',
  'look.rainbowBorder': 'Bunter Rand',
  'look.rainbowBorderHint':
    'Umrahmt das Diagramm mit einer Farbe, die die Farben des Fensters durchläuft.',
  'look.borderWeight': 'Randstärke',
  'look.litPeaks': 'Leuchtende Spitzen',
  'look.cut': 'Körper',
  'look.cut.none': 'Ganz',
  'look.cut.segments': 'Segmente',
  'look.cut.pixels': 'Pixel',
  'look.cut.lamps': 'Lampen',
  'look.cut.strata': 'Schichten',
  'look.cutSize': 'Zellengröße',
  'look.finish': 'Licht',
  'look.finish.flat': 'Flach',
  'look.finish.glass': 'Glas',
  'look.finish.satin': 'Satin',
  'look.finish.sheen': 'Glanz',
  'look.pulse': 'Beat-Puls',
  'look.pulseHint':
    'Wie stark die Form bei jedem Schlag in ihren eigenen Farben aufleuchtet.',
  'look.particles': 'Partikel',
  'look.particles.none': 'Keine',
  'look.particles.sparks': 'Funken',
  'look.particles.motes': 'Staub',
  'look.particles.flakes': 'Flocken',
  'look.particleAmount': 'Menge',
  'look.name': 'Name',
  'look.resetAll': 'Alle Einstellungen zurücksetzen',
  'look.resetAllHint': 'Alle Einstellungen auf die Vorgaben zurücksetzen',
  'look.export': 'Diese Darstellung in eine Datei exportieren',
  'look.exportHint': 'Diese Darstellung als teilbare Datei speichern',
  'look.import': 'Darstellung aus einer Datei importieren',
  'look.delete': 'Diese Darstellung löschen',
  'look.save': 'Speichern',
  'look.saveHint': 'Diese Änderungen an dieser Darstellung behalten',
  'look.saveCopy': 'Als Kopie speichern',
  'look.saveCopyHint': 'Diese Änderungen als eigene Darstellung behalten',
  'look.copyName': 'Name für eine Kopie',
  'look.restore': 'Original',
  'look.restoreHint':
    'Diesen Stil genau so zurückholen, wie FluidEQ ihn mitbringt',
  'look.full':
    'Die Liste ist voll — eine Darstellung löschen, um Platz zu schaffen',
  'look.error.emptyFile':
    'In dieser Datei wurden keine Darstellungen gefunden.',
  'look.error.readFile': 'FluidEQ konnte diese Darstellungsdatei nicht lesen.',
  'look.meter.bar': 'Balken',
  'look.meter.segments': 'Segmente',
  'look.meter.leds': 'LEDs',
  'look.meter.fluid': 'Flüssig',
  'look.meter.mercury': 'Quecksilber',
  'look.meter.needle': 'Nadel',
  'look.meter.pulse': 'Puls',
  'look.meter.stack': 'Stapel',
  'look.meter.flow': 'Fluss',
  'look.meter.center': 'Mitte',
  'look.meter.off': 'Aus',
  'share.save': 'Karte speichern',
  'share.copyCard': 'Karte kopieren',
  'share.post.x':
    '{name} ist ein kostenloser, quelloffener systemweiter Equalizer für Windows, macOS und Linux. Stellen Sie einen Ausgang einmal ein, und jede App darauf folgt.',
  'share.post.linkedin':
    '{name} ist ein kostenloser, quelloffener systemweiter Equalizer für Windows, macOS und Linux. Jede Einstellung gehört zu dem Ausgang, auf dem sie entstand, also folgt die richtige Abstimmung dem richtigen Gerät, ohne dass Sie etwas umschalten: eine veröffentlichte Messung Ihres genauen Kopfhörers, ausgewählte Klangkurven und ein Auto EQ, der sich den Klang jedes Songs merkt, alles über dem Live-Frequenzgang gezeichnet.',
  'share.post.facebook':
    'Wenn Ihr Kopfhörer in der Hälfte Ihrer Apps falsch klingt, behebt das hier es ein für alle Mal. {name} ist ein kostenloser, quelloffener systemweiter Equalizer für Windows, macOS und Linux. Stellen Sie jeden Ausgang einmal ein, mit einer Korrektur für Ihr genaues Kopfhörermodell, Klangkurven und einem Auto EQ, der sich den Klang jedes Songs merkt, und er folgt diesem Gerät von selbst.',
  'share.post.copy':
    '{name} ist ein kostenloser, quelloffener systemweiter Equalizer für Windows, macOS und Linux. Stellen Sie jeden Ausgang einmal ein, mit Kopfhörerkorrektur, Klangkurven und einem Auto EQ, der sich den Klang jedes Songs merkt, und die richtige Abstimmung folgt dem richtigen Gerät von selbst.',
  'share.cardCopied': 'Kopiert — einfach einfügen',
  'share.copyText': 'Text kopieren',
  'share.copied': 'Kopiert',
  'share.linkOnly': 'Teilt nur den Link – den Text fügen Sie selbst ein',
  'support.close': 'Schließen',
  'support.coffee': 'Spendieren Sie mir einen Kaffee',
  'support.github': 'Auf GitHub unterstützen',
  'support.coffee.hint':
    'Ein einmaliges Trinkgeld, ohne Konto. Klicken, um es im Browser zu öffnen, oder den Code mit dem Handy scannen.',
  'support.pet.title': 'Die Arbeit unterstützen',
  'support.pet.thanks': 'Danke, dass Sie FluidEQ unterstützen',
  'support.qr.coffee': 'QR-Code für die Buy-me-a-coffee-Seite',
};

export default look;
