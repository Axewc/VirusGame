import type { ReactNode, RefObject } from 'react';
import type { ViewInstance } from 'react-native';
import type { Card, Color, ModuleStatus, Player } from '../engine/types.ts';
import type { PlayRecord } from '../game/record.ts';
import type { Round } from '../game/turn.ts';
import type { Target } from '../game/targeting.ts';
import type { Phase, Timing } from '../game/useGame.ts';
import type { Point } from './hit.ts';
import type { ThemeSound } from '../sound/cues.ts';

/** Where the person is in their turn. Each theme puts it in its own words. */
export type Step =
  | 'over'
  | 'waiting'
  | 'idle'
  | 'discard'
  /** A card is chosen, and there is nowhere to play it. */
  | 'stuck'
  /** A card is chosen, and there is only one way to play it. */
  | 'ready'
  /** A card is chosen, and something on the table has to be picked. */
  | 'target'
  | 'second';

export type HandCard = {
  readonly card: Card;
  readonly selected: boolean;
  /** False only when it is known that it has nowhere to go: in the turn of the person. */
  readonly playable: boolean;
  /** It is under the finger, and its place in the hand is empty. */
  readonly lifted: boolean;
};

/** What can be tapped on the table right now. */
export type Picking = {
  readonly options: ReadonlySet<Target>;
  readonly picked: readonly Target[];
  /** What tapping it does: "Infectar", or just "Elegir" when it takes more taps. */
  readonly effect: (target: Target) => string;
  readonly onPick: (target: Target) => void;
  /** The last one tapped that cannot be chosen, and how many times that has happened. */
  readonly refused: { readonly target: Target | null; readonly times: number };
};

/** Everything a theme needs to draw the table. What can be tapped, and when, is not up to it. */
export type TableProps = {
  readonly players: readonly Player[];
  /** What each player last did. */
  readonly notes: readonly string[];
  readonly current: number;
  readonly winner: number | null;
  /** The play being shown, and how far along it is. Null when nothing is happening. */
  readonly record: PlayRecord | null;
  readonly phase: Phase;
  /** The last play shown, also once nothing is happening. */
  readonly last: PlayRecord | null;
  /** What rivals have done to the person since they last played. */
  readonly round: Round;
  /** That play as a sentence. While its card is shown, only which one it is. */
  readonly told: string;
  /** Modules that rivals changed since the person last played. */
  readonly changed: readonly number[];
  /** Modules of the person whose protection a rival has broken since then. */
  readonly broken: readonly number[];
  readonly step: Step;
  readonly selectedCard: Card | undefined;
  /** The only play left for that card, as a sentence. */
  readonly proposal: string;
  /** Why that card cannot be played. */
  readonly reason: string;
  /** What dropping the card there would do, or why it cannot be played on what was just tapped. */
  readonly aside: string;
  /** What the person was missing when somebody else won. */
  readonly shortfall: string;
  readonly picking: Picking;
  readonly hand: readonly HandCard[];
  /** Times a rival has hit a module of the person. Undefined if nobody was counting. */
  readonly pelted: number | undefined;
  /** On screen, where the card of the person was when they played it: their hand, or under their finger. */
  readonly launch: RefObject<Point | null>;
  readonly canPlay: boolean;
  readonly reducedMotion: boolean;
  readonly onCard: (card: Card) => void;
  /** Focus waits here when a button goes away. Goes on the hand, or on the end of the game. */
  readonly restRef: RefObject<ViewInstance | null>;
  /** The buttons for this step, if it has any. */
  readonly buttons: ReactNode;
};

/** The parts of a theme that are drawn, not just written or colored. */
export type Pieces = {
  readonly Table: (props: TableProps) => ReactNode;
  /** How long the table takes to show a play. */
  readonly timing: Timing;
  readonly sound: ThemeSound;
  /** The top of the home screen. */
  readonly Banner: () => ReactNode;
  /** A few modules, small, to choose the theme by. */
  readonly Sample: () => ReactNode;
  /** One module, for the rules. */
  readonly ModuleSign: (props: { color: Color }) => ReactNode;
  /** One card, for the rules. */
  readonly CardSign: (props: { card: Card }) => ReactNode;
  /** How a module that is not just healthy looks, for the rules. */
  readonly StatusMark: (props: { status: Exclude<ModuleStatus, 'healthy'> }) => ReactNode;
};
