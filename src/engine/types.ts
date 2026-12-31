/** `wild` matches every color. */
export type Color = 'blue' | 'red' | 'green' | 'yellow' | 'wild';

export type Operation = 'transplant' | 'steal' | 'contagion' | 'forceDiscard' | 'swapSystems';

/** `id` is unique within a game. */
export type Card =
  | { readonly id: number; readonly kind: 'module' | 'malware' | 'defense'; readonly color: Color }
  | { readonly id: number; readonly kind: 'operation'; readonly operation: Operation };

export type ModuleStatus = 'healthy' | 'infected' | 'protected' | 'immunized';

/** A module installed in a system. Its id is the id of its card. */
export type Module = {
  readonly id: number;
  readonly color: Color;
  readonly status: ModuleStatus;
  /** The malware or defenses that caused the status. */
  readonly attached: readonly Card[];
};

export type Player = {
  readonly name: string;
  readonly hand: readonly Card[];
  readonly system: readonly Module[];
};

/** Plain JSON, so it can be saved as is. */
export type GameState = {
  readonly players: readonly Player[];
  /** Cards are drawn from the end. */
  readonly deck: readonly Card[];
  readonly discardPile: readonly Card[];
  readonly current: number;
  readonly winner: number | null;
  /** State of the random generator: an unsigned 64-bit integer in decimal. */
  readonly random: string;
};

export type Transfer = { readonly from: number; readonly to: number };

/** Everything a player can do on their turn. `card` and modules are card ids; `player` is an index. */
export type Action =
  | { readonly type: 'install'; readonly card: number }
  | { readonly type: 'attack'; readonly card: number; readonly module: number }
  | { readonly type: 'defend'; readonly card: number; readonly module: number }
  | { readonly type: 'transplant'; readonly card: number; readonly first: number; readonly second: number }
  | { readonly type: 'steal'; readonly card: number; readonly module: number }
  | { readonly type: 'contagion'; readonly card: number; readonly transfers: readonly Transfer[] }
  | { readonly type: 'forceDiscard'; readonly card: number }
  | { readonly type: 'swapSystems'; readonly card: number; readonly player: number }
  | { readonly type: 'discard'; readonly cards: readonly number[] }
  | { readonly type: 'pass' };
