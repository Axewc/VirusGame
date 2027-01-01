import type { Skin } from '../../game/skins.ts';
import { nameOf } from '../../game/text.ts';
import { HUMAN } from '../../game/turn.ts';
import { promptWith, type SignWords, type Situation } from '../prompt.ts';

const WORDS: SignWords = {
  effects: {
    module: 'Móntala en tu orden',
    malware: 'Infesta, rompe el sello o destruye',
    defense: 'Repara, sella o garantiza',
    transplant: 'Cambia dos piezas de dueño',
    steal: 'Quédate con una pieza rival',
    contagion: 'Muda tus plagas a piezas sanas',
    forceDiscard: 'Los rivales pierden mano y turno',
    swapSystems: 'Se cambia completa por la tuya',
  },
  choose: {
    theirs: 'Elige una pieza rival',
    mine: 'Elige una pieza tuya',
    any: 'Elige una pieza',
    infected: 'Elige una pieza infestada',
    rival: 'Elige la orden de un rival',
    other: 'Elige la otra pieza',
    receiver: 'Elige a dónde mudarla',
    nextInfected: 'Elige otra infestada',
  },
  over: 'Orden entregada',
};

/** What the sign on the counter says. Whose turn it is goes on its tag, so a play can take the first line. */
export function promptOf(situation: Situation, skin: Skin): { title: string; detail: string } {
  const prompt = promptWith(WORDS, situation, skin);
  const { step, record, told, players, current, selectedCard, picking } = situation;
  const first = picking.picked[0];
  if (step === 'second' && first?.startsWith('module:') && selectedCard?.kind === 'operation' && selectedCard.operation === 'transplant' && !situation.aside) {
    return { ...prompt, detail: `Se cambia por ${nameOf(Number(first.slice('module:'.length)), situation, HUMAN, skin)}` };
  }
  if (step !== 'waiting' || record?.action === 'pass') return prompt;
  if (told) return { title: told, detail: 'Toca para seguir' };
  return current === HUMAN ? prompt : { title: `Juega ${players[current]!.name}`, detail: prompt.detail };
}
