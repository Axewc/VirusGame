import type { Action, Card, Color, GameState, Module } from '../engine/types.ts';
import { healthyCount, locate, matches, MODULES_TO_WIN } from '../engine/rules.ts';
import { hits, type PlayRecord } from './record.ts';
import type { Skin, Verb } from './skins.ts';

export function cardTitle(card: Card, skin: Skin): { type: string; name: string } {
  const name = card.kind === 'operation' ? skin.operations[card.operation].name : skin.colors[card.color];
  return { type: skin.kinds[card.kind], name };
}

/** A card on its own: "Malware de Nube", "Nube", "Intercambio". */
export function cardName(card: Card, skin: Skin): string {
  const { type, name } = cardTitle(card, skin);
  return card.kind === 'malware' || card.kind === 'defense' ? `${type} de ${name}` : name;
}

export const cardHint = (card: Card, skin: Skin): string =>
  card.kind === 'operation' ? skin.operations[card.operation].hint : skin.hints[card.kind];

/** "la Nube", "los Pulmones". */
const the = (color: Color, skin: Skin) => `${skin.articles[color]} ${skin.colors[color]}`;

/** "tu Nube", "sus Pulmones". */
const owned = (whose: 'tu' | 'su', color: Color, skin: Skin) =>
  `${whose}${skin.articles[color] === 'los' ? 's' : ''} ${skin.colors[color]}`;

/** "sanos", "sanas", "con techo": how several modules that count are. */
export const healthyOnes = (skin: Skin) => {
  const word = skin.status.healthy;
  return agree(word.includes(' ') ? word : `${word}s`, skin);
};

/** A word about a module, or about several. */
export const agree = (word: string, skin: Skin) =>
  skin.feminine && !word.includes(' ') ? word.replace(/o(s?)$/, 'a$1') : word;

function statusOf(module: Module, skin: Skin): string {
  const word = skin.status[module.status];
  const article = skin.articles[module.color];
  if (word.includes(' ')) return word;
  if (article === 'los') return `${word}s`;
  return article === 'la' ? word.replace(/o$/, 'a') : word;
}

/** Names the malware too when it is not the module's own color: it decides where a contagion can go. */
export function moduleLabel(module: Module, skin: Skin): string {
  const label = `${skin.colors[module.color]}, ${statusOf(module, skin)}`;
  const malware = module.attached.find((card) => card.kind === 'malware');
  if (module.status !== 'infected' || malware?.kind !== 'malware' || malware.color === module.color) return label;
  return `${label} con ${skin.kinds.malware.toLowerCase()} de ${skin.colors[malware.color]}`;
}

function verbOf(action: Action, state: GameState, skin: Skin): Verb {
  const status = (id: number) => locate(state, id)?.module.status;
  switch (action.type) {
    case 'install':
      return skin.verbs.install;
    case 'attack':
      if (status(action.module) === 'infected') return skin.verbs.destroy;
      return status(action.module) === 'protected' ? skin.verbs.unprotect : skin.verbs.infect;
    case 'defend':
      if (status(action.module) === 'infected') return skin.verbs.cure;
      return status(action.module) === 'protected' ? skin.verbs.immunize : skin.verbs.protect;
    case 'transplant':
    case 'steal':
    case 'contagion':
    case 'swapSystems':
      return skin.verbs[action.type];
    case 'forceDiscard':
      return ['Dejaste a todos sin cartas', 'Dejó a todos sin cartas', 'Dejar a todos sin cartas'];
    case 'discard':
      return ['Descartaste', 'Descartó', 'Descartar'];
    case 'pass':
      return ['Perdiste el turno', 'Perdió el turno', 'Perder el turno'];
  }
}

/** The same for a button, which has to share a narrow row with another one. */
export function buttonOf(action: Action, state: GameState, skin: Skin): string {
  if (action.type === 'swapSystems') return 'Cambiar';
  return action.type === 'forceDiscard' ? 'Vaciar manos' : effectOf(action, state, skin);
}

/** What an action does, for a label: "Infectar", "Curar". */
export const effectOf = (action: Action, state: GameState, skin: Skin): string =>
  verbOf(action, state, skin)[2].replace(/ (de|a)$/, '');

/** Tells the person at `viewer` what `action`, about to be taken in `state`, does. Or would do, if still `proposed`. */
export function describe(action: Action, state: GameState, viewer: number, skin: Skin, proposed = false): string {
  const [you, they, todo] = verbOf(action, state, skin);
  const verb = proposed ? todo : state.current === viewer ? you : they;
  const names = objectOf(action, state, viewer, skin);
  // "a la Pantalla y al Ventilador": every name takes the word the verb ends in.
  const thing = list(verb.endsWith(' a') ? names.map((name, i) => (i === 0 ? name : `a ${name}`)) : names);
  return `${verb} ${thing}`.trim().replace(/ de el /g, ' del ').replace(/ a el /g, ' al ');
}

/** What a rival is about to do, before it is known how it ends. Never which cards they throw away. */
export function announce(record: PlayRecord, { players }: GameState, skin: Skin): string {
  const { name } = players[record.players[0]!]!;
  const [card] = record.cards;
  if (record.players[0] === 0 || record.action === 'pass' || !card) return '';
  if (record.action === 'discard') return `${name} descarta ${record.cards.length === 1 ? '1 carta' : `${record.cards.length} cartas`}`;
  return hits(record, 0) ? `¡Va contra ti! ${cardName(card, skin)}` : `${name} juega ${cardName(card, skin)}`;
}

