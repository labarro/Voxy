export type TableGame = "truco" | "chess";
// `radius` places the chairs, `half` is the tabletop half width and `approach`
// is how far from the centre a player walks before taking a chair. The approach
// ring stays outside the footprint accepted by hosts running 1.4-1.7.
export const GAME_TABLES = {
  truco: {
    x: -6.6,
    z: 8.1,
    seats: 4,
    radius: 1.04,
    half: 0.66,
    approach: 1.25,
  },
  chess: { x: 1.5, z: 8.8, seats: 2, radius: 0.76, half: 0.43, approach: 0.86 },
} as const;
export const TABLE_TOP = 0.812;
export function tableSeat(kind: TableGame, index: number) {
  const t = GAME_TABLES[kind],
    angle = kind === "chess" ? index * Math.PI : (index * Math.PI) / 2;
  return {
    id: `${kind}-${index}`,
    x: t.x + Math.sin(angle) * t.radius,
    z: t.z + Math.cos(angle) * t.radius,
    yaw: Math.atan2(-Math.sin(angle), -Math.cos(angle)),
    kind: "chair" as const,
    game: kind,
  };
}
export const tableSeats = (kind: TableGame) =>
  Array.from({ length: GAME_TABLES[kind].seats }, (_, i) => tableSeat(kind, i));
// Standing point beside a chair, from which the player sits down.
export function tableApproach(kind: TableGame, index: number) {
  const seat = tableSeat(kind, index),
    back = GAME_TABLES[kind].approach - GAME_TABLES[kind].radius;
  return {
    x: seat.x + Math.cos(seat.yaw) * 0.78 - Math.sin(seat.yaw) * back,
    z: seat.z - Math.sin(seat.yaw) * 0.78 - Math.cos(seat.yaw) * back,
  };
}
export function tableCamera(kind: TableGame, index: number) {
  const seat = tableSeat(kind, index),
    t = GAME_TABLES[kind],
    ahead = { x: Math.sin(seat.yaw), z: Math.cos(seat.yaw) },
    side = { x: Math.cos(seat.yaw), z: -Math.sin(seat.yaw) };
  // Distances are measured along the player's line of sight (`back` behind the
  // table centre, `aside` to one shoulder).
  const at = (back: number, aside: number, y: number) => ({
    x: t.x - ahead.x * back + side.x * aside,
    y,
    z: t.z - ahead.z * back + side.z * aside,
  });
  return kind === "chess"
    ? { position: at(0.62, 1.42, 1.86), target: at(-0.02, 0, 0.9) }
    : { position: at(1.2, 0.98, 2.02), target: at(0.12, 0.04, 0.86) };
}
