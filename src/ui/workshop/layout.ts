/** The sizes of the table for the room there is. Lengths in px. */
export type Layout = {
  /** Rivals at the left, you at the right. */
  readonly split: boolean;
  /** Stubs above the orders and not at their left. */
  readonly above: boolean;
  /** Everything scrolls as one, hand included. Otherwise the counter stays in place. */
  readonly page: boolean;
  /** The sign may scroll out of sight, so it has to be fixed while it is needed. */
  readonly loose: boolean;
  /** Above and below each order. */
  readonly margin: number;
  readonly orderWidth: number;
  readonly stub: number;
  /** Heights of the orders, without a stub above. */
  readonly rival: number;
  readonly own: number;
  /** Lines kept for the words of the sign, so that nothing jumps when they are long. */
  readonly signLines: 2 | 3;
  /** The most that everybody's last play can take, before it has to scroll. */
  readonly history: number;
  /** Cards side by side, or as three rows where their names would not fit. */
  readonly hand:
    | { readonly rows: true; readonly height: number }
    | { readonly rows: false; readonly width: number; readonly height: number; readonly picture: number };
};

export const SMALLEST_ORDER = 44;
/** Above and below each order: frames stick out 6 px. One more keeps them apart, if there is room. */
const TIGHTEST = 6;
const ROOMY = 7;
/** A name and its count, beside the order. */
const STUB_LINES = 36;
export const CARD_GAP = 9;
/** What sticks out of the mat at the left of an order, and the room at its right. */
export const EDGE = 10;
/** Between the stub and the order of whoever is playing. */
export const TORN = 7;
const WIDEST_ORDER = 860;
const SMALLEST_PICTURE = 44;
const CARD_WIDTH_MIN = 102;
/** The kind, the name and the margins of a card. */
const CARD_WORDS = 56;
/** What a button takes, kept while there is none. */
export const ACTIONS = 68;
/** Room for the frame of a chosen card, which also goes up. */
export const HAND_TOP = 16;
/** Below cards side by side: the ones that cannot be played sit lower. */
export const HAND_BOTTOM = 6;

const clamp = (value: number, low: number, high: number) => Math.round(Math.max(low, Math.min(high, value)));

export function layoutOf(room: { width: number; height: number; rivals: number; textScale: number }): Layout {
  const { width, height, rivals, textScale } = room;
  const split = width >= 640 && height < 480;
  const side = split ? width / 2 : width;
  // Large text needs the whole width for names.
  const above = textScale >= 1.3;
  const orderWidth = Math.min(side, WIDEST_ORDER);
  const stub = Math.round((side < 340 ? 70 : 78) * Math.min(textScale, 1.3));

  const words = CARD_WORDS * textScale;
  const cardWidth = Math.floor((Math.min(side, 500) - 24 - 2 * CARD_GAP) / 3);
  const rows = cardWidth < CARD_WIDTH_MIN * textScale;
  const rowHeight = Math.max(44, Math.round(30 * textScale));
  let picture = clamp(height * 0.12, SMALLEST_PICTURE, cardWidth * 0.62);

  const names = above ? 32 * textScale : 0;
  const smallest = above ? SMALLEST_ORDER : Math.max(SMALLEST_ORDER, Math.ceil(STUB_LINES * textScale) + 4);
  const seats = rivals + 1;
  const takenWith = (margin: number) => seats * (names + 2 * margin);
  const dockWith = (lines: number) =>
    3 + 3 + (14 + 20 * lines) * textScale + HAND_TOP + (rows ? 3 * rowHeight + 14 : picture + words + HAND_BOTTOM) + ACTIONS;
  const fits = (lines: number) => height - dockWith(lines) - takenWith(TIGHTEST) >= seats * smallest;

  // Before anything has to scroll, cards give up part of their picture.
  if (!split && !rows && !fits(3)) {
    const missing = seats * smallest - (height - dockWith(3) - takenWith(TIGHTEST));
    picture = clamp(picture - missing, SMALLEST_PICTURE, picture);
  }
  const signLines = !split && side < 430 && fits(3) ? 3 : 2;
  const dock = dockWith(signLines);
  const free = split ? height - rivals * (names + smallest + 2 * ROOMY) : height - dock - seats * smallest - takenWith(ROOMY);
  const margin = free >= 0 ? ROOMY : TIGHTEST;
  const taken = takenWith(margin);
  const page = split || dock > height * 0.6;
  // Where all of it scrolls, half of the screen. Otherwise, all but one order.
  const history = Math.round(Math.max(60 * textScale, page ? height * 0.5 : height - dock - names - smallest - 2 * margin));
  const hand: Layout['hand'] = rows
    ? { rows, height: rowHeight }
    : { rows, width: cardWidth, height: Math.round(picture + words), picture };

  if (split) {
    const own = clamp(height - dock - names - 2 * margin, smallest, 72);
    const rival = clamp(height / rivals - names - 2 * margin, smallest, 84);
    const loose = own + names + 2 * margin + dock > height;
    return { split, above, page, loose, margin, orderWidth, stub, rival, own, signLines, history, hand };
  }
  const order = (height - dock - taken) / (rivals + 1.2);
  const tallest = Math.min(130, orderWidth * 0.26);
  const rival = clamp(order, smallest, Math.max(smallest, tallest));
  const own = clamp(order * 1.2, smallest, Math.max(smallest, tallest * 1.2));
  return { split, above, page, loose: page, margin, orderWidth, stub, rival, own, signLines, history, hand };
}
