import type { SkinId } from '../game/skins.ts';
import { bodyPieces } from './body/pieces.tsx';
import { glassPieces } from './glass/pieces.tsx';
import { useSkin } from './skin.ts';
import { systemsPieces } from './systems/pieces.tsx';
import type { Pieces } from './table.ts';
import { workshopPieces } from './workshop/pieces.tsx';

export const PIECES: Record<SkinId, Pieces> = {
  systems: systemsPieces,
  workshop: workshopPieces,
  body: bodyPieces,
  glass: glassPieces,
};
export const usePieces = () => PIECES[useSkin().id];
