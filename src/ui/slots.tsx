import type { ReactNode } from 'react';
import { Pressable, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { healthyCount, MODULES_TO_WIN } from '../engine/rules.ts';
import type { Module, Player } from '../engine/types.ts';
import type { Target } from '../game/targeting.ts';
import { agree, moduleLabel } from '../game/text.ts';
import { useSkin } from './skin.ts';
import type { HandCard, Picking } from './table.ts';
import { framed } from './theme.ts';

// What can be tapped and what is said aloud, whatever the theme draws inside.

export type ModuleState = { readonly available: boolean; readonly picked: boolean; readonly dimmed: boolean };

type ModuleSlotProps = {
  module: Module;
  owner: string;
  picking: Picking;
  /** A rival changed it since the person last played. */
  changed?: boolean;
  /** A rival broke its protection. */
  broken?: boolean;
  style: StyleProp<ViewStyle>;
  children: (state: ModuleState) => ReactNode;
};

/** A module on the table. Only what can be chosen right now is a button. */
export function ModuleSlot({ module, owner, picking, changed = false, broken = false, style, children }: ModuleSlotProps) {
  const { options, picked: all, effect, onPick } = picking;
  const target: Target = `module:${module.id}`;
  const available = options.has(target);
  const picked = all.includes(target);
  const choosing = [...options].some((option) => option.startsWith('module:'));
  const skin = useSkin();
  const label = `${moduleLabel(module, skin)}, de ${owner}${broken ? ', sello roto' : ''}${changed ? ', cambió hace poco' : ''}${picked ? `, ya ${skin.feminine ? 'la' : 'lo'} elegiste` : ''}`;
  const content = children({ available, picked, dimmed: choosing && !available && !picked });
  if (!available) {
    return (
      <View role="img" aria-label={label} style={style}>
        {content}
      </View>
    );
  }
  return (
    <Pressable {...framed} role="button" aria-label={`${effect(target)}: ${label}`} onPress={() => onPick(target)} style={style}>
      {content}
    </Pressable>
  );
}

type CardSlotProps = {
  item: HandCard;
  disabled: boolean;
  onPress: () => void;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A card in hand. The theme writes its kind and its name inside, and they are what is read aloud. */
export function CardSlot({ item, disabled, onPress, style, children }: CardSlotProps) {
  return (
    <Pressable {...(item.selected && framed)} role="button" aria-pressed={item.selected} disabled={disabled} onPress={onPress} style={style}>
      {children}
    </Pressable>
  );
}

/** Goes over the hand while it cannot be used: a disabled button swallows the taps that skip a play. */
export const HandCover = () => <View aria-hidden style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 2 }} />;

type SeatSlotProps = {
  player: Player;
  index: number;
  active: boolean;
  picking: Picking;
  style: StyleProp<ViewStyle>;
  onLayout?: (event: LayoutChangeEvent) => void;
  children: ReactNode;
};

export const playerTarget = (index: number): Target => `player:${index}`;

/** A player's place at the table. Can be tapped only when a card targets the whole player. */
export function SeatSlot({ player, index, active, picking, style, onLayout, children }: SeatSlotProps) {
  const skin = useSkin();
  const things = skin.kinds.module.toLowerCase();
  const healthy = Math.min(healthyCount(player.system), MODULES_TO_WIN);
  const label = `${player.name}, ${healthy} de ${MODULES_TO_WIN} ${things}s ${agree('sanos', skin)}${healthy === MODULES_TO_WIN - 1 ? `, a ${skin.feminine ? 'una' : 'uno'} de ganar` : ''}${active ? ', tiene el turno' : ''}`;
  const target = playerTarget(index);
  if (!picking.options.has(target)) {
    return (
      <View role="group" aria-label={label} style={style} onLayout={onLayout}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      role="button"
      aria-label={`${picking.effect(target)}: ${label}`}
      onPress={() => picking.onPick(target)}
      onLayout={onLayout}
      style={style}
    >
      {children}
    </Pressable>
  );
}
