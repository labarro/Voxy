// Deterministic pose lab: real rooms, real avatars and real game states driven
// by a controlled clock, rendered as contact sheets (one tile per moment/camera).
import * as T from "three";
import { SocialAvatar } from "../../src/renderer/room3d/avatar";
import { RoomAssets } from "../../src/renderer/room3d/assets";
import { buildEnvironment } from "../../src/renderer/room3d/environment";
import { RoomEnvironment as Studio } from "three/addons/environments/RoomEnvironment.js";
import { TrucoTable } from "../../src/renderer/room3d/TrucoTable";
import { ChessTable } from "../../src/renderer/room3d/ChessTable";
import { PoolTable } from "../../src/renderer/room3d/PoolTable";
import { TrucoGame } from "../../src/shared/truco";
import { ChessGame } from "../../src/shared/chess";
import { cardMotion } from "../../src/shared/cardMotion";
import { chessMotion } from "../../src/shared/chessMotion";
import { tableSeat, tableCamera } from "../../src/shared/gameTables";
import {
  defaultAvatar,
  seatBack,
  seatFront,
  seatHeight,
  seats,
} from "../../src/shared/room3d";
import { newPool } from "../../src/shared/pool";
import { poolStroke } from "../../src/shared/poolMotion";
import type { Avatar3D, RoomPreset } from "../../src/shared/types";

const W = 1500,
  H = 1000;
const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(W, H);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.setClearColor("#222c35");
document.body.append(renderer.domElement);

let now = 1_700_000_000_000;
Date.now = () => now;
const assets = new RoomAssets();
export const LOOKS: Avatar3D[] = [
  { ...defaultAvatar },
  {
    ...defaultAvatar,
    baseBody: "feminine",
    hairStyle: "long",
    color: "#c08877",
    skin: "#8c5b43",
    outfitStyle: "hoodie",
  } as Avatar3D,
  {
    ...defaultAvatar,
    hairStyle: "buzz",
    body: "athletic",
    outfitStyle: "tee",
    color: "#7696ae",
    height: 1.1,
  } as Avatar3D,
  {
    ...defaultAvatar,
    baseBody: "feminine",
    hairStyle: "bun",
    body: "soft",
    outfitStyle: "coat",
    color: "#b0a28b",
    height: 0.9,
  } as Avatar3D,
];
type Cam = [number, number, number, number, number, number, number?];
type World = {
  scene: T.Scene;
  dispose: () => void;
  step?: (dt: number) => void;
};
let env: ReturnType<typeof buildEnvironment> | undefined,
  scene = new T.Scene(),
  preset = "";