/** A module and whose it is, from where `viewer` sits: "tu Nube", "la Nube de Kernel". */
export function nameOf(id: number, state: Pick<GameState, 'players' | 'current'>, viewer: number, skin: Skin): string {
  const found = locate(state, id);
  if (!found) return '';
  const { color } = found.module;
  if (found.player === viewer) return owned('tu', color, skin);
  if (found.player === state.current) return owned('su', color, skin);
  return `${the(color, skin)} de ${state.players[found.player]!.name}`;
}

/** What the action is about: one thing, or as many as a contagion reaches. */
function objectOf(action: Action, state: GameState, viewer: number, skin: Skin): string[] {
  if (action.type === 'contagion') return action.transfers.map((t) => nameOf(t.to, state, viewer, skin));
  return [singleOf(action, state, viewer, skin)];
}

function singleOf(action: Action, state: GameState, viewer: number, skin: Skin): string {
  const name = (id: number) => nameOf(id, state, viewer, skin);
  switch (action.type) {
    case 'install': {
      const card = state.players[state.current]!.hand.find((c) => c.id === action.card);
      return card?.kind === 'module' ? the(card.color, skin) : '';
    }
    case 'attack':
    case 'defend':
    case 'steal':
      return name(action.module);
    case 'transplant':
      return `${name(action.first)} por ${name(action.second)}`;
    case 'swapSystems':
      return action.player === viewer ? 'contigo' : `con ${state.players[action.player]!.name}`;
    case 'discard':
      return action.cards.length === 1 ? '1 carta' : `${action.cards.length} cartas`;
    default:
      return '';
  }
}

/** "a, b y c". */
export const list = (names: readonly string[]): string =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;

/** Why the person whose turn it is cannot play `card`, in one reason. Only for cards with no legal play. */
export function whyNot(card: Card, state: GameState, skin: Skin): string {
  const things = `${skin.kinds.module.toLowerCase()}s`;
  const mine = state.players[state.current]!.system;
  const theirs = state.players.filter((_, i) => i !== state.current).flatMap((p) => p.system);
  // A wild card matches everything, so it can only miss when there is nothing at all.
  const missing = (color: Color) => (color === 'wild' ? things : `${skin.colors[color]} ni ${skin.colors.wild}`);
  const none = `Ningún rival tiene ${things}`;

  if (card.kind === 'module') return `Ya tienes ${the(card.color, skin)}`;
  if (card.kind === 'malware') {
    if (!theirs.some((m) => matches(card.color, m.color))) return `Ningún rival tiene ${missing(card.color)}`;
    return theirs.every((m) => m.status === 'immunized') ? skin.reasons.allImmune : skin.reasons.attackImmune;
  }
  if (card.kind !== 'operation') {
    if (!mine.some((m) => matches(card.color, m.color))) return `No tienes ${missing(card.color)}`;
    return skin.reasons.defendImmune;
  }
  switch (card.operation) {
    case 'steal':
      if (theirs.length === 0) return none;
      return theirs.every((m) => m.status === 'immunized') ? skin.reasons.allImmune : skin.reasons.stealOwned;
    case 'contagion':
      return mine.some((m) => m.status === 'infected')
        ? skin.reasons.noReceiver
        : skin.reasons.nothingToPass;
    case 'transplant':
      return `No hay ${things} que se puedan cambiar`;
    default:
      return 'Ahora no tiene efecto';
  }
}

/** Why `card` cannot be played on that one module, for whoever has just touched it. Short: it has to fit in one line. */
export function whyNotHere(card: Card, id: number, state: GameState, skin: Skin): string {
  const found = locate(state, id);
  if (!found) return '';
  const { module, player } = found;
  const mine = player === state.current;
  const takes = card.kind === 'malware' || (card.kind === 'operation' && card.operation === 'steal');
  if (takes && mine) return 'Tiene que ser de un rival';
  if (card.kind === 'defense' && !mine) return `Tiene que ser ${agree('tuyo', skin)}`;
  if ((card.kind === 'malware' || card.kind === 'defense') && !matches(card.color, module.color)) {
    return `No combina con ${skin.colors[card.color]}`;
  }
  const status = statusOf(module, skin);
  if (module.status === 'immunized' && status.startsWith('con ')) return `Ya tiene ${status.slice('con '.length)}`;
  if (module.status === 'immunized') return `Ya ${skin.articles[module.color] === 'los' ? 'están' : 'está'} ${status}`;
  return 'Ahí no se puede';
}

/** What someone who lost was missing. */
export function shortfall(system: readonly Module[], skin: Skin): string {
  const thing = skin.kinds.module.toLowerCase();
  const one = `${skin.feminine ? 'una' : 'un'} ${thing}`;
  const cure = skin.verbs.cure[2].toLowerCase();
  const missing = MODULES_TO_WIN - healthyCount(system);
  const infected = system.filter((m) => m.status === 'infected');
  if (missing <= 0) return '';
  if (infected.length >= missing) {
    if (missing > 1) return `Te faltó ${cure} ${missing} ${thing}s`;
    return `Te faltó ${cure} ${infected.length === 1 ? owned('tu', infected[0]!.color, skin) : one}`;
  }
  if (missing === 1) return `Te faltó ${one}`;
  return `Te faltaron ${missing} ${thing}s${infected.length > 0 ? ` ${healthyOnes(skin)}` : ''}`;
}

export const capitalized = (text: string) => text[0]!.toUpperCase() + text.slice(1);
