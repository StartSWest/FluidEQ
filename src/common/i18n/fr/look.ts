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
  'look.textureStyle': 'Texture',
  'look.texture.none': 'Uni',
  'look.texture.hatch': 'Hachures',
  'look.texture.crosshatch': 'Hachures croisées',
  'look.texture.rules': 'Lignes',
  'look.texture.pinstripe': 'Rayures fines',
  'look.texture.dots': 'Points',
  'look.texture.grid': 'Grille',
  'look.texture.weave': 'Tissage',
  'look.texture.scales': 'Écailles',
  'look.texture.chevron': 'Chevrons',
  'look.texture.static': 'Grain',
  'look.texture.bricks': 'Briques',
  'look.texture.honeycomb': 'Nid d’abeille',
  'look.texture.waves': 'Vagues',
  'look.texture.speakers': 'Haut-parleurs',
  'look.texture.image': 'Image',
  'look.texture.replace': 'Changer l’image',
  'look.texture.fit': 'Ajustement',
  'look.texture.fit.cover': 'Image entière',
  'look.texture.fit.tile': 'En mosaïque',
  'look.texture.tileSize': 'Taille des tuiles',
  'look.texture.motion': 'Bouge avec la musique',
  'look.texture.motionHint':
    'Dérive un peu, plus vite quand la musique monte et à chaque temps. Immobile tant que le mouvement est réduit.',
  'look.texture.tooBig':
    'Cette image est trop lourde pour être conservée. Essayez-en une plus petite.',
  'look.texture.unreadable': 'Ce fichier n’a pas pu être lu comme une image.',
  'look.channels': 'Canaux',
  'look.channels.joined': 'Joints',
  'look.channels.split': 'Gauche & droite',
  'look.fineDetail': 'Détail fin',
  'look.fineDetailHint':
    'Chaque note et chaque harmonique à part, les plus fortes avec leur fréquence.',
  'look.edit': 'Modifier le style',
  'look.close': 'Fermer l’éditeur de style',
  'look.closeHint': 'Fermer sans enregistrer (Échap)',
  'look.pickForm':
    'Choisissez la forme avec le sélecteur ci-dessus ou appuyez sur Espace.',
  'look.colourBy': 'Colorer par',
  'look.palette.cycle': 'Coloration',
  'look.palette.needsSecond':
    'Choisissez une deuxième couleur sous Teinte dans le menu pour colorer le look par fréquence, niveau ou chaleur',
  'look.palette.flat': 'Uniforme',
  'look.palette.flatHint': 'Une couleur pour toute la forme',
  'look.palette.frequency': 'Fréquence',
  'look.palette.frequencyHint':
    'La couleur parcourt l’axe et indique la position de chaque barre.',
  'look.palette.level': 'Niveau',
  'look.palette.levelHint':
    'La couleur monte sur l’axe et indique l’intensité de chaque barre.',
  'look.palette.heat': 'Chaleur',
  'look.palette.heatHint':
    'La couleur suit le volume, de la première couleur à la dernière.',
  'look.palette.auto': 'Auto',
  'look.palette.autoHint':
    'Chaque forme dans sa propre couleur : une route éclairée par le volume, des barres par leur position.',
  'look.colours': 'Couleurs',
  'look.coloursFollowWindow':
    "Suit les couleurs de la fenêtre. Changez-en une pour qu'elles appartiennent à ce style.",
  'look.colourValue': 'Couleur {number} : {colour}',
  'look.removeColour': 'Supprimer la couleur {number}',
  'look.custom': 'Personnalisée',
  'look.customColour': 'Toute autre couleur',
  'look.gradients': 'Dégradés',
  'look.windowColours': 'Couleurs de la fenêtre',
  'look.gradientHint':
    'Cliquez sur la barre pour ajouter une couleur. Faites-en glisser une pour la déplacer.',
  'look.gradientFull': "Un dégradé contient jusqu'à {count} couleurs.",
  'look.axis.bass': 'Graves',
  'look.axis.treble': 'Aigus',
  'look.axis.quiet': 'Doux',
  'look.axis.loud': 'Fort',
  'look.pieces': 'Éléments',
  'look.gap': 'Écart',
  'look.attack': 'Attaque',
  'look.release': 'Relâchement',
  'look.releaseHint': 'Durée pendant laquelle un pic reste avant de retomber',
  'look.drawnAs': 'Dessin',
  'look.filled': 'Rempli',
  'look.stroked': 'Contour',
  'look.fill': 'Remplissage',
  'look.weight': 'Épaisseur',
  'look.glow': 'Lueur',
  'look.off': 'Désactivée',
  'look.glowHint': 'Intensité du gonflement et de la lueur sur le rythme.',
  'look.rainbowBorder': 'Bordure colorée',
  'look.rainbowBorderHint':
    'Entoure le graphique d’une couleur qui parcourt les couleurs de la fenêtre.',
  'look.borderWeight': 'Épaisseur de bordure',
  'look.litPeaks': 'Pics lumineux',
  'look.cut': 'Corps',
  'look.cut.none': 'Entier',
  'look.cut.segments': 'Segments',
  'look.cut.pixels': 'Pixels',
  'look.cut.lamps': 'Lampes',
  'look.cut.strata': 'Strates',
  'look.cutSize': 'Taille des cellules',
  'look.finish': 'Lumière',
  'look.finish.flat': 'Plate',
  'look.finish.glass': 'Verre',
  'look.finish.satin': 'Satin',
  'look.finish.sheen': 'Reflet',
  'look.pulse': 'Pulsation',
  'look.pulseHint':
    'À quel point la figure s’embrase dans ses propres couleurs à chaque temps.',
  'look.particles': 'Particules',
  'look.particles.none': 'Aucune',
  'look.particles.sparks': 'Étincelles',
  'look.particles.motes': 'Poussières',
  'look.particles.flakes': 'Flocons',
  'look.particleAmount': 'Quantité',
  'look.name': 'Nom',
  'look.resetAll': 'Réinitialiser tous les réglages',
  'look.resetAllHint': 'Rétablir les réglages d’origine de cette forme',
  'look.export': 'Exporter ce style dans un fichier',
  'look.exportHint': 'Enregistrer ce style dans un fichier à partager',
  'look.import': 'Importer un style depuis un fichier',
  'look.delete': 'Supprimer ce style',
  'look.save': 'Enregistrer',
  'look.saveHint': 'Garder ces changements sur ce style',
  'look.saveCopy': 'Enregistrer une copie',
  'look.saveCopyHint': 'Garder ces changements comme un style à vous',
  'look.copyName': 'Nom de la copie',
  'look.restore': 'Rétablir l’original',
  'look.restoreHint': 'Remettre ce style exactement comme FluidEQ le propose',
  'look.full':
    'La liste est pleine — supprimez un style pour libérer une place',
  'look.error.emptyFile': 'Aucun style n’a été trouvé dans ce fichier.',
  'look.error.readFile': 'FluidEQ n’a pas pu lire ce fichier de style.',
  'look.meter.bar': 'Barre',
  'look.meter.segments': 'Segments',
  'look.meter.leds': 'LED',
  'look.meter.fluid': 'Fluide',
  'look.meter.mercury': 'Mercure',
  'look.meter.needle': 'Aiguille',
  'look.meter.pulse': 'Pulsation',
  'look.meter.stack': 'Pile',
  'look.meter.flow': 'Flux',
  'look.meter.center': 'Centre',
  'look.meter.off': 'Désactivé',
  'share.save': 'Enregistrer la carte',
  'share.copyCard': 'Copier la carte',
  'share.post.x':
    '{name} est un égaliseur pour tout le système, gratuit et open source, pour Windows, macOS et Linux. Réglez une sortie une fois et toutes ses applis suivent.',
  'share.post.linkedin':
    '{name} est un égaliseur pour tout le système, gratuit et open source, pour Windows, macOS et Linux. Chaque réglage appartient à la sortie où il a été fait, donc le bon réglage suit le bon appareil sans rien changer à la main : une mesure publiée de votre casque exact, des courbes de son choisies et un Auto EQ qui retient le son que vous avez donné à chaque morceau, le tout dessiné sur la réponse en direct.',
  'share.post.facebook':
    'Si votre casque sonne mal dans la moitié de vos applis, ceci règle le problème une fois pour toutes. {name} est un égaliseur pour tout le système, gratuit et open source, pour Windows, macOS et Linux. Réglez chaque sortie une fois, avec une correction pour votre modèle exact de casque, des courbes de son et un Auto EQ qui retient le son de chaque morceau, et il suit cet appareil tout seul.',
  'share.post.copy':
    '{name} est un égaliseur pour tout le système, gratuit et open source, pour Windows, macOS et Linux. Réglez chaque sortie une fois, avec la correction du casque, des courbes de son et un Auto EQ qui retient le son de chaque morceau, et le bon réglage suit le bon appareil tout seul.',
  'share.cardCopied': 'Copiée — collez-la',
  'share.copyText': 'Copier le texte',
  'share.copied': 'Copié',
  'share.linkOnly': 'Partage seulement le lien : collez le texte vous-même',
  'support.close': 'Fermer',
  'support.coffee': 'Offrez-moi un café',
  'support.github': 'Sponsoriser sur GitHub',
  'support.coffee.hint':
    'Un pourboire ponctuel, sans compte. Cliquez pour l’ouvrir dans le navigateur, ou scannez le code avec votre téléphone.',
  'support.pet.title': 'Soutenir le travail',
  'support.pet.thanks': 'Merci de soutenir FluidEQ',
  'support.qr.coffee': 'Code QR de la page Buy me a coffee',
};

export default look;
