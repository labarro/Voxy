import { POOL } from "./pool";
import { GAME_TABLES, tableSeats } from "./gameTables";
import type { Avatar3D, RoomPose, RoomPreset, RoomSettings } from "./types";

export const defaultAvatar: Avatar3D = {
  hair: "short",
  hairColor: "#44302d",
  skin: "#dca780",
  outfit: "sweater",
  color: "#7c72df",
  accessory: "none",
};
export const defaultRoomSettings: RoomSettings = {
  entry: "ask" as const,
  quality: "medium" as const,
  proximity: true,
  volume: 1,
  range: 10,
  sensitivity: 1,
  names: true,
};
export type Seat = {
  id: string;
  x: number;
  z: number;
  yaw: number;
  kind: "sofa" | "chair" | "puff" | "stool";
  game?: "truco" | "chess";
};
export const seats = (preset: RoomPreset): Seat[] =>
  preset === "cinema"
    ? [0, 1, 2].flatMap((row) =>
        [-6, -3.6, 3.6, 6].map((x, col) => ({
          id: `cinema-${row}-${col}`,
          x,
          z: row * 3.2 - 2,
          yaw: Math.PI,
          kind: "chair" as const,
        })),
      )
    : (
        [
          { id: "sofa-0", x: -2, z: 2, yaw: Math.PI, kind: "sofa" },
          { id: "sofa-1", x: 0, z: 2, yaw: Math.PI, kind: "sofa" },
          { id: "sofa-2", x: 2, z: 2, yaw: Math.PI, kind: "sofa" },
          { id: "chair-0", x: -8, z: 0, yaw: 0, kind: "chair" },
          { id: "chat-0", x: -10, z: 3, yaw: Math.PI / 2, kind: "chair" },
          { id: "chat-1", x: -8, z: 5, yaw: Math.PI, kind: "chair" },
          { id: "chair-1", x: -6, z: 3, yaw: -Math.PI / 2, kind: "chair" },
          { id: "puff-0", x: -3.7, z: 4.5, yaw: Math.PI, kind: "puff" },
          { id: "puff-1", x: 3.7, z: 4.5, yaw: Math.PI, kind: "puff" },
        ] as Seat[]
      ).concat([
        ...tableSeats("truco"),
        ...tableSeats("chess"),
        ...barStools(),
        ...(preset === "rooftop"
          ? ([
              {
                id: "roof-fire-0",
                x: 5.2,
                z: -4.5,
                yaw: Math.PI / 2,
                kind: "chair",
              },
              {
                id: "roof-fire-1",
                x: 9.2,
                z: -4.5,
                yaw: -Math.PI / 2,
                kind: "chair",
              },
              { id: "roof-fire-2", x: 7.2, z: -6.5, yaw: 0, kind: "chair" },
              {
                id: "roof-fire-3",
                x: 7.2,
                z: -2.5,
                yaw: Math.PI,
                kind: "chair",
              },
            ] as Seat[])
          : []),
      ]);
// Bar counter shared by the Lounge and the Rooftop (west side). Players take a
// drink standing in front of it; the stools are regular reservable seats.
export const BAR = { x: -9.95, z: -6, halfX: 0.4, halfZ: 2.7 };
export const barStools = (): Seat[] =>
  [-7.4, -6, -4.6].map((z, i) => ({
    id: `bar-${i}`,
    x: -9.05,
    z,
    yaw: -Math.PI / 2,
    kind: "stool" as const,
  }));
export function nearBar(preset: RoomPreset, x: number, z: number) {
  return (
    preset !== "cinema" &&
    x > BAR.x + BAR.halfX - 0.2 &&
    x < BAR.x + 3.2 &&
    Math.abs(z - BAR.z) < BAR.halfZ + 0.6
  );
}
// How far behind the seat anchor the hips rest, so backs meet the backrest and
// knees clear the furniture in front.
export const seatBack = (seat: Seat | undefined) =>
  !seat || seat.game
    ? 0.05
    : seat.kind === "sofa"
      ? 0.05
      : seat.kind === "stool"
        ? 0.03
        : seat.kind === "puff"
          ? 0.06
          : 0.2;
// Where the front edge of the upholstery is, ahead of the seat anchor. Knees
// must pass it whatever the height of the person, or shins cross the cushion.
export const seatFront = (seat: Seat | undefined) =>
  !seat || seat.game || seat.kind === "stool"
    ? undefined
    : seat.kind === "sofa"
      ? 0.38
      : seat.kind === "puff"
        ? 0.28
        : 0.33;
