import { createContext, useContext } from 'react';
import { SKINS, type Skin } from '../game/skins.ts';

export const SkinContext = createContext<Skin>(SKINS.systems);
export const useSkin = () => useContext(SkinContext);
