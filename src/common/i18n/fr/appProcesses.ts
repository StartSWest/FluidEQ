/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import type en from '../en/appProcesses';

const appProcesses: Record<keyof typeof en, string> = {
  'app.processes.menu': 'Processus…',
  'app.processes.eyebrow': 'Processus',
  'app.processes.hint':
    "Windows nomme chacun d'eux comme l'application, car c'est le même programme. Voici ce que chacun fait réellement pour FluidEQ.",
  'app.processes.hintSplit':
    "La séparation est voulue : l'interface, l'affichage et le son tournent chacun de leur côté, pour qu'une fenêtre occupée ne freine pas la musique et qu'une panne dans l'un n'emporte pas les autres.",
  'app.processes.process': 'Processus',
  'app.processes.pid': 'PID',
  'app.processes.memory': 'Mémoire',
  'app.processes.cpu': 'Processeur',
  'app.processes.thisWindow': 'cette fenêtre',
  'app.processes.unmeasured':
    "Un tiret signale une valeur que rien n'a encore mesurée.",
  'app.processes.scene':
    '{place} : {name}, {ms} ms par image à {fps} fps, dessiné en {drawn} pour {shown}',
  'app.processes.sceneRate':
    '{place} : {name} à {fps} fps, dessiné en {drawn} pour {shown}',
  'app.processes.place.graph': 'Scène du graphique',
  'app.processes.place.studio': 'Aperçu du Studio',
  'app.processes.name.window': 'Interface',
  'app.processes.what.window':
    "La fenêtre que vous regardez : la courbe, la bibliothèque, le lecteur, toutes les commandes. Un processus par fenêtre, pour qu'un redessin lourd ne freine pas le son. Les scènes y tournent dans un fil d'exécution à part, pour qu'une scène lourde ne bloque pas les commandes.",
  'app.processes.name.core': "Cœur de l'application",
  'app.processes.what.core':
    "La partie sans fenêtre. Conserve vos réglages, dialogue avec les périphériques audio et l'égaliseur du système, cherche les mises à jour et démarre tout le reste de cette liste.",
  'app.processes.name.engine': 'Moteur audio (C++)',
  'app.processes.what.engine':
    "Le moteur propre à FluidEQ. Décode ce que vous écoutez et applique l'égaliseur au passage. C'est un programme distinct, d'où son classement à part par Windows.",
  'app.processes.name.graphics': 'Graphismes',
  'app.processes.what.graphics':
    "Dessine tout ce qui est à l'écran sur la carte graphique : le spectre, la courbe, chaque animation et les scènes. Occupé dès que quelque chose bouge ; aucun modèle ne tourne ici.",
  'app.processes.name.shareCapture': 'Capture audio',
  'app.processes.what.shareCapture':
    "Capture ce que joue ce PC, avant l'égaliseur, pour l'onglet Partager l’audio, une deuxième sortie et la Correction intelligente. Ne tourne que pendant que l'un d'eux est utilisé.",
  'app.processes.name.sharePlayback': 'Lecture de l’audio partagé',
  'app.processes.what.sharePlayback':
    'Joue le son qu’un autre FluidEQ partage avec ce PC, et lance les captures audio, pour que ce qu’envoie ce PC ne renvoie jamais ce son. Ne tourne que pendant que l’un d’eux est utilisé.',
  'app.processes.name.volume': 'Volume du système',
  'app.processes.what.volume':
    'Suit le volume et la sourdine de Windows pour les curseurs de volume de FluidEQ, et le règle quand vous en déplacez un. Ne tourne que lorsqu’un curseur est à l’écran.',
  'app.processes.name.games': 'Détection des jeux',
  'app.processes.what.games':
    'Indique à FluidEQ quel programme est au premier plan, pour qu’un jeu ait son propre son dès que vous y passez. Ne tourne que lorsqu’un jeu a un son à lui ou que la page Préréglages de jeu est ouverte.',
  'app.processes.name.gameCard': 'Notification de jeu',
  'app.processes.what.gameCard':
    'La notification sur le bureau qui indique que le son d’un jeu est actif à son lancement, et que votre son de musique est revenu quand vous le fermez. Elle s’affiche quelques secondes et se ferme d’elle-même.',
  'app.processes.name.awayCard': 'Question « Hors de vue »',
  'app.processes.what.awayCard':
    'La notification sur le bureau qui demande, quand une vidéo ou un morceau de karaoké joue et que FluidEQ est hors de vue, s’il continue ou s’arrête pour libérer sa mémoire. Elle reste jusqu’à votre réponse ou jusqu’au retour de la fenêtre.',
  'app.processes.name.ornaments': 'Décorations de la fenêtre',
  'app.processes.what.ornaments':
    'Les lumières et les images que votre thème accroche à l’extérieur de la fenêtre.',
  'app.processes.name.trayMenu': 'Menu de la zone de notification',
  'app.processes.what.trayMenu':
    'Le menu de l’icône FluidEQ dans la zone de notification de la barre des tâches. Il est là tant que le pointeur est sur l’icône ou que le menu est ouvert, puis il disparaît.',
  'app.processes.name.outputs': 'Veille des sorties',
  'app.processes.what.outputs':
    'Entend Windows signaler qu’une sortie a été branchée, débranchée ou modifiée, pour que FluidEQ passe au profil de cette sortie même quand sa fenêtre est masquée. Tourne tant que FluidEQ tourne.',
  'app.processes.name.soundCore': 'Cœur du son',
  'app.processes.what.soundCore':
    'Fait en sorte que le moteur audio applique votre son tant que FluidEQ tourne, quoi que fasse sa fenêtre, et retire le son de chaque sortie si FluidEQ se termine sans le faire lui-même. Tourne tant que FluidEQ tourne.',
  'app.processes.name.mediaWatch': 'Médias des autres apps',
  'app.processes.what.mediaWatch':
    "Lit ce que joue Spotify, un navigateur ou un autre lecteur, pour que la barre du lecteur puisse l'afficher et le piloter. S'arrête quand FluidEQ n'en a plus besoin.",
  'app.processes.name.models': 'Modèles karaoké',
  'app.processes.what.models':
    "Sépare la voix de la musique et suit la justesse du chanteur quand un morceau est préparé pour le karaoké. Démarre la première fois qu'il sert et tourne à part, pour qu'un modèle défaillant n'emporte pas l'application.",
  'app.processes.name.libraryScan': 'Analyse de la bibliothèque',
  'app.processes.what.libraryScan':
    'Lit vos dossiers de musique pendant que la bibliothèque les analyse : tags, durées et pochettes. Démarre pour une analyse et se ferme à la fin.',
  'app.processes.name.sound': 'Son du navigateur',
  'app.processes.what.sound':
    "L'audio propre à Chromium, pour l'onglet Médias en ligne et les sons joués par une page. Votre musique ne passe pas par là.",
  'app.processes.name.network': 'Réseau',
  'app.processes.what.network':
    "Recherche de mises à jour, pochettes et tout ce que charge l'onglet Médias en ligne. Rien d'autre ici ne touche au réseau.",
  'app.processes.name.devices': 'Liste des périphériques',
  'app.processes.what.devices':
    "Démarré par Chromium quand l'application demande à Windows quels périphériques audio sont présents ; la même requête énumère aussi les périphériques vidéo. Il n'ouvre aucune caméra et n'enregistre rien.",
  'app.processes.name.page': 'Page web',
  'app.processes.what.page':
    "Une page ouverte dans l'onglet Médias en ligne. Elle tourne dans son propre processus, à l'écart de l'interface.",
  'app.processes.name.systemEngine': 'Moteur FluidEQ (audio Windows)',
  'app.processes.what.systemEngine':
    "L'égaliseur qui tourne dans le service audio de Windows, lequel l'applique à tout ce que vous entendez. Windows partage ce service avec les effets de votre carte son : sa mémoire et son processeur sont affichés mais pas ajoutés au total.",
  'app.processes.name.meter': 'Mesure des processus',
  'app.processes.what.meter':
    'Mesure les chiffres de cette liste comme le Gestionnaire des tâches, pour que leur somme soit juste. Ne tourne que tant que cette liste est ouverte.',
  'app.processes.name.lighting': 'Éclairage dynamique',
  'app.processes.what.lighting':
    'Transmet les couleurs de la scène aux appareils compatibles avec Windows Dynamic Lighting. Ne tourne que lorsque l’éclairage est activé ou que sa page est ouverte.',
  'app.processes.name.helper': 'Service auxiliaire',
  'app.processes.what.helper':
    'Un service Chromium démarré à la demande. FluidEQ ne le réclame jamais par son nom.',
  'app.processes.gpu': 'GPU',
  'app.processes.gpuMemory': 'Mémoire GPU',
  'app.processes.io': 'E/S',
  'app.processes.memoryHelp':
    'Ce que chaque processus occupe seul en RAM, comme dans la colonne Mémoire du Gestionnaire des tâches. La mémoire que plusieurs processus partagent n’est dans aucun des chiffres, ni là-bas ni ici.',
  'app.processes.cpuHelp':
    'Part de tous les processeurs du PC sur les deux dernières secondes, comptée comme dans l’onglet Détails du Gestionnaire des tâches.',
  'app.processes.gpuHelp':
    'Part du moteur graphique le plus occupé sur les deux dernières secondes, comme la colonne GPU du Gestionnaire des tâches. En dessous, lequel. FluidEQ ne dessine rien tant qu’il est recouvert ou réduit : avec le Gestionnaire des tâches par-dessus, cette colonne tombe à 0 %.',
  'app.processes.gpuMemoryHelp':
    'La mémoire de la carte graphique elle-même. En dessous, ce que la carte emprunte à la RAM du PC.',
  'app.processes.ioHelp':
    'Tout ce qui est lu et écrit chaque seconde : des fichiers, mais aussi les processus de FluidEQ qui se passent du travail, comme l’interface qui confie son dessin aux Graphismes, compté une fois chez chacun. Le chiffre du seul disque, celui de la colonne Disque du Gestionnaire des tâches, Windows ne le donne qu’aux programmes lancés en administrateur.',
  'app.processes.megabytes': '{value} Mo',
  'app.processes.megabytesPerSecond': '{value} Mo/s',
  'app.processes.gpuShared': '+{value} Mo partagés',
  'app.processes.started': 'Compté ici aussi, lancé par ce processus : {names}',
  'app.processes.totalLabel': 'FluidEQ au total',
  'app.processes.totalWhat':
    "Toutes les lignes ci-dessus sauf le service audio de Windows, que d'autres programmes partagent. Un programme que FluidEQ ouvre seulement pour vous, comme votre navigateur, n'est pas FluidEQ et n'apparaît pas.",
  'app.processes.resize':
    'Faites glisser pour redimensionner {column}. Double-cliquez pour rétablir sa largeur.',
  'app.processes.counted': 'Ce que compte chaque chiffre',
  'app.processes.ended': 'terminé',
  'app.processes.noScene': 'Aucune scène en cours.',
  'app.processes.sharedTag': 'hors total',
  'app.processes.name.crashReporter': 'Rapports de plantage',
  'app.processes.what.crashReporter':
    "Le rapporteur de plantages de Chromium. Il attend sans presque rien consommer et n'écrit un rapport que si l'un de ces processus plante.",
  'app.processes.name.chatRelay': 'Relais du chat du Studio (développement)',
  'app.processes.what.chatRelay':
    "Garde les chats du Studio en marche pendant qu'une version de développement redémarre. Les copies installées de FluidEQ ne l'ont pas.",
  'app.processes.name.studioChat': 'Chat du Studio',
  'app.processes.what.studioChat':
    "Votre propre Claude Code au travail pour un chat du Studio, avec chaque programme qu'il lance pour ce chat compté dans cette ligne.",
};

export default appProcesses;
