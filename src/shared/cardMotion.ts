import { TABLE_TOP } from "./gameTables";
import {
  ease,
  mix,
  seatPoint,
  type HandGoal,
  type Point3,
  type TableMotion,
} from "./tableMotion";
import type { TrucoView } from "./truco";
// Seconds after a card is played: the hand takes it from the fan, lays it on
// the table and returns to rest.
export const CARD_TIMING = { take: 0.22, drop: 0.66, back: 1.1 };
export const DECK_POINT = (): Point3 =>
  seatPoint("truco", 0, 0.09, TABLE_TOP + 0.03, 1.04);
// Each player lays cards in front of their own seat, one column per trick.
export const cardSpot = (seat: number, trick: number) =>
  seatPoint(
    "truco",
    seat,
    (trick - 1) * -0.15,
    TABLE_TOP + 0.004 + trick * 0.0015,
    0.66,
  );
// Centre of the fan of cards as seen by its owner.
export const cardFan = (seat: number) =>
  seatPoint("truco", seat, 0.06, 1.05, 0.4);
export function playedCard(seat: number, trick: number, age: number) {
  const fan = cardFan(seat),
    spot = cardSpot(seat, trick),
    t = ease((age - CARD_TIMING.take) / (CARD_TIMING.drop - CARD_TIMING.take));
  return { ...mix(fan, spot, t, 0.05), t };
}
export function cardMotion(
  state: TrucoView,
  index: number,
  clock: number,
): TableMotion {
  const a = state.animation,
    age = a ? (clock - a.at) / 1000 : 10;
  const right: HandGoal = {
      ...seatPoint("truco", index, -0.2, TABLE_TOP + 0.024, 0.47),
      grip: "rest",
      reach: 0,
    },
    fan = cardFan(index),
    holding = (state.counts[index] ?? 0) > 0,
    // Without cards both hands rest on the rim.
    left: HandGoal = holding
      ? {
          ...seatPoint("truco", index, 0.105, fan.y - 0.095, 0.4),
          grip: "fan",
          reach: 1,
        }
      : {
          ...seatPoint("truco", index, 0.2, TABLE_TOP + 0.024, 0.47),
          grip: "rest",
          reach: 0,
        };
  const motion: TableMotion = {
    right,
    left,
    look: holding ? fan : seatPoint("truco", index, 0, TABLE_TOP, 1.04),
  };
  // Everyone follows the card being laid down.
  const plays = state.played.flatMap((trick, t) =>
      trick.map((p) => ({ ...p, trick: t })),
    ),
    newest = (list: typeof plays) =>
      list.reduce<(typeof plays)[number] | undefined>(
        (best, p) => (!best || p.at > best.at ? p : best),
        undefined,
      ),
    latest = newest(plays),
    mine = newest(plays.filter((p) => p.seat === index)),
    sinceMine = mine ? (clock - mine.at) / 1000 : 10;
  if (latest) {
    const since = (clock - latest.at) / 1000;
    if (since > CARD_TIMING.take && since < CARD_TIMING.back)
      motion.look = playedCard(latest.seat, latest.trick, since);
  }
  if (mine && sinceMine < CARD_TIMING.back) {
    const card = playedCard(mine.seat, mine.trick, sinceMine),
      back = ease(
        (sinceMine - CARD_TIMING.drop - 0.03) /
          (CARD_TIMING.back - CARD_TIMING.drop - 0.03),
      ),
      point = { ...card, y: card.y + 0.03 };
    Object.assign(
      right,
      sinceMine < CARD_TIMING.take
        ? mix(right, point, ease(sinceMine / CARD_TIMING.take), 0.03)
        : mix(point, right, back, 0.04),
      {
        grip: "pinch",
        reach: ease(sinceMine / CARD_TIMING.take) * (1 - back),
      },
    );
    motion.active = 0;
    return motion;
  }
  if (!a) return motion;
  if (a.actor === index && a.type === "deal" && age < 3.4) {
    const deck = DECK_POINT(),
      flick = 0.5 + 0.5 * Math.sin(age * 14),
      reach = ease(age / 0.35) * (1 - ease((age - 3) / 0.4));
    Object.assign(
      right,
      mix(right, { ...deck, y: deck.y + 0.05 + flick * 0.03 }, reach, 0.03),
      { grip: "pinch", reach },
    );
    motion.active = 0;
    motion.look = deck;
  } else if (a.actor === index && a.type === "raise" && age < 1.7) {
    // Lift the fist and bring it down on the table.
    const up = seatPoint("truco", index, -0.24, 1.2, 0.36),
      table = seatPoint("truco", index, -0.16, TABLE_TOP + 0.045, 0.56),
      back = ease((age - 1.15) / 0.5);
    Object.assign(
      right,
      age < 0.45
        ? mix(right, up, ease(age / 0.45))
        : age < 0.62
          ? mix(up, table, ((age - 0.45) / 0.17) ** 2)
          : mix(table, right, back, 0.03),
      { grip: age < 1.3 ? "fist" : "rest", reach: 0 },
    );
    motion.active = 0;
    motion.look = seatPoint("truco", (index + 1) % 4, 0, 1.3, 0);
  } else if (a.type === "win" && age < 2.4) {
    if (index % 2 === a.actor) {
      const k = ease(age / 0.3) * (1 - ease((age - 1.9) / 0.5)),
        pump = Math.max(0, Math.sin(age * 9)) * 0.06;
      Object.assign(
        right,
        mix(right, seatPoint("truco", index, -0.27, 1.24 + pump, 0.24), k),
        { grip: "fist", reach: 0 },
      );
      motion.look = seatPoint("truco", (index + 2) % 4, 0, 1.3, 0);
    } else motion.look = seatPoint("truco", index, 0, TABLE_TOP, 0.75);
  }
  return motion;
}
