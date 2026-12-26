const engineUpdate = {
  'engineUpdate.title': 'Aktualisieren Sie die Audio-Engine von FluidEQ',
  'engineUpdate.body':
    'Die Audio-Engine ist der Teil von FluidEQ, der Ihren Klang verändert, und die auf diesem PC gehört nicht zu dieser Version. Bis Sie sie aktualisieren, funktionieren manche Klangfunktionen möglicherweise nicht. Windows fragt um Erlaubnis, und der Ton setzt ein paar Sekunden aus.',
  'engineUpdate.action': 'Audio-Engine aktualisieren',
  'engineUpdate.running': 'Die Audio-Engine wird aktualisiert…',
  'engineUpdate.doneTitle': 'Die Audio-Engine von FluidEQ ist aktuell',
  'engineUpdate.doneBody':
    'Windows-Audio wurde mit der neuen Engine neu gestartet; Ihre Ausgänge und Ihr EQ sind unverändert. Öffnen Sie Programme, die noch stumm sind, erneut.',
  'engineUpdate.declined':
    'Die Windows-Berechtigung wurde verweigert, daher wurde die Audio-Engine nicht aktualisiert. Bis dahin funktionieren manche Klangfunktionen möglicherweise nicht.',
  'engineUpdate.failed':
    'Die Audio-Engine konnte nicht aktualisiert werden. Bis dahin funktionieren manche Klangfunktionen möglicherweise nicht.',
} as const;

export default engineUpdate;
