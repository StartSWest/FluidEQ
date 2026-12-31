const engineUpdate = {
  'engineUpdate.title': 'Actualiza el motor de audio de FluidEQ',
  'engineUpdate.body':
    'El motor de audio es la parte de FluidEQ que cambia tu sonido, y el de este PC no es el de esta versión. Hasta que lo actualices, puede que algunas funciones de sonido no funcionen. Windows te pedirá permiso y el sonido se cortará unos segundos.',
  'engineUpdate.action': 'Actualizar motor de audio',
  'engineUpdate.running': 'Actualizando el motor de audio…',
  'engineUpdate.doneTitle': 'El motor de audio de FluidEQ está al día',
  'engineUpdate.doneBody':
    'El audio de Windows se reinició con el motor nuevo, y tus salidas y tu EQ siguen como estaban. Vuelve a abrir cualquier aplicación que siga sin sonido.',
  'engineUpdate.declined':
    'Se rechazó el permiso de Windows y el motor de audio no se actualizó. Hasta que lo actualices, puede que algunas funciones de sonido no funcionen.',
  'engineUpdate.failed':
    'No se pudo actualizar el motor de audio. Hasta que se actualice, puede que algunas funciones de sonido no funcionen.',
} as const;

export default engineUpdate;
