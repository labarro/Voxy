import { tableSeat, type TableGame } from "./gameTables";

export type Point3 = { x: number; y: number; z: number };
export type HandGrip = "rest" | "pinch" | "fan" | "fist";
// Where a hand must be, in world space. `reach` blends from the resting
// orientation (0, palm on the table) to the working one (1, fingers down on a
// piece or card), so the avatar never needs game-specific timing.
export type HandGoal = Point3 & { grip: HandGrip; reach: number };
export type TableMotion = {
  right: HandGoal;
  left: HandGoal;
  look: Point3;
  // Hand actively working (0 right, 1 left): only this arm may move the torso.
  active?: 0 | 1;
};
export const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
export const mix = (a: Point3, b: Point3, t: number, lift = 0): Point3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * lift,
  z: a.z + (b.z - a.z) * t,
});
// Seat space (+Z towards the table, +X to the player's left) to world space.
export function seatPoint(
  game: TableGame,
  index: number,
  x: number,
  y: number,
  z: number,
): Point3 {
  const seat = tableSeat(game, index);
  return {
    x: seat.x + Math.cos(seat.yaw) * x + Math.sin(seat.yaw) * z,
    y,
    z: seat.z - Math.sin(seat.yaw) * x + Math.cos(seat.yaw) * z,
  };
}
export function toSeat(game: TableGame, index: number, p: Point3): Point3 {
  const seat = tableSeat(game, index),
    dx = p.x - seat.x,
    dz = p.z - seat.z;
  return {
    x: dx * Math.cos(seat.yaw) - dz * Math.sin(seat.yaw),
    y: p.y,
    z: dx * Math.sin(seat.yaw) + dz * Math.cos(seat.yaw),
  };
}
