import type { Action, Transfer } from '../engine/types.ts';
import { LIMITS, type Command, type Limit } from './room.ts';

// What arrives from outside can be anything. Only what is understood whole goes on.

/** Goes up when an old app can no longer understand the server, or the other way around. */
export const PROTOCOL = 1;

/** Letters and digits that are not taken for others when read aloud or copied by hand. */
export const ALPHABET = 'ABCDEFGHJKMNPQRTUVWXYZ2346789';
export const CODE_LENGTH = 6;

export type Request = {
  /** The last play they saw. */
  readonly from: number | null;
} & (
  | { readonly command: { readonly type: 'create'; readonly name: string } }
  | { readonly command: Command; readonly code: string }
);

type Bag = Record<string, unknown>;
const isBag = (value: unknown): value is Bag => typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown, max: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;
/** More than any deck has. */
const isCard = (value: unknown): value is number => isCount(value, 999);
const isShort = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max;

/** As people write it: in small letters, with spaces or dashes. Null if it cannot be one. */
export function codeFrom(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  return code.length === CODE_LENGTH && [...code].every((letter) => ALPHABET.includes(letter)) ? code : null;
}

export function requestFrom(body: unknown): Request | 'outdated' | null {
  if (!isBag(body)) return null;
  if (body.protocol !== PROTOCOL) return 'outdated';
  const from = body.from ?? null;
  if (from !== null && !isCount(from, Number.MAX_SAFE_INTEGER)) return null;
  const { command } = body;
  if (!isBag(command)) return null;
  if (command.type === 'create') return isShort(command.name, 60) ? { from, command: { type: 'create', name: command.name } } : null;
  const code = isShort(body.code, 20) ? codeFrom(body.code) : null;
  const understood = commandFrom(command);
  return code && understood ? { from, code, command: understood } : null;
}

function commandFrom(bag: Bag): Command | null {
  switch (bag.type) {
    case 'join':
      return isShort(bag.name, 60) ? { type: 'join', name: bag.name } : null;
    case 'remove':
      return isShort(bag.seat, 60) ? { type: 'remove', seat: bag.seat } : null;
    case 'limit':
      return LIMITS.includes(bag.limit as Limit) ? { type: 'limit', limit: bag.limit as Limit } : null;
    case 'slow':
      return typeof bag.slow === 'boolean' ? { type: 'slow', slow: bag.slow } : null;
    case 'play': {
      const action = isBag(bag.action) ? actionOf(bag.action) : null;
      return action && isCount(bag.turn, Number.MAX_SAFE_INTEGER) ? { type: 'play', turn: bag.turn, action } : null;
    }
    case 'sync':
    case 'addBot':
    case 'start':
    case 'back':
    case 'again':
    case 'leave':
      return { type: bag.type };
    default:
      return null;
  }
}

function actionOf({ type, card, module, first, second, player, cards, transfers }: Bag): Action | null {
  switch (type) {
    case 'install':
    case 'forceDiscard':
      return isCard(card) ? { type, card } : null;
    case 'attack':
    case 'defend':
    case 'steal':
      return isCard(card) && isCard(module) ? { type, card, module } : null;
    case 'transplant':
      return isCard(card) && isCard(first) && isCard(second) ? { type, card, first, second } : null;
    case 'swapSystems':
      return isCard(card) && isCount(player, 5) ? { type, card, player } : null;
    case 'contagion': {
      if (!isCard(card) || !Array.isArray(transfers) || transfers.length > 5) return null;
      const pairs = transfers.map((pair: unknown): Transfer | null =>
        isBag(pair) && isCard(pair.from) && isCard(pair.to) ? { from: pair.from, to: pair.to } : null,
      );
      return pairs.every((pair) => pair !== null) ? { type, card, transfers: pairs } : null;
    }
    case 'discard':
      return Array.isArray(cards) && cards.length <= 3 && cards.every(isCard) ? { type, cards } : null;
    // Nobody passes on their own: whoever has no cards loses the turn, and the server does it.
    default:
      return null;
  }
}
