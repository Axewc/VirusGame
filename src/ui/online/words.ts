import type { Trouble } from '../../online/link.ts';

/** What to say when something cannot be done. */
export const WHY: Record<Trouble, string> = {
  noRoom: 'No hay ninguna sala con ese código.',
  started: 'Esta partida ya empezó.',
  full: 'La sala ya está llena.',
  badName: 'El apodo lleva de 2 a 12 letras o números, y no puede ser «tú» ni «bot».',
  nameTaken: 'Alguien en la sala ya usa ese apodo.',
  removed: 'Ya no puedes entrar a esta sala.',
  notHost: 'Solo puede hacerlo quien lleva la sala.',
  needPeople: 'Hacen falta al menos dos personas.',
  notNow: 'Ahora no se puede.',
  stale: 'Ese turno ya pasó.',
  illegal: 'Esa jugada no se puede.',
  badRequest: 'No se pudo. Inténtalo otra vez.',
  outdated: 'Hay una versión nueva del juego. Recarga la página.',
  tooMany: 'Demasiados intentos desde este dispositivo o esta red. Espera unos minutos.',
  busy: 'El servicio está ocupado. Inténtalo otra vez.',
  signIn: 'Ya no reconocemos este dispositivo. Entra otra vez.',
  offline: 'No hay conexión con el servicio. Mientras, puedes jugar contra la máquina.',
};

/** The same, for somebody who was already inside. */
export const INSIDE: Partial<Record<Trouble, string>> = {
  noRoom: 'Ya no estás en esa sala: te sacaron, empezó sin ti o se borró.',
  offline: 'No se hizo. Inténtalo otra vez.',
  busy: 'No se hizo. Inténtalo otra vez.',
};

/** As many letters as they are, and without the ones that are easy to take for others. */
export const BAD_CODE = 'Revisa el código: son 6, y no lleva O, 0, I, 1, L, S ni 5.';

export const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
