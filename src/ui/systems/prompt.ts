import type { Skin } from '../../game/skins.ts';
import { promptWith, type SignWords, type Situation } from '../prompt.ts';

const WORDS: SignWords = {
  effects: {
    module: 'Instálalo en tu sistema',
    malware: 'Infecta, desprotege o destruye',
    defense: 'Cura, protege o inmuniza',
    transplant: 'Cambia dos módulos de dueño',
    steal: 'Quédate con un módulo rival',
    contagion: 'Pasa tu malware a módulos sanos',
    forceDiscard: 'Los rivales pierden mano y turno',
    swapSystems: 'Cambian sus sistemas completos',
  },
  choose: {
    theirs: 'Elige un módulo rival',
    mine: 'Elige un módulo tuyo',
    any: 'Elige un módulo',
    infected: 'Elige un módulo infectado',
    rival: 'Elige un rival',
    other: 'Elige el otro módulo',
    receiver: 'Elige a quién pasarlo',
    nextInfected: 'Elige otro infectado',
  },
  over: 'Línea completa',
};

/** What the train says. */
export const promptOf = (situation: Situation, skin: Skin) => promptWith(WORDS, situation, skin);
