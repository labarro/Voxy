import { GAME_TABLES, TABLE_TOP } from "./gameTables";
import type { ChessView } from "./chess";
import {
  ease,
  mix,
  seatPoint,
  toSeat,
  type HandGoal,
  type TableMotion,
} from "./tableMotion";
export const CHESS_SQUARE = 0.058;
export const CHESS_BOARD_TOP = 0.835;
// Seconds after the move: the hand arrives, carries the piece and goes back.
export const CHESS_TIMING = { grab: 0.4, drop: 1, back: 1.5 };
// Fingertips hold each piece just below its crown.
const HOLD: Record<string, number> = {
  p: 0.07,
  r: 0.092,
  n: 0.092,
  b: 0.1,
  q: 0.106,
  k: 0.106,
};
export function chessSquare(square: string) {
  return {
    x: GAME_TABLES.chess.x + (square.charCodeAt(0) - 97 - 3.5) * CHESS_SQUARE,
    y: CHESS_BOARD_TOP,
    z: GAME_TABLES.chess.z + (3.5 - (Number(square[1]) - 1)) * CHESS_SQUARE,
  };
}
export function chessTravel(
  last: NonNullable<ChessView["last"]>,
  clock: number,
) {
  const from = chessSquare(last.from),
    to = chessSquare(last.to),
    age = (clock - last.at) / 1000,
    p = ease(
      (age - CHESS_TIMING.grab) / (CHESS_TIMING.drop - CHESS_TIMING.grab),
    );
  return { ...mix(from, to, p, 0.085), p };
}
export function chessMotion(
  state: ChessView,
  index: number,
  clock: number,
): TableMotion {
  const last = state.last,
    age = last ? (clock - last.at) / 1000 : 10;
  const rest = (side: -1 | 1): HandGoal => ({
    ...seatPoint("chess", index, side * 0.19, TABLE_TOP + 0.024, 0.43),
    grip: "rest",
    reach: 0,
  });
  const right = rest(-1),
    left = rest(1),
    centre = {
      x: GAME_TABLES.chess.x,
      y: CHESS_BOARD_TOP,
      z: GAME_TABLES.chess.z,
    };
  if (!last || age >= CHESS_TIMING.back) return { right, left, look: centre };
  const piece = chessTravel(last, clock);
  if (last.actor !== index) return { right, left, look: piece };
  const reach =
      ease(age / CHESS_TIMING.grab) *
      (1 -
        ease(
          (age - CHESS_TIMING.drop - 0.04) /
            (CHESS_TIMING.back - CHESS_TIMING.drop - 0.04),
        )),
    active = toSeat("chess", index, chessSquare(last.from)).x < 0.02 ? 0 : 1,
    hand = active ? left : right,
    hold = { ...piece, y: piece.y + (HOLD[last.piece] ?? 0.09) };
  Object.assign(hand, mix(hand, hold, reach, 0.05), { grip: "pinch", reach });
  return { right, left, look: piece, active };
}
