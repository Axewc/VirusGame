import { MODULES_TO_WIN } from '../../engine/rules.ts';
import { TALL } from './sizes.ts';

/** The sizes of the table for the room there is. Lengths in px. */
export type Layout = {
  /** Rivals at the left, you at the right. */
  readonly split: boolean;
  /** Everything scrolls as one, hand included. Otherwise the soil stays in place. */
  readonly page: boolean;
  /** The message may scroll out of sight, so it has to be fixed while it is needed. */
  readonly loose: boolean;
  /** Lots side by side. */
  readonly columns: 1 | 2;
  /** How wide a lot of rivals can get, and yours. */
  readonly lot: number;
  readonly ownLot: number;
  /** How wide a house can get: less, where five share a lot. */
  readonly rival: number;
  readonly own: number;
  /** The soil under the houses, with whose they are. */
  readonly strip: number;
  /** What the longest name takes there, with its stone and count. */
  readonly label: number;
  /** The most that everybody's last play can take, above the message. */
  readonly history: number;
  /** The buttons under the hand. */
  readonly actions: number;
  /** Cards side by side, or as three rows where their names would not fit. */
  readonly hand:
    | { readonly rows: true; readonly height: number }
    | { readonly rows: false; readonly width: number; readonly height: number; readonly picture: number; readonly kind: boolean };
};

export const CARD_GAP = 10;
/** Room for a chosen card, which goes up. */
export const HAND_TOP = 12;
export const HAND_BOTTOM = 6;
/** What a button takes, kept while there is none. */
const actionsFor = (textScale: number) => Math.max(64, Math.round(36 + 24 * textScale));
/** Above the houses, for the frame around one that can be chosen. */
export const ABOVE = 5;
export const COLUMN_GAP = 8;
/** The stone of a rival does not grow with the text. */
export const STONE = 26;
export const SIDE = 12;
/** The message: a line that says what to do, and another one that explains it. */
const MESSAGE = 52;
/** With five rivals on the smallest phones. They are still 44 px tall, with what is around them. */
export const SMALLEST_HOUSE = 30;
const LARGEST_HOUSE = 120;
/** A card has to take "Cambiazo" and "Tulipán". */
const SMALLEST_CARD = 92;
const LARGEST_CARD = 112;

const clamp = (value: number, low: number, high: number) => Math.floor(Math.max(low, Math.min(high, value)));

/** How wide each house is when `count` share a lot. */
export const houseIn = (lot: number, house: number, count: number): number =>
  Math.min(house, Math.floor(lot / Math.max(MODULES_TO_WIN, count)) - 1);

export function layoutOf(room: { width: number; height: number; rivals: number; textScale: number }): Layout {
  const { width, height, rivals, textScale } = room;
  const split = width >= 640 && height < 480;
  const side = split ? width / 2 : width;
  const strip = Math.round((height < 560 ? 23 : 27) * textScale);

  const widest = Math.floor((Math.min(side, 480) - 2 * SIDE - 2 * CARD_GAP) / 3);
  const rows = widest < SMALLEST_CARD * textScale;
  const words = 46 * textScale;
  const cardHeight = clamp(height * 0.185, 78 + 0.5 * words, Math.min(widest, LARGEST_CARD) * 1.4);
  const cardWidth = clamp(cardHeight / 1.28, Math.min(widest, SMALLEST_CARD * textScale), Math.min(widest, LARGEST_CARD));
  const kind = cardHeight >= 122 * textScale;
  const picture = clamp(cardHeight * 0.74 - (kind ? 40 : 24) * textScale, 34, cardWidth * 0.66);
  const rowHeight = Math.max(46, Math.round(30 * textScale));
  const actions = actionsFor(textScale);
  const hand: Layout['hand'] = rows ? { rows, height: rowHeight } : { rows, width: cardWidth, height: cardHeight, picture, kind };

  const dock = MESSAGE * textScale + HAND_TOP + (rows ? 3 * rowHeight + 2 * 7 : cardHeight) + HAND_BOTTOM + actions + 2;
  const seat = (house: number) => house * TALL + ABOVE + strip;

  const label = Math.ceil(STONE + 32 + 95 * textScale);
  // As many columns as make the houses larger.
  const area = split ? height : (height - dock) * (Math.ceil(rivals / 2) / (Math.ceil(rivals / 2) + 1.15));
  const houseWith = (columns: 1 | 2) => {
    const lot = (side - COLUMN_GAP * (columns - 1)) / columns;
    return Math.min(lot / MODULES_TO_WIN, (area / Math.ceil(rivals / columns) - ABOVE - strip) / TALL);
  };
  // Large text needs the whole width for names.
  const columns = rivals > 1 && (side - COLUMN_GAP) / 2 >= label && houseWith(2) > houseWith(1) ? 2 : 1;
  const lines = Math.ceil(rivals / columns);
  const lot = Math.floor((side - COLUMN_GAP * (columns - 1)) / columns);

  // One less: the room is rarely a whole number of px.
  const free = (split ? height : height - dock) - 1;
  const own = clamp(((split ? free - dock : free / (lines + 1.15) * 1.15) - ABOVE - strip) / TALL, SMALLEST_HOUSE + 6, Math.min(LARGEST_HOUSE, side / MODULES_TO_WIN));
  const rival = clamp(
    ((split ? free : free - seat(own)) / lines - ABOVE - strip) / TALL,
    SMALLEST_HOUSE,
    Math.min(LARGEST_HOUSE, lot / MODULES_TO_WIN),
  );
  const history = Math.max(60, Math.round(height - dock - 24 * textScale));
  const page = split || dock > height * 0.6;
  const loose = split ? seat(own) + dock > height + 1 : page;
  return { split, page, loose, columns, lot: Math.min(lot, rival * 5), ownLot: Math.min(side, own * 5), rival, own, strip, label, history, actions, hand };
}