export const seatHeight = (seat: Seat | undefined) =>
  !seat
    ? 0.5
    : seat.game
      ? 0.55
      : seat.kind === "stool"
        ? 0.78
        : seat.kind === "puff"
          ? 0.45
          : 0.5;
export const spawnPose = (slot = 0): RoomPose => ({
  x: [0, 1.2, -1.2, 2.4, -2.4, 3.6, -3.6, 4.8, -4.8, 6][slot % 10],
  z: 6,
  yaw: Math.PI,
  seat: null,
  moving: false,
});
// Keep the largest supported hair/headset silhouette (including the soft body
// width) clear of the interior wall faces; these are avatar-center limits.
export const roomBounds = { minX: -12.2, maxX: 12.2, minZ: -10.2, maxZ: 12.3 };
export function walkable(preset: RoomPreset, x: number, z: number) {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(z) ||
    x < roomBounds.minX ||
    x > roomBounds.maxX ||
    z < roomBounds.minZ ||
    z > roomBounds.maxZ
  )
    return false;
  if (Math.abs(x) < 4.6 && z < -9.65) return false;
  if (preset === "rooftop") {
    if (Math.hypot(x - 7.2, z + 4.5) < 1.15) return false;
    for (const [px, pz] of [
      [-5.5, -3],
      [-5.5, 5],
      [5.5, -3],
      [5.5, 5],
      [4.4, 1],
      [4.4, 6.2],
      [9.4, 1],
      [9.4, 6.2],
    ])
      if (Math.hypot(x - px, z - pz) < 0.5) return false;
  }
  if (preset !== "cinema") {
    for (const table of Object.values(GAME_TABLES)) {
      const clearance = table.seats === 4 ? 1.1 : 0.84;
      if (
        Math.abs(x - table.x) < clearance &&
        Math.abs(z - table.z) < clearance
      )
        return false;
    }
    if (Math.abs(x) < 2.1 && Math.abs(z + 0.2) < 1.15) return false;
    if (Math.abs(x) < 3.3 && Math.abs(z - 2) < 1.05) return false;
    if (
      Math.abs(x - POOL.x) < POOL.halfX * POOL.scale + 0.41 &&
      Math.abs(z - POOL.z) < POOL.halfZ * POOL.scale + 0.41
    )
      return false;
    if (Math.hypot(x + 8, z - 2.5) < 1.2) return false;
    if (Math.abs(x + 8) < 3.15 && Math.abs(z - 11.8) < 0.85) return false;
    if (
      Math.abs(x - (POOL.x + 2.25)) < 0.7 &&
      Math.abs(z - (POOL.z - 1.65)) < 0.6
    )
      return false;
    if (
      (Math.abs(x - 7.2) < 1.55 && Math.abs(z + 9.8) < 0.8) ||
      (Math.abs(x + 11) < 1.6 && Math.abs(z + 5) < 0.7)
    )
      return false;
    // Bar counter and the service area behind it.
    if (x < BAR.x + BAR.halfX + 0.36 && Math.abs(z - BAR.z) < BAR.halfZ + 0.3)
      return false;
  }
  if (
    [-11, 11].some(
      (px) =>
        Math.abs(x - px) < 0.95 &&
        (Math.abs(z + 8.1) < 0.95 || Math.abs(z - 8.8) < 0.75),
    )
  )
    return false;
  return !seats(preset).some((s) => {
    const dx = x - s.x,
      dz = z - s.z;
    if (s.kind === "stool") return Math.hypot(dx, dz) < 0.42;
    return (
      Math.abs(dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)) <
        (s.game ? 0.65 : 1) &&
      Math.abs(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) <
        (s.game ? 0.63 : 1.05)
    );
  });
}
export function spatialVoice(
  listener: RoomPose,
  speaker: RoomPose,
  range: number,
  yaw: number,
) {
  const dx = speaker.x - listener.x,
    dz = speaker.z - listener.z;
  const distance = Math.hypot(dx, dz);
  return {
    gain: Math.max(
      0,
      1 - Math.max(0, distance - 1.5) / Math.max(1, range - 1.5),
    ),
    pan: Math.max(
      -1,
      Math.min(
        1,
        (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, distance),
      ),
    ),
  };
}