const w = window as any;
async function room(next: RoomPreset | "studio") {
  if (preset === next) return;
  env?.dispose();
  scene = new T.Scene();
  env = undefined;
  preset = next;
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new Studio(), 0.04).texture;
  scene.environmentIntensity = next === "rooftop" ? 0.22 : 0.3;
  if (next === "studio") {
    scene.background = new T.Color("#46505c");
    scene.add(new T.HemisphereLight("#f5e9d8", "#4a4458", 1.6));
    const k = new T.DirectionalLight("#ffe9cf", 2.6);
    k.position.set(2, 4, 4);
    scene.add(k);
    const floor = new T.Mesh(
      new T.PlaneGeometry(30, 30),
      new T.MeshStandardMaterial({ color: "#5b646e" }),
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
  } else env = buildEnvironment(scene, next, assets);
}
let cleanup: (() => void)[] = [];
function person(i: number, look?: Partial<Avatar3D>) {
  const a = new SocialAvatar(assets, { ...LOOKS[i % 4], ...look } as Avatar3D);
  scene.add(a.group);
  cleanup.push(() => a.dispose());
  return a;
}
const DT = 1 / 60;
// Runs `step(t)` at 60 Hz and renders tile k when time passes times[k].
function sheet(
  cams: Cam[],
  times: number[],
  step: (dt: number, t: number) => void,
  from = -2.5,
  cols?: number,
) {
  const n = cams.length * times.length,
    c = cols ?? Math.ceil(Math.sqrt(n)),
    rows = Math.ceil(n / c),
    tw = Math.floor(W / c),
    th = Math.floor(H / rows);
  renderer.setScissorTest(false);
  renderer.clear();
  renderer.setScissorTest(true);
  let k = 0;
  const base = now;
  for (let f = 0; k < times.length; f++) {
    const t = from + f * DT;
    now = base + Math.round((t - from) * 1000);
    step(DT, t);
    if (t >= times[k]) {
      scene.updateMatrixWorld(true);
      cams.forEach((cam, j) => {
        const i = k * cams.length + j,
          x = (i % c) * tw,
          y = H - (Math.floor(i / c) + 1) * th;
        const camera = new T.PerspectiveCamera(
          cam[6] ?? 45,
          tw / th,
          0.05,
          130,
        );
        camera.position.set(cam[0], cam[1], cam[2]);
        camera.lookAt(cam[3], cam[4], cam[5]);
        renderer.setViewport(x, y, tw, th);
        renderer.setScissor(x, y, tw - 2, th - 2);
        renderer.render(scene, camera);
      });
      k++;
    }
  }
}
function reset() {
  for (const c of cleanup) c();
  cleanup = [];
}
const tcam = (kind: "truco" | "chess", i: number): Cam => {
  const v = tableCamera(kind, i);
  return [
    v.position.x,
    v.position.y,
    v.position.z,
    v.target.x,
    v.target.y,
    v.target.z,
    55,
  ];
};
w.lab = {
  // Empty room seen from several angles.
  async view(a: { preset: RoomPreset; cams: Cam[] }) {
    await room(a.preset);
    env!.key.castShadow = true;
    renderer.shadowMap.needsUpdate = true;
    sheet(a.cams, [0], () => {}, 0);
    return [];
  },
  async load() {
    await assets.load(() => {});
  },
  async solo(o: any) {
    reset();
    await room(o.preset ?? "studio");
    const people = (o.people ?? [{}]).map((p: any, i: number) => {
      const a = person(p.look ?? i, p.appearance);
      a.group.position.set(p.x ?? 0, 0, p.z ?? 0);
      a.group.rotation.y = p.yaw ?? 0;
      a.setHeld(p.held ?? null);
      return { a, p, at: 0, seat: undefined as any };
    });
    const start = now;
    sheet(
      o.cams,
      o.times,
      (dt, t) => {
        for (const e of people) {
          const p = e.p,
            seat = p.seat
              ? seats(preset as RoomPreset).find((s) => s.id === p.seat)
              : undefined;
          if (seat) {
            e.a.group.position.set(seat.x, 0, seat.z);
            e.a.group.rotation.y = seat.yaw;
          }
          const moving = !!p.speed && t < (p.stop ?? 99);
          if (moving) {
            e.a.group.position.x += Math.sin(p.yaw ?? 0) * p.speed * dt;
            e.a.group.position.z += Math.cos(p.yaw ?? 0) * p.speed * dt;
          }
          e.a.setSpeaking(!!p.speaking);
          const seated =
            (!!seat || !!p.sit) &&
            t >= (p.sitAt ?? -99) &&
            t < (p.standAt ?? 99);
          e.a.update(
            dt,
            moving,
            seated,
            seat ? seatHeight(seat) : 0.5,
            {
              x: 0,
              z: 0,
              yaw: 0,
              seat: null,
              moving,
              held: p.held,
              emote: t >= 0 ? p.emote : "none",
              emoteAt: start + 2500,
            } as any,
            true,
            undefined,
            !!p.cue,
            undefined,
            seatBack(seat),
            seatFront(seat),
          );
        }
      },
      o.from ?? -2.5,
      o.cols,
    );
    return people.map((e: any) => e.a.handErrors);
  },
  async chess(o: any) {
    reset();
    await room(o.preset ?? "lounge");
    const g = new ChessGame(o.fen);
    g.join("p0", 0, 0);
    g.join("p1", 0, 1);
    const table = new ChessTable(scene);
    table.setSign(false);
    cleanup.push(() => table.dispose());
    const people = [0, 1].map((i) => {
      const a = person(o.looks?.[i] ?? i),
        s = tableSeat("chess", i);
      a.group.position.set(s.x, 0, s.z);
      a.group.rotation.y = s.yaw;
      return a;
    });
    const errors: number[][] = [];
    let moved = false;
    sheet(
      (o.cams ?? [0, 1]).map((c: any) =>
        typeof c === "number" ? tcam("chess", c) : c,
      ),
      o.times,
      (dt, t) => {
        if (!moved && t >= 0 && o.move) {
          moved = true;
          g.act(
            "p" + (o.actor ?? 0),
            { type: "move", from: o.move[0], to: o.move[1] },
            g.revision,
            10_000,
          );
        }
        const s = g.view("p0"),
          clock = 10_000 + t * 1000;
        people.forEach((a, i) =>
          a.update(
            dt,
            false,
            true,
            0.55,
            undefined,
            false,
            undefined,
            false,
            chessMotion(s, i, clock) as any,
          ),
        );
        table.update(s, clock);
        errors.push(people.flatMap((a) => [...a.handErrors]));
      },
      -2.5,
      o.cols,
    );
    return {
      max: errors
        .slice(150)
        .map((e) => Math.max(...e))
        .sort((a, b) => b - a)[0],
    };
  },
  async truco(o: any) {
    reset();
    await room(o.preset ?? "lounge");
    const g = new TrucoGame((n) => Math.floor(n * 0.37));
    for (let i = 0; i < 4; i++) g.join("p" + i, 0, i);
    if (o.phase !== "deal") g.advance(4000);
    const table = new TrucoTable(scene);
    table.setSign(false);
    cleanup.push(() => table.dispose());
    const people = [0, 1, 2, 3].map((i) => {
      const a = person(i),
        s = tableSeat("truco", i);
      a.group.position.set(s.x, 0, s.z);
      a.group.rotation.y = s.yaw;
      return a;
    });
    let done = 0;
    const plays = o.plays ?? 1;
    sheet(
      (o.cams ?? [0]).map((c: any) =>
        typeof c === "number" ? tcam("truco", c) : c,
      ),
      o.times,
      (dt, t) => {
        const clock = (o.phase === "deal" ? 0 : 6000) + t * 1000;
        while (o.phase !== "deal" && done < plays && t >= done * 0.9) {
          const v = g.view("p0");
          g.act(
            v.players[v.turn]!,
            o.raise ? { type: "raise" } : { type: "play", index: 0 },
            g.revision,
            clock,
          );
          done++;
          if (o.raise) break;
        }
        const s = g.view("p" + (o.self ?? 0));
        people.forEach((a, i) =>
          a.update(
            dt,
            false,
            true,
            0.55,
            undefined,
            false,
            undefined,
            false,
            cardMotion(s, i, clock) as any,
          ),
        );
        table.update(s, "p" + (o.self ?? 0), clock, (i: number, h: number) =>
          people[i].handWorld(h),
        );
      },
      -2.5,
      o.cols,
    );
    return people.map((a) => a.handErrors);
  },
  async pool(o: any) {
    reset();
    await room(o.preset ?? "lounge");
    const table = new PoolTable(scene, env!.colliders);
    cleanup.push(() => table.dispose());
    const s: any = newPool();
    s.phase = "aiming";
    s.players = ["p0", "p1"];
    if (o.ball) Object.assign(s.balls[0], o.ball);
    const a = person(o.look ?? 0);
    const aim = { actor: "p0", angle: o.angle ?? 0, power: 0.7 };
    let last: any;
    sheet(
      o.cams,
      o.times,
      (dt, t) => {
        const state = {
          ...s,
          clock: 10 + t,
          aim,
          shot:
            t >= 0
              ? {
                  ...aim,
                  started: 10,
                  x: s.balls[0].x,
                  z: s.balls[0].z,
                  sequence: 1,
                }
              : undefined,
        };
        const st = poolStroke(state, LOOKS[o.look ?? 0]);
        a.group.position.set(st.stance.x, 0, st.stance.z);
        a.group.rotation.y = st.stance.yaw;
        a.update(dt, false, false, 0.5, undefined, false, st, true);
        table.update({ ...s, clock: 10 + t }, dt, ["Ana", "Bruno"], aim.angle);
        last = { errors: [...a.handErrors], stance: st.stance };
      },
      -2.5,
      o.cols,
    );
    return last;
  },
};
w.ready = true;
