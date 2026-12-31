/** The sizes of the table for the room there is. Lengths in px. */
export type Layout = {
  /** Rivals at the left, the train and you at the right. */
  readonly split: boolean;
  /** Names beside the bands and not above. */
  readonly compact: boolean;
  /** Everything scrolls as one, hand included. Otherwise the hand stays in place. */
  readonly page: boolean;
  /** Not everything fits: the train goes right above the hand, so that its sign is never out of sight. */
  readonly trainByHand: boolean;
  /** Lines kept for the sentence on the train, so that the bands stay put when it is long. */
  readonly trainLines: 1 | 2;
  /** Heights of the bands. */
  readonly rival: number;
  readonly own: number;
  /** Cards side by side, or as three rows where their names would not fit. */
  readonly hand: { readonly rows: true } | { readonly rows: false; readonly width: number; readonly picture: number };
};

export const SMALLEST_BAND = 44;
export const NAME_WIDTH = 82;
/** Above and below each seat: frames stick out of the bands. */
export const SEAT_MARGIN = 5;
const CARD_GAP = 8;
const SMALLEST_PICTURE = 44;
const TIGHT_TRAIN = 70;
const TRAIN_LINE = 16;
const CARD_WIDTH_MIN = 102;

const clamp = (value: number, low: number, high: number) => Math.round(Math.max(low, Math.min(high, value)));

export function layoutOf(room: { width: number; height: number; rivals: number; textScale: number }): Layout {
  const { width, height, rivals, textScale } = room;
  const split = width >= 640 && height < 480;
  const side = split ? width / 2 : width;
  // Large text needs the whole width for names.
  const beside = textScale < 1.3;

  const cardWidth = Math.floor((Math.min(side, 500) - 24 - 2 * CARD_GAP) / 3);
  let hand: Layout['hand'] =
    cardWidth < CARD_WIDTH_MIN * textScale
      ? { rows: true }
      : { rows: false, width: cardWidth, picture: clamp(height * (split ? 0.13 : 0.12), SMALLEST_PICTURE, cardWidth * 0.86) };
  const rowHeight = Math.max(44, 30 * textScale);
  const handHeight = hand.rows ? 3 * rowHeight + 2 * 6 : hand.picture + 57 * textScale + 8;
  let dock = 10 + handHeight + 74;

  // What is left for the bands, once names, margins and the train have their place.
  const seats = rivals + 1;
  let table = height - dock - (seats * 2 + 1) * SEAT_MARGIN;
  const names = 31 * textScale;
  const roomy = (table - seats * names - 52 - 36 * textScale) / (rivals + 1.4);
  const compact = beside && (split || rivals > 2 || roomy < SMALLEST_BAND);

  // Before anything has to scroll, cards give up part of their picture.
  const narrow = width < 430;
  const missing = seats * SMALLEST_BAND + TIGHT_TRAIN + (narrow ? TRAIN_LINE : 0) - table;
  if (compact && !split && !hand.rows && missing > 0) {
    const picture = clamp(hand.picture - missing, SMALLEST_PICTURE, hand.picture);
    dock -= hand.picture - picture;
    table += hand.picture - picture;
    hand = { ...hand, picture };
  }

  if (split) {
    const own = clamp(table + (rivals - 1) * 2 * SEAT_MARGIN - TIGHT_TRAIN, SMALLEST_BAND, 64);
    const rival = clamp(height / rivals - 2 * SEAT_MARGIN, SMALLEST_BAND, 72);
    return { split, compact, page: true, trainByHand: false, trainLines: 1, rival, own, hand };
  }
  const trainLines = compact && narrow && table >= seats * SMALLEST_BAND + TIGHT_TRAIN + TRAIN_LINE ? 2 : 1;
  const band = compact ? (table - TIGHT_TRAIN - (trainLines - 1) * TRAIN_LINE) / (rivals + 1.2) : roomy;
  // Wide windows take taller bands, so that modules keep their proportions.
  const rival = clamp(band, SMALLEST_BAND, Math.max(compact ? 72 : 96, Math.min(150, width * 0.17)));
  const own = clamp(band * (compact ? 1.2 : 1.4), SMALLEST_BAND, rival * 1.4);
  const trainByHand = compact ? table < seats * SMALLEST_BAND + TIGHT_TRAIN : roomy < SMALLEST_BAND;
  // The hand stays in place only while it leaves enough room to the table.
  const fixed = dock + (trainByHand ? 34 + 36 * textScale : 0);
  return { split, compact, page: fixed > height * 0.6, trainByHand, trainLines, rival, own, hand };
}
