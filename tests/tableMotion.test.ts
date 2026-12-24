import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GAME_TABLES,
  TABLE_TOP,
  tableApproach,
  tableSeat,
  type TableGame,
} from "../src/shared/gameTables";
import { walkable } from "../src/shared/room3d";
import {
  cardFan,
  cardMotion,
  cardSpot,
  CARD_TIMING,
  playedCard,
} from "../src/shared/cardMotion";
import {
  chessMotion,
  chessSquare,
  CHESS_BOARD_TOP,
  CHESS_TIMING,
} from "../src/shared/chessMotion";
import type { TrucoView } from "../src/shared/truco";
import type { ChessView } from "../src/shared/chess";

const kinds: TableGame[] = ["truco", "chess"];
const gap = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const truco = (extra: Partial<TrucoView> = {}) =>
  ({ counts: [3, 3, 3, 3], played: [[], [], []], ...extra }) as TrucoView;
const chess = (from: string, to: string, actor: number) =>
  ({
    last: { from, to, at: 1000, sequence: 1, actor, piece: "p" },
    turn: 1 - actor,
  }) as unknown as ChessView;

test("approach points are walkable and close enough for the host to accept the seat", () => {
  for (const kind of kinds)
    for (let i = 0; i < GAME_TABLES[kind].seats; i++) {
      const at = tableApproach(kind, i),
        seat = tableSeat(kind, i);
      for (const preset of ["lounge", "rooftop"] as const)
        assert(walkable(preset, at.x, at.z), `${kind} ${i} ${preset}`);
      assert(Math.hypot(at.x - seat.x, at.z - seat.z) <= 0.95);
    }
});

test("clients on 1.7, which walk to the previous chair radius, can still sit", () => {
  const old = { truco: 1.25, chess: 0.86 };
  for (const kind of kinds)
    for (let i = 0; i < GAME_TABLES[kind].seats; i++) {
      const t = GAME_TABLES[kind],
        seat = tableSeat(kind, i),
        x = t.x - Math.sin(seat.yaw) * old[kind] + Math.cos(seat.yaw) * 0.78,
        z = t.z - Math.cos(seat.yaw) * old[kind] - Math.sin(seat.yaw) * 0.78;
      assert(walkable("lounge", x, z));
      assert(Math.hypot(x - seat.x, z - seat.z) <= 0.95, `${kind} ${i}`);
    }
});

test("a chess move grabs the origin square, releases on the target and only uses one arm", () => {
  for (const [from, to, seat] of [
    ["e2", "e4", 0],
    ["a1", "h8", 0],
    ["g8", "f6", 1],
  ] as const) {
    const s = chess(from, to, seat),
      at = (t: number, i: number = seat) => chessMotion(s, i, 1000 + t * 1000);
    const working = at(CHESS_TIMING.grab).active;
    assert(working === 0 || working === 1);
    const hand = (t: number) => (working ? at(t).left : at(t).right),
      other = (t: number) => (working ? at(t).right : at(t).left);
    for (const [time, square] of [
      [CHESS_TIMING.grab, from],
      [CHESS_TIMING.drop, to],
    ] as const) {
      const p = chessSquare(square),
        h = hand(time);
      assert(Math.hypot(h.x - p.x, h.z - p.z) < 0.012, `${square} ${time}`);
      assert(h.y > CHESS_BOARD_TOP && h.y < CHESS_BOARD_TOP + 0.16);
    }
    let previous = hand(0);
    for (let t = 0; t <= CHESS_TIMING.back + 0.2; t += 1 / 60) {
      assert(gap(previous, hand(t)) < 0.09, `jump at ${t.toFixed(2)}`);
      previous = hand(t);
      assert(gap(other(t), other(0)) < 1e-9, "the idle arm stays still");
    }
    assert(gap(hand(CHESS_TIMING.back + 0.1), hand(-1)) < 1e-6);
    // The opponent keeps both hands at rest.
    assert.equal(at(0.7, 1 - seat).active, undefined);
  }
});

test("a played card travels from the owner's fan to its own spot without jumps", () => {
  for (let seat = 0; seat < 4; seat++)
    for (let trick = 0; trick < 3; trick++) {
      assert(gap(playedCard(seat, trick, 0), cardFan(seat)) < 1e-9);
      const end = playedCard(seat, trick, CARD_TIMING.drop);
      assert(gap(end, cardSpot(seat, trick)) < 1e-9);
      assert(end.y > TABLE_TOP);
      const { x, z, half } = GAME_TABLES.truco;
      assert(Math.abs(end.x - x) < half && Math.abs(end.z - z) < half);
    }
  const spots = [0, 1, 2, 3].flatMap((s) =>
    [0, 1, 2].map((t) => cardSpot(s, t)),
  );
  spots.forEach((a, i) =>
    spots.slice(i + 1).forEach((b) => assert(gap(a, b) > 0.1)),
  );
});

test("another player's card never interrupts the hand that is still moving", () => {
  const s = truco({
    counts: [2, 2, 3, 3],
    played: [
      [
        { seat: 0, card: {} as any, at: 1000 },
        { seat: 1, card: {} as any, at: 1500 },
      ],
      [],
      [],
    ] as any,
  });
  let previous = cardMotion(s, 0, 1000).right;
  for (let clock = 1000; clock <= 2400; clock += 16) {
    const next = cardMotion(s, 0, clock).right;
    assert(gap(previous, next) < 0.08, `jump at ${clock}`);
    previous = next;
  }
});

test("players without cards rest both hands and nobody works the table", () => {
  const m = cardMotion(truco({ counts: [0, 3, 3, 3] }), 0, 5000);
  assert.equal(m.left.grip, "rest");
  assert.equal(m.active, undefined);
});
