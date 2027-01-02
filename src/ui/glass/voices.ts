import { healthyCount, MODULES_TO_WIN } from '../../engine/rules.ts';
import type { Player } from '../../engine/types.ts';
import { hits, type PlayRecord } from '../../game/record.ts';
import { HUMAN } from '../../game/turn.ts';

/** What a rival has just done, or what was just done to it. */
export type Mood = 'hit' | 'hurt' | 'grow' | 'near' | 'trick' | 'won';

// In the order of the rivals. They never change how they play. All of it written for this game.
const LINES: readonly Record<Mood, readonly string[]>[] = [
  // Laja: flat, and vain
  {
    hit: ['Se me fue solita.', 'Plana, pero certera.', 'Qué puntería la mía.', 'Ni te despeiné.'],
    hurt: ['Oye, eso raya.', 'Qué falta de estilo.', 'Era importado.', 'Cuidado con el perfil.'],
    grow: ['Miren qué porte.', 'Combina conmigo.', 'Un detalle fino.', 'Esto sí es jardín.'],
    near: ['Una más y me luzco.'],
    trick: ['Con elegancia.', 'Mucho mejor así.', 'A mí me queda más.', 'Qué amable.'],
    won: ['Me veo bien ganando.'],
  },
  // Risco: heavy, and short of words
  {
    hit: ['Cuidado abajo.', 'Me resbalé. A propósito.', 'Ups. Pesaba.', 'Así caigo yo.'],
    hurt: ['Mm.', 'Ni la sentí.', 'Sigo aquí.', 'Anotado.'],
    grow: ['De aquí no me mueven.', 'Firme.', 'Echo raíz.', 'Con calma.'],
    near: ['Falta poco.'],
    trick: ['Permiso.', 'Esto pesa menos.', 'Me lo llevo.', 'Hágase a un lado.'],
    won: ['Ya.'],
  },
  // Grava: several, all at once
  {
    hit: ['¡Fuimos todas!', '¡Ella empezó!', '¡Otra, otra!', '¿Quién aventó eso?'],
    hurt: ['¡Nos regaron!', '¡Júntense!', '¡Falta una!', '¡Dolió repartido!'],
    grow: ['¡Nos toca regar!', '¡Yo la cuido! ¡No, yo!', '¡Cabemos todas!', '¡Bonita, bonita!'],
    near: ['¡Ya casi, ya casi!'],
    trick: ['¡Corran!', '¡Agarren todo!', '¡Rápido, rápido!', '¡No fuimos!'],
    won: ['¡Ganamos! ¿Quién ganó?'],
  },
  // Cascajo: a grumpy veteran
  {
    hit: ['Así se hacía antes.', 'Uy, qué frágil.', 'Todavía tengo brazo.', 'Ya no hacen vidrio como antes.'],
    hurt: ['Eso no era vidrio bueno.', 'Me van a oír.', 'Más respeto.', 'Yo ya venía roto.'],
    grow: ['Crecían solas en mis tiempos.', 'Paciencia y sol.', 'Esta la planté yo.', 'Agua y ya.'],
    near: ['Todavía puedo.'],
    trick: ['Más sabe la piedra por vieja.', 'Truco viejo.', 'Eso ya lo había visto.', 'Aprendan.'],
    won: ['En mis tiempos tardaba menos.'],
  },
  // Guija: small, and dangerous
  {
    hit: ['Perdón, se me resbaló.', '¿Eso era tuyo?', '¡Le di! Digo, perdón.', '¡Ay, qué pena!'],
    hurt: ['¡Pero si soy chiquita!', 'Lo voy a recordar.', 'Abusivos.', 'Así no se vale.'],
    grow: ['¡Mira, mira!', 'Es chiquita, como yo.', 'Va a crecer.', '¿Verdad que está linda?'],
    near: ['No me están viendo, ¿verdad?'],
    trick: ['Ups.', 'Nadie vio nada.', 'Era broma. No.', 'Con permisito.'],
    won: ['Perdón. ¿Gané?'],
  },
];

/** What has been said so far. `quiet` counts the plays since the last line. */
export type Said = { readonly quiet: number; readonly near: readonly number[]; readonly times: Readonly<Record<string, number>> };
export const NOTHING_SAID: Said = { quiet: 3, near: [], times: {} };

/** Between two lines, unless there is a reason to speak. */
const QUIET = 3;

export type Voice = { readonly seat: number; readonly text: string };

/** Who says something about a play, if anybody, and what is remembered of it. `botAt` says which rival sits there: 0 is a person. */
export function voiceOf(record: PlayRecord, players: readonly Player[], said: Said, botAt: (seat: number) => number = (seat) => seat): { voice: Voice | null; said: Said } {
  const actor = record.players[0]!;
  const quiet = said.quiet + 1;
  const pick = (): { seat: number; mood: Mood; must: boolean } | null => {
    // The end has its own line.
    if (players.some((player) => healthyCount(player.system) >= MODULES_TO_WIN)) return null;
    if (actor !== HUMAN && healthyCount(players[actor]!.system) === MODULES_TO_WIN - 1 && !said.near.includes(actor) && record.effects.some((e) => e.to === actor)) {
      return { seat: actor, mood: 'near', must: true };
    }
    const must = actor !== HUMAN && hits(record, HUMAN);
    switch (record.action) {
      case 'install':
      case 'defend':
        return { seat: actor, mood: 'grow', must };
      case 'attack': {
        const victim = record.effects[0]?.from ?? HUMAN;
        // Between rivals, sometimes one of them speaks and sometimes the other.
        const answers = victim !== HUMAN && (actor === HUMAN || (said.times.attacks ?? 0) % 2 === 1);
        return answers ? { seat: victim, mood: 'hurt', must } : { seat: actor, mood: 'hit', must };
      }
      case 'steal':
      case 'transplant':
      case 'contagion':
        return { seat: actor, mood: 'trick', must };
      case 'swapSystems':
      case 'forceDiscard':
        return { seat: actor, mood: 'trick', must: true };
      default:
        return null;
    }
  };
  const attacks = (said.times.attacks ?? 0) + (record.action === 'attack' ? 1 : 0);
  const silent = { voice: null, said: { ...said, quiet, times: { ...said.times, attacks } } };
  const next = pick();
  if (!next || next.seat === HUMAN || botAt(next.seat) === 0 || (!next.must && quiet <= QUIET)) return silent;
  const { seat, mood } = next;
  const key = `${seat} ${mood}`;
  const time = said.times[key] ?? 0;
  return {
    voice: { seat, text: lineOf(botAt(seat), mood, time) },
    said: { quiet: 0, near: mood === 'near' ? [...said.near, seat] : said.near, times: { ...said.times, attacks, [key]: time + 1 } },
  };
}

/** Each one in turn, so that none is heard twice in a row. Each rival starts at a different one. */
export function lineOf(bot: number, mood: Mood, time = 0): string {
  const lines = LINES[(bot - 1) % LINES.length]![mood];
  return lines[(time + bot) % lines.length]!;
}

export const EVERY_LINE = LINES.flatMap((moods) => Object.values(moods).flat());
