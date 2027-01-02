import type { ReactNode } from 'react';
import { Animated, Pressable, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import { healthyCount, MODULES_TO_WIN } from '../engine/rules.ts';
import type { Module, Player } from '../engine/types.ts';
import type { Target } from '../game/targeting.ts';
import { healthyOnes, moduleLabel } from '../game/text.ts';
import { useRole } from './cast.ts';
import { useReducedMotion, useShake } from './motion.ts';
import { usePlace } from './places.ts';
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
  const { options, picked: all, effect, onPick, refused } = picking;
  const target: Target = `module:${module.id}`;
  const available = options.has(target);
  const place = usePlace(target as `module:${number}`);
  const shift = useShake(refused.target === target ? refused.times : 0, useReducedMotion());
  const picked = all.includes(target);
  const choosing = [...options].some((option) => option.startsWith('module:'));
  const skin = useSkin();
  const label = `${moduleLabel(module, skin)}, de ${owner}${broken && skin.broken ? `, ${skin.broken}` : ''}${changed ? ', cambió hace poco' : ''}${picked ? `, ya ${skin.feminine ? 'la' : 'lo'} elegiste` : ''}`;
  const content = children({ available, picked, dimmed: choosing && !available && !picked });
  if (!available) {
    return (
      <Animated.View ref={place} role="img" aria-label={label} style={[style, { transform: [{ translateX: shift }] }]}>
        {content}
      </Animated.View>
    );
  }
  return (
    <Pressable {...framed} ref={place} role="button" aria-label={`${effect(target)}: ${label}`} onPress={() => onPick(target)} style={style}>
      {content}
    </Pressable>
  );
}

type CardSlotProps = {
  item: HandCard;
  /** How a finger can drag it. Where the whole table scrolls there is only sideways, or not at all. */
  drag: 'any' | 'sideways' | 'none';
  onPress: () => void;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A card in hand. The theme writes its kind and its name inside, and they are what is read aloud. */
export function CardSlot({ item, drag, onPress, style, children }: CardSlotProps) {
  const place = usePlace(drag === 'none' ? null : `card:${item.card.id}`, drag === 'sideways');
  const touch = { touchAction: ({ any: 'none', sideways: 'pan-y', none: 'auto' } as const)[drag] } as object;
  return (
    <Pressable
      {...(item.selected && framed)}
      ref={place}
      role="button"
      aria-pressed={item.selected}
      onPress={onPress}
      style={[style, touch, item.lifted && { opacity: 0.25 }]}
    >
      {children}
    </Pressable>
  );
}

/** Where the next module of a player will go. */
export function EmptySlot({ seat, style, children }: { seat: number | null; style: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <View ref={usePlace(seat === null ? null : `empty:${seat}`)} style={style}>
      {children}
    </View>
  );
}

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
  const { mark } = useRole(index);
  const label = `${player.name}${mark && `, ${mark}`}, ${healthy} de ${MODULES_TO_WIN} ${things}s ${healthyOnes(skin)}${healthy === MODULES_TO_WIN - 1 ? `, a ${skin.feminine ? 'una' : 'uno'} de ganar` : ''}${active ? ', tiene el turno' : ''}`;
  const target = playerTarget(index);
  const place = usePlace(`seat:${index}`);
  if (!picking.options.has(target)) {
    return (
      <View ref={place} role="group" aria-label={label} style={style} onLayout={onLayout}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      ref={place}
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
