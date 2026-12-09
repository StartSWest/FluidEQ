/* FluidEQ — GPL-3.0-or-later */
import { Dictionary } from '../en';

const remoteAudio: Partial<Dictionary> = {
  'remoteAudio.lag.in': 'Eingangsverzögerung',
  'remoteAudio.lag.out': 'Ausgangsverzögerung',
  'remoteAudio.lag.value': '≈{milliseconds} ms',
  'remoteAudio.lag.hint':
    'Geschätzte Verzögerung je Richtung: halbe gemessene Netzwerklaufzeit hin und zurück, plus Wiedergabepuffer, gemeldete Ausgabeverzögerung und bekannte EQ/DSP-Verzögerung des Empfängers. Aufnahme und nicht gemeldete Hardwareverzögerungen sind hier nicht messbar. — bedeutet ausgeschaltet, nicht verfügbar oder noch keine aktuellen Daten. Kein zusätzlicher Audiopuffer.',
  'remoteAudio.group.add': 'Computer hinzufügen',
  'remoteAudio.group.title': 'Die ganze Gruppe',
  'remoteAudio.group.mix': 'Ihr Mix',
  'remoteAudio.group.thisPC': 'Dieser PC',
  'remoteAudio.group.receive': 'Empfangen',
  'remoteAudio.group.send': 'Senden',
  'remoteAudio.group.share': 'Teilen',
  'remoteAudio.group.smooth': 'Flüssig',
  'remoteAudio.group.smoothHint':
    'Für Musik: setzt nie aus, spielt etwa eine halbe Sekunde später',
  'remoteAudio.group.options': 'Optionen für {name}',
  'remoteAudio.group.count.one': '{count} Computer',
  'remoteAudio.group.count.few': '{count} Computer',
  'remoteAudio.group.count.many': '{count} Computer',
  'remoteAudio.group.count.other': '{count} Computer',
  'remoteAudio.group.sourceOff': 'Teilen ausgeschaltet',
  'remoteAudio.group.offline': 'Offline',
  'remoteAudio.group.unavailable': 'Systemlautstärke nicht verfügbar',
  'remoteAudio.group.mute': 'Diesen PC stummschalten',
  'remoteAudio.group.unmute': 'Stummschaltung aufheben',
  'remoteAudio.group.output': 'Ausgang',
  'remoteAudio.group.hint':
    'Verbinden Sie einen Computer, um seiner Gruppe beizutreten. Jeder Computer sendet seinen eigenen Ton direkt an die anderen. Passen Sie Ihren Mix hier an.',
  'tabs.share': 'Audio teilen',
  'remoteAudio.title': 'Audio zwischen Ihren Computern teilen',
  'remoteAudio.security': 'Verbindungseigenschaften',
  'remoteAudio.badge.local': 'Nur privates LAN',
  'remoteAudio.badge.lossless': 'Verlustfreie Float32-PCM-Übertragung',
  'remoteAudio.badge.encrypted': 'AES-256-GCM-verschlüsselt',
  'remoteAudio.link.thisComputer': 'Dieser Computer',
  'remoteAudio.link.thisHint':
    'Fügen Sie diesen Code auf dem anderen Computer ein oder den Code des anderen Computers hier. Beides funktioniert.',
  'remoteAudio.link.or': 'oder',
  'remoteAudio.link.otherComputer': 'Code des anderen Computers',
  'remoteAudio.link.codeLabel': 'Verbindungscode',
  'remoteAudio.link.placeholder': 'FLUIDEQ-LAN-2… einfügen',
  'remoteAudio.link.start': 'Verbinden',
  'remoteAudio.link.otherHint':
    'Beide Computer spielen sich sofort gegenseitig. Schalten Sie später eine Richtung aus, wenn Sie nur eine möchten.',
  'remoteAudio.link.once':
    'Nur einmal nötig. Verbundene Computer finden sich nach einem Neustart von selbst wieder, von beiden Seiten.',
  'remoteAudio.link.many':
    'Derselbe Code verbindet beliebig viele Computer, und das Trennen eines Computers lässt die anderen verbunden.',
  'remoteAudio.rule.echoTitle': 'In beide Richtungen, ohne Echo',
  'remoteAudio.rule.echo':
    'Jeder Computer sendet nur, was er selbst abspielt — nie den Ton, den er empfängt —, sodass nichts zurückkommt.',
  'remoteAudio.rule.eqTitle': 'Ihr EQ dort, wo Sie hören',
  'remoteAudio.rule.eq':
    'Der Ton geht unverändert hinaus. Der Computer, an dem Sie ihn hören, wendet seinen EQ, seine Kopfhörerkurve und DSP an — einmal.',
  'remoteAudio.rule.steadyTitle': 'Stabil, ohne Abdriften',
  'remoteAudio.rule.steady':
    'Etwa 30 ms dahinter und dort gehalten: Die beiden Uhren laufen im Gleichschritt, ohne Aussetzer und ohne langsames Abdriften.',
  'remoteAudio.linked.cardLabel': 'Verbindung mit {name}',
  'remoteAudio.linked.bothWays': 'In beide Richtungen',
  'remoteAudio.linked.incomingOnly': 'Nur eingehend',
  'remoteAudio.linked.outgoingOnly': 'Nur ausgehend',
  'remoteAudio.linked.paused': 'Pausiert',
  'remoteAudio.linked.lossless': 'Verlustfrei',
  'remoteAudio.linked.unlink': 'Trennen',
  'remoteAudio.linked.reconnect': 'Neu verbinden',
  'remoteAudio.linked.pause': 'Pausieren',
  'remoteAudio.linked.resume': 'Fortsetzen',
  'remoteAudio.lane.inPaused':
    'Pausiert. Bis Sie fortsetzen, wird hier nichts abgespielt.',
  'remoteAudio.lane.outPaused':
    'Pausiert. Bis Sie fortsetzen, wird nichts gesendet.',
  'remoteAudio.lane.volume': 'Lautstärke des Tons von {name}',
  'remoteAudio.lane.pausedThere': '{name} hat die Verbindung pausiert.',
  'remoteAudio.linked.noEcho':
    'Kein Echo: Der Ton von {name} wird nie dorthin zurückgeschickt.',
  'remoteAudio.linked.untouched':
    'Geht in beide Richtungen unverändert — jeder Computer wendet seinen eigenen EQ und DSP an.',
  'remoteAudio.lane.from': 'Von {name}',
  'remoteAudio.lane.to': 'An {name}',
  'remoteAudio.lane.playsHere': 'Spielt hier',
  'remoteAudio.lane.yourSound': 'Ihr Ton',
  'remoteAudio.lane.playItHere': 'Hier abspielen',
  'remoteAudio.lane.sendMySound': 'Meinen Ton senden',
  'remoteAudio.lane.delay': 'Verzögerung',
  'remoteAudio.lane.sent': 'gesendet',
  'remoteAudio.lane.received': 'empfangen',
  'remoteAudio.lane.milliseconds': '{milliseconds} ms',
  'remoteAudio.lane.megabits': '{megabits} Mbit/s',
  'remoteAudio.lane.receiving': 'Empfang läuft',
  'remoteAudio.lane.paused': 'Pausiert',
  'remoteAudio.lane.inQuiet': 'Auf {name} läuft nichts',
  'remoteAudio.lane.reconnecting': 'Wird neu verbunden…',
  'remoteAudio.lane.unreachable': '{name} nicht im Netzwerk gefunden',
  'remoteAudio.lane.inOff':
    'Ausgeschaltet: Der Ton von {name} wird auf diesem Computer nicht abgespielt.',
  'remoteAudio.lane.inNotSent': 'Bei {name} ist „Meinen Ton senden“ aus.',
  'remoteAudio.lane.inOld':
    '{name} braucht das neueste FluidEQ, um seinen Ton hierher zu senden.',
  'remoteAudio.lane.inOneWay':
    'Wiedergabe in beide Richtungen braucht Windows oder die FluidEQ Engine unter Linux.',
  'remoteAudio.lane.outQuiet': 'Auf diesem Computer läuft nichts',
  'remoteAudio.lane.outSounding': 'Auf diesem Computer läuft Ton',
  'remoteAudio.lane.outOff': 'Senden aus. {name} hört diesen Computer nicht.',
  'remoteAudio.lane.outNotPlayed': 'Bei {name} ist „Hier abspielen“ aus.',
  'remoteAudio.lane.outOld':
    '{name} braucht das neueste FluidEQ, um den Ton dieses Computers abzuspielen.',
  'remoteAudio.lane.outOneWay':
    'Senden in beide Richtungen braucht Windows oder die FluidEQ Engine unter Linux.',
  'remoteAudio.lane.outFailed':
    'Der Ton dieses Computers konnte nicht aufgenommen werden. Schalten Sie „Meinen Ton senden“ aus und wieder ein, um es erneut zu versuchen.',
  'remoteAudio.singlePlayer.title': 'Nur ein Player',
  'remoteAudio.singlePlayer.body':
    'gilt auch für verbundene Computer: Wird auf einem etwas gestartet, pausiert, was auf dem anderen lief.',
  'remoteAudio.code.copy': 'Code kopieren',
  'remoteAudio.code.copied': 'Kopiert',
  'remoteAudio.code.label': 'Code dieses Computers',
  'remoteAudio.status.preparing': 'Wird vorbereitet…',
  'remoteAudio.status.noNetwork':
    'Verbinden Sie diesen Computer mit einem Netzwerk, um seinen Code zu erhalten.',
  'remoteAudio.status.playbackBlocked': 'Zum Hören Fortsetzen drücken',
  'remoteAudio.resume': 'Audio fortsetzen',
  'remoteAudio.retry': 'Erneut versuchen',
  'remoteAudio.monitor.networkHealthy': 'Netzwerk stabil',
  'remoteAudio.monitor.networkQueued': '{milliseconds} ms in Warteschlange',
  'remoteAudio.note.title': 'Leise anfangen.',
  'remoteAudio.note.body':
    'Zwei gleichzeitig spielende Computer addieren sich. Drehen Sie die Lautstärke vor der ersten Verbindung herunter.',
  'remoteAudio.error.lan':
    'FluidEQ konnte die lokale Verbindung nicht öffnen. Prüfen Sie, ob beide Computer im selben privaten Netzwerk sind und die Firewall FluidEQ zulässt.',
  'remoteAudio.error.code':
    'Das ist kein FluidEQ-Code, oder es ist der Code dieses Computers. Kopieren Sie den Code von der Audio-teilen-Seite des anderen Computers.',
  'remoteAudio.error.capture':
    'FluidEQ konnte den Systemton dieses Computers nicht aufnehmen. Prüfen Sie das aktuelle Ausgabegerät und versuchen Sie es erneut.',
  'remoteAudio.error.playback':
    'FluidEQ konnte die verlustfreie Audio-Engine nicht starten. Starten Sie FluidEQ neu und versuchen Sie es erneut.',
  'remoteAudio.error.connection':
    'Die verschlüsselte Audioverbindung wurde unterbrochen. FluidEQ sucht weiter nach dem anderen Computer und verbindet sich von selbst, sobald er wieder da ist.',
  'remoteAudio.sound.inSong': 'Mit seinem Song-Klang',
  'remoteAudio.sound.inAlbum': 'Mit seinem Album-Klang',
  'remoteAudio.sound.outSong': 'Mit Song-Klang gesendet',
  'remoteAudio.sound.outAlbum': 'Mit Album-Klang gesendet',
  'remoteAudio.sound.playsHere': 'Spielt hier',
  'remoteAudio.sound.ownPlays': 'Ihrer spielt',
  'remoteAudio.sound.eqOnly': 'Nur EQ',
  'remoteAudio.sound.inHint':
    'Der Klang, den sein Auto-EQ für diesen Song nutzt. Er spielt hier nur, wenn Sie keinen eigenen Klang für den Song oder sein Album gespeichert haben.',
  'remoteAudio.sound.outHint':
    'Der Klang, den Ihr Auto-EQ für diesen Song nutzt, geht mit, damit ein Computer ohne ihn ihn ebenfalls nutzen kann.',
};

export default remoteAudio;
