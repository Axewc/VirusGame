import type { Skin } from '../../game/skins.ts';
import { nameOf } from '../../game/text.ts';
import { HUMAN } from '../../game/turn.ts';
import { promptWith, type SignWords, type Situation } from '../prompt.ts';

const WORDS: SignWords = {
  effects: {
    module: 'Plántala en tu lote',
    malware: 'Rompe su techo o aplasta la planta',
    defense: 'Repón el techo o refuérzalo',
    transplant: 'Cambia dos plantas de dueño',
    steal: 'Llévatela a tu lote',
    contagion: 'Tus piedras rebotan a techos sanos',
    forceDiscard: 'Los rivales pierden mano y turno',
    swapSystems: 'Se cambia completo por el tuyo',
  },
  choose: {
    theirs: 'Elige una planta rival',
    mine: 'Elige una planta tuya',
    any: 'Elige una planta',
    infected: 'Elige una planta apedreada',
    rival: 'Elige el lote de un rival',
    other: 'Elige la otra planta',
    receiver: 'Elige a dónde rebota',
    nextInfected: 'Elige otra apedreada',
  },
  over: 'Invernadero completo',
};

/** What the person has to know besides the last play. */
type Extra = {
  /** A rival is about to throw a stone at them. */
  readonly aimed?: boolean;
  /** Stones they got since they last played, and the roofs they have left. */
  readonly round?: { readonly stones: number; readonly roofs: number };
};

/** Several stones in a round are told together: the last one alone would hide the rest. */
function roundOf({ stones, roofs }: { stones: number; roofs: number }): string {
  const left = roofs === 0 ? 'No te queda ningún techo' : roofs === 1 ? 'Te queda 1 techo' : `Te quedan ${roofs} techos`;
  return `Van ${stones} contra ti. ${left}`;
}

/** How hard it was to win. Nothing is said of a game that was not counted from the start. */
export function closingOf(pelted: number | undefined): string {
  if (pelted === undefined) return '';
  if (pelted === 0) return 'Nadie te alcanzó con una piedra';
  return pelted === 1 ? 'Y eso que te dieron una pedrada' : `Y eso que te dieron ${pelted} pedradas`;
}

/** What the message on the soil says. */
export function promptOf(situation: Situation & Extra, skin: Skin): { title: string; detail: string } {
  const prompt = promptWith(WORDS, situation, skin);
  // The title already says whom it is for.
  if (situation.aimed) return { detail: prompt.detail.replace(/^¡Va contra ti! /, ''), title: `${situation.players[situation.current]!.name} te apunta…` };
  if (situation.step === 'idle' && situation.round && situation.round.stones > 1) return { ...prompt, detail: roundOf(situation.round) };
  const { step, selectedCard, picking, aside } = situation;
  if (step === 'target' && selectedCard?.kind === 'malware') return { ...prompt, title: '¿A quién le lanzas la piedra?' };
  const first = picking.picked[0];
  if (step === 'second' && first?.startsWith('module:') && selectedCard?.kind === 'operation' && selectedCard.operation === 'transplant' && !aside) {
    return { ...prompt, detail: `Se cambia por ${nameOf(Number(first.slice('module:'.length)), situation, HUMAN, skin)}` };
  }
  return prompt;
}
