import type { Sound } from './waves.ts';

/** Sound is only on the web for now. See player.web.ts. */
export const hasSound: boolean = false;
export const useSound = (): boolean => false;
export function setSound(_on: boolean, _sample: Sound): void {}
export function play(_sound: Sound, _delay = 0): void {}
export function hush(): void {}
