import * as T from "three";
import type { Avatar3D, RoomPose } from "../../shared/types";
import { RoomAssets } from "./assets";
import { Resources } from "./resources";
import { playingCue } from "./PlayingCue";
import type { poolStroke } from "../../shared/poolMotion";
import {
  AVATAR_SCALE,
  bindInverses,
  cloneRig,
  kit,
  type ClipName,
  type Prepared,
} from "./avatarKit";
import {
  accessoryParts,
  baseFor,
  brows,
  eyes,
  facialHair,
  fabricBump,
  garments,
  hairParts,
  mouth,
  mouthMap,
  variant,
  type Part,
} from "./avatarParts";
import { boneIK } from "./boneIK";
import { HandRig, type Grip } from "./handRig";
import type { HandGoal, TableMotion } from "../../shared/tableMotion";

export type HeldDrink = "can" | "bottle" | "mug";

// A hand placement in world space: the chosen contact point lands on `at` with
// the fingers along `finger` and the palm facing `palm`.
type HandTarget = {
  at: T.Vector3;
  finger: T.Vector3;
  palm: T.Vector3;
  // Contact offset from the palm centre, in metres: [fingers, palm, thumb].
  offset?: [number, number, number];
  pinch?: number;
  pole?: T.Vector3;
};
const SEATED_NECK = { up: 0.42, down: 0.78, side: 0.95 };

// Skinned avatar built from the shared CC0 body rig (see avatarKit.ts). The
// public surface matches the previous procedural avatar so scene, preview and
// games keep working: +Z front, feet at y=0, hands index 0 = right, 1 = left.
export class SocialAvatar {
  readonly group = new T.Group();
  readonly handErrors = [0, 0];
  poolAligned = false;
  private r = new Resources();
  private body = new T.Group();
  private rig: T.Object3D;
  private bones = new Map<string, T.Bone>();
  private skeleton: T.Skeleton;
  private mixer: T.AnimationMixer;
  private actions = new Map<string, T.AnimationAction>();
  private current?: T.AnimationAction;
  private currentName = "";
  private p: Prepared;
  private appearance: Avatar3D;
  private scale: number;
  private handFrames: T.Object3D[] = [];
  private poolCue: T.Group;
  private cigarette = new T.Group();
  private smoke: T.Sprite[] = [];
  private drinks = new Map<HeldDrink, T.Group>();
  private held: HeldDrink | null = null;
  private time = 0;
  private seated = 0;
  private floor = 0;
  private lean = 0;
  private hands!: [HandRig, HandRig];
  // The mixer only writes bones whose sampled value changed, so procedural
  // rotations must never survive into the next frame: the clean clip pose is
  // restored before sampling and corrections are applied on top of it.
  private clean: { q: T.Quaternion; p: T.Vector3 }[] = [];
  private posed: T.Quaternion[] = [];
  private from: T.Quaternion[] = [];
  private fromBody = new T.Vector3();
  private posedBody = new T.Vector3();
  private blend = 1;
  private blendTime = 0.3;
  private stateKey = "";
  private stand = 1;
  private hang = 1;
  private gaze = new T.Vector2();
  private gazeTarget?: T.Vector3;
  private glance = new T.Vector2();
  private glanceAt = 0;
  private seed = Math.random() * 100;
  private drinkWeight = 0;
  private animation = "idle";
  private speaking = false;
  private talk = 0;
  private talkTarget = 0;
  private talkAt = 0;
  private blinkAt = 2;
  private speed = 0;
  private lastPosition = new T.Vector3();
  private hasLast = false;
  private emoteWeight = 0;
  private mouthMarker = new T.Object3D();
  constructor(_assets: RoomAssets, a: Avatar3D) {
    this.appearance = a;
    const k = kit();
    this.p = variant(k.bases[baseFor(a)], a.body);
    const p = this.p;
    const { root, bones } = cloneRig(p);
    this.rig = root;
    for (const b of bones) {
      this.bones.set(b.name, b);
      b.userData.restQ = b.quaternion.clone();
    }
    this.skeleton = new T.Skeleton(bones, bindInverses(p, bones));
    this.scale = AVATAR_SCALE * (a.height ?? 1);
    this.group.add(this.body);
    this.body.add(root);
    this.body.scale.setScalar(this.scale);
    // Slightly larger head reads friendlier at social-room distances.
    const head = this.bone("Head");
    const shape =
      a.headShape === "oval"
        ? [0.97, 1.05, 1]
        : a.headShape === "square"
          ? [1.05, 0.98, 1.03]
          : [1.01, 1, 1.01];
    head.scale.set(shape[0] * 1.12, shape[1] * 1.12, shape[2] * 1.12);
    const eyeScale =
      a.eyes === "sleepy"
        ? [1, 0.84]
        : a.eyes === "almond"
          ? [1, 0.93]
          : [1, 1];
    for (const n of ["voxy_eye_l", "voxy_eye_r"]) {
      const b = this.bone(n);
      b.userData.rest = new T.Vector2(eyeScale[0], eyeScale[1]);
    }
    root.updateMatrixWorld(true);
    head.add(this.mouthMarker);
    this.mouthMarker.position.copy(
      head.worldToLocal(
        p.mouth
          .clone()
          .add(new T.Vector3(0, 0, 0.004))
          .multiplyScalar(this.scale),
      ),
    );
    const dressed = garments(p, a);
    this.skinned(dressed.body, this.skinMaterial());
    this.skinned(eyes(p), (p.eyes.material as T.Material).clone());
    for (const part of [
      ...dressed.parts,
      ...hairParts(p, a),
      ...facialHair(p, a),
      brows(p, a),
      ...accessoryParts(p, a),
    ])
      this.skinned(part.geometry, this.material(part));
    const mouthMat = this.r.keep(
      new T.MeshStandardMaterial({
        map: mouthMap(),
        roughness: 0.6,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.skinned(mouth(p, a.face), mouthMat).castShadow = false;
    // Hand frames: world-aligned at rest, origin in the palm.
    this.hands = [new HandRig(this.bones, "r"), new HandRig(this.bones, "l")];
    for (const rig of this.hands) {
      const hand = this.bone(`hand_${rig.side}`);
      const frame = new T.Object3D();
      hand.add(frame);
      frame.quaternion.copy(
        hand.getWorldQuaternion(new T.Quaternion()).invert(),
      );
      frame.position.copy(rig.centre);
      this.handFrames.push(frame);
    }
    this.mixer = new T.AnimationMixer(root);
    for (const [name, clip] of p.clips) {
      const action = this.mixer.clipAction(clip);
      if (name === "Sitting_Enter" || name === "Sitting_Exit") {
        action.setLoop(T.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      this.actions.set(name, action);
    }
    this.clean = bones.map((b) => ({
      q: b.quaternion.clone(),
      p: b.position.clone(),
    }));
    this.posed = bones.map((b) => b.quaternion.clone());
    this.from = bones.map((b) => b.quaternion.clone());
    this.fade("Idle_Loop", 0);
    this.mixer.update(Math.random() * 2);
    // Held props live in the right hand frame (index 0).
    this.poolCue = playingCue(this.r, this.handFrames[0]);
    this.poolCue.visible = false;
    this.buildCigarette();
    for (const kind of ["can", "bottle", "mug"] as HeldDrink[]) {
      const g = this.buildDrink(kind);
      g.visible = false;
      this.group.add(g);
      this.drinks.set(kind, g);
    }
    this.group.traverse((o) => {
      if ((o as T.Mesh).isMesh) {
        o.castShadow = o.castShadow !== false;
        o.receiveShadow = true;
        o.frustumCulled = false;
      }
    });
  }
  private bone(name: string) {
    const b = this.bones.get(name);
    if (!b) throw Error(`Osso ausente: ${name}`);
    return b;
  }
  private skinned(geometry: T.BufferGeometry, material: T.Material) {
    const mesh = new T.SkinnedMesh(geometry, material);
    mesh.bind(this.skeleton, this.p.body.bindMatrix.clone());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.rig.add(mesh);
    return mesh;
  }
  private skinMaterial() {
    const source = this.p.body.material as T.MeshStandardMaterial;
    const mat = this.r.keep(source.clone());
    const target = new T.Color(this.appearance.skin);
    const ref = this.p.skinRef;
    mat.color.setRGB(
      target.r / Math.max(0.05, ref.r),
      target.g / Math.max(0.05, ref.g),
      target.b / Math.max(0.05, ref.b),
    );
    mat.roughness = 0.62;
    mat.metalness = 0;
    mat.roughnessMap = null;
    // Gentle subsurface-like warmth: lift the shadowed side a little.
    mat.emissive = target.clone().multiplyScalar(0.04);
    return mat;
  }
  private material(part: Part) {
    const k = kit();
    const mat = this.r.keep(
      new T.MeshStandardMaterial({
        color: part.color,
        roughness: part.roughness,
        metalness: part.metalness ?? 0,
        vertexColors: !!part.geometry.getAttribute("color"),
        side:
          part.kind === "cloth" || part.kind === "hair"
            ? T.DoubleSide
            : T.FrontSide,
        transparent: (part.opacity ?? 1) < 1,
        opacity: part.opacity ?? 1,
      }),
    );
    if (part.kind === "cloth") {
      mat.bumpMap = fabricBump();
      mat.bumpScale = 0.25;
    }
    if (part.kind === "hair" || part.kind === "brow") {
      const source =
        part.map === "hair2"
          ? k.hairMaterial
          : (k.hair.get("Hair_SimpleParted")!.mesh
              .material as T.MeshStandardMaterial);
      mat.map = source.map;
      mat.normalMap = source.normalMap;
      // Source textures are light grey; scale so the chosen colour reads true.
      mat.color.multiplyScalar(1.45);
      mat.roughness = 0.55;
      if (part.kind === "brow") mat.color.multiplyScalar(0.85);
    }
    if (part.kind === "lens") {
      mat.transparent = true;
      mat.opacity = 0.82;
      mat.envMapIntensity = 1.5;
    }
    return mat;
  }
  private buildCigarette() {
    const g = this.cigarette;
    const paper = this.r.cylinder(g, 0, 0, 0, 0.0045, 0.0045, 0.075, "#ece6da");
    paper.rotation.x = Math.PI / 2;
    const filter = this.r.cylinder(
      g,
      0,
      0,
      -0.03,
      0.0047,
      0.0047,
      0.022,
      "#c48f52",
    );
    filter.rotation.x = Math.PI / 2;
    const ember = this.r.cylinder(
      g,
      0,
      0,
      0.039,
      0.0045,
      0.0045,
      0.005,
      "#ff7a3c",
    );
    ember.rotation.x = Math.PI / 2;
    (ember.material as T.MeshStandardMaterial).emissive = new T.Color(
      "#ff5a1c",
    );
    // Between the index and middle fingers, pointing out of the back of the hand.
    const rig = this.hands[0];
    g.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      rig.palm
        .clone()
        .multiplyScalar(-1)
        .addScaledVector(rig.finger, 0.5)
        .normalize(),
    );
    g.position
      .copy(rig.finger)
      .multiplyScalar(0.085)
      .addScaledVector(rig.thumb, 0.012)
      .addScaledVector(rig.palm, 0.006);
    g.visible = false;
    this.handFrames[0].add(g);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d")!,
      gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, "rgba(230,225,215,.65)");
    gradient.addColorStop(0.4, "rgba(215,212,207,.3)");
    gradient.addColorStop(1, "rgba(215,212,207,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
    const map = this.r.keep(new T.CanvasTexture(canvas));
    for (let i = 0; i < 5; i++) {
      const puff = new T.Sprite(
        this.r.keep(
          new T.SpriteMaterial({
            map,
            transparent: true,
            opacity: 0.2,
            depthWrite: false,
          }),
        ),
      );
      puff.visible = false;
      this.group.add(puff);
      this.smoke.push(puff);
    }
  }
  // Generic, unbranded containers sized for the hand (metres, unscaled).
  private buildDrink(kind: HeldDrink) {
    const g = new T.Group();
    g.name = `drink-${kind}`;
    const r = this.r;
    const glass = r.keep(
      new T.MeshStandardMaterial({
        color: kind === "bottle" ? "#3f6b3a" : "#e8f0f2",
        roughness: 0.08,
        metalness: 0,
        transparent: true,
        opacity: kind === "bottle" ? 0.88 : 0.32,
      }),
    );
    const beer = r.keep(
      new T.MeshStandardMaterial({
        color: "#e3a43a",
        roughness: 0.3,
        emissive: new T.Color("#5a3307"),
        emissiveIntensity: 0.4,
      }),
    );
    const foam = r.material("#f6efe0", 0.9);
    const lathe = (points: number[][], material: T.Material, y = 0) => {
      const mesh = new T.Mesh(
        r.keep(
          new T.LatheGeometry(
            points.map(([x, h]) => new T.Vector2(x, h)),
            28,
          ),
        ),
        material,
      );
      mesh.position.y = y;
      mesh.castShadow = true;
      g.add(mesh);
      return mesh;
    };
    if (kind === "can") {
      const metal = r.material("#c9ccd1", 0.28, 0.9);
      // Printed wall between a tapered base and neck, then rim, lid and tab.
      const wall = new T.Mesh(
        r.keep(new T.CylinderGeometry(0.03, 0.03, 0.094, 28, 1, true)),
        r.keep(
          new T.MeshStandardMaterial({
            map: r.keep(this.canTexture()),
            roughness: 0.34,
            metalness: 0.6,
          }),
        ),
      );
      wall.castShadow = true;
      g.add(wall);
      lathe(
        [
          [0, -0.055],
          [0.022, -0.055],
          [0.025, -0.058],
          [0.03, -0.047],
        ],
        metal,
      );
      lathe(
        [
          [0.03, 0.047],
          [0.0255, 0.057],
          [0.0262, 0.0605],
          [0.0245, 0.0605],
          [0.0238, 0.057],
          [0, 0.057],
        ],
        metal,
      );
      const mouth = new T.Mesh(
        r.keep(new T.CircleGeometry(0.0075, 16)),
        r.material("#15171b", 0.9),
      );
      mouth.rotation.x = -Math.PI / 2;
      mouth.scale.x = 1.25;
      mouth.position.set(0, 0.0574, -0.0135);
      g.add(mouth);
      const tab = new T.Mesh(
        r.keep(new T.TorusGeometry(0.0055, 0.0014, 6, 16)),
        metal,
      );
      tab.rotation.x = Math.PI / 2;
      tab.scale.y = 1.5;
      tab.position.set(0, 0.0588, 0.004);
      g.add(tab);
    } else if (kind === "bottle") {
      lathe(
        [
          [0.0275, 0.006],
          [0.0285, 0.112],
          [0, 0.112],
        ],
        beer,
        -0.09,
      );
      lathe(
        [
          [0, 0.004],
          [0.024, 0],
          [0.029, 0.002],
          [0.031, 0.008],
          [0.031, 0.116],
          [0.028, 0.135],
          [0.018, 0.158],
          [0.0125, 0.175],
          [0.0118, 0.208],
          [0.0142, 0.21],
          [0.0142, 0.216],
          [0.012, 0.222],
          [0.0095, 0.222],
          [0.0095, 0.17],
        ],
        glass,
        -0.09,
      );
      const label = new T.Mesh(
        r.keep(new T.CylinderGeometry(0.0314, 0.0314, 0.058, 28, 1, true)),
        r.keep(
          new T.MeshStandardMaterial({
            map: r.keep(this.labelTexture()),
            roughness: 0.75,
          }),
        ),
      );
      label.position.y = -0.03;
      g.add(label);
    } else {
      // Thick-walled mug with a heavy base.
      lathe(
        [
          [0, -0.065],
          [0.037, -0.065],
          [0.041, -0.061],
          [0.042, -0.05],
          [0.0425, 0.062],
          [0.0415, 0.065],
          [0.0395, 0.063],
          [0.0375, -0.046],
          [0, -0.05],
        ],
        glass,
      );
      lathe(
        [
          [0, -0.047],
          [0.0365, -0.044],
          [0.0385, 0.036],
          [0, 0.036],
        ],
        beer,
      );
      lathe(
        [
          [0.0385, 0.036],
          [0.0392, 0.056],
          [0.034, 0.064],
          [0.018, 0.067],
          [0, 0.066],
        ],
        foam,
      );
      const handle = new T.Mesh(
        r.keep(
          new T.TubeGeometry(
            new T.CatmullRomCurve3([
              new T.Vector3(0.04, 0.043, 0),
              new T.Vector3(0.066, 0.041, 0),
              new T.Vector3(0.078, 0.018, 0),
              new T.Vector3(0.076, -0.016, 0),
              new T.Vector3(0.062, -0.038, 0),
              new T.Vector3(0.04, -0.041, 0),
            ]),
            22,
            0.0068,
            10,
          ),
        ),
        glass,
      );
      handle.castShadow = true;
      g.add(handle);
    }
    return g;
  }
  private labelTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 96;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#efe3c4";
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#2f5a63";
    ctx.fillRect(0, 6, 256, 5);
    ctx.fillRect(0, 85, 256, 5);
    ctx.textAlign = "center";
    ctx.font = "700 26px system-ui";
    for (const x of [64, 192]) {
      ctx.fillText("VOXY", x, 52);
      ctx.fillRect(x - 26, 62, 52, 3);
    }
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  private canTexture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, "#c9d2d6");
    g.addColorStop(0.5, "#f2f4f5");
    g.addColorStop(1, "#b8c1c6");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = "#7c72df";
    ctx.fillRect(0, 18, 128, 26);
    ctx.fillStyle = "#f6f1ff";
    ctx.font = "700 15px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("VOXY", 64, 37);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  play(name: string) {
    this.animation = name;
  }
  setSpeaking(value: boolean) {
    this.speaking = value;
  }
  setHeld(kind: HeldDrink | null | undefined) {
    this.held = kind ?? null;
  }
  // Point the person is paying attention to (someone talking, the TV...).
  // Repeatable pose for pictures: no random phase, glances or blinks.
  freeze() {
    this.seed = 0;
    this.glanceAt = Infinity;
    this.blinkAt = Infinity;
    this.mixer.setTime(0);
  }
  setGaze(target?: T.Vector3) {
    this.gazeTarget = target;
  }
  handWorld(index: number) {
    const frame = this.handFrames[index] ?? this.handFrames[0];
    frame.updateWorldMatrix(true, false);
    return frame.getWorldPosition(new T.Vector3());
  }
  // Point avatar space (unscaled metres, +Z front) → world.
  private local(x: number, y: number, z: number) {
    return this.group.localToWorld(new T.Vector3(x, y, z));
  }
  private dir(x: number, y: number, z: number) {
    return new T.Vector3(x, y, z).applyQuaternion(this.facing);
  }
  private facing = new T.Quaternion();
  private fade(name: ClipName | string, duration = 0.3, timeScale = 1) {
    const next = this.actions.get(name) ?? this.actions.get("Idle_Loop")!;
    next.timeScale = timeScale;
    if (this.current === next) return;
    next.reset().setEffectiveWeight(1).play();
    if (this.current && duration > 0)
      this.current.crossFadeTo(next, duration, false);
    else this.current?.stop();
    this.current = next;
    this.currentName = name;
  }
  private rotateWorld(bone: T.Object3D, axis: T.Vector3, angle: number) {
    if (Math.abs(angle) < 1e-5) return;
    const parent = bone.parent!;
    const pq = parent.getWorldQuaternion(new T.Quaternion());
    const wq = bone.getWorldQuaternion(new T.Quaternion());
    const rot = new T.Quaternion().setFromAxisAngle(axis, angle);
    bone.quaternion.copy(pq.invert().multiply(rot).multiply(wq));
    bone.updateMatrixWorld(true);
  }
  update(
    dt: number,
    moving: boolean,
    seated: boolean,
    seatHeight = 0.52,
    pose?: RoomPose,
    showSmoke = true,
    poolRig?: ReturnType<typeof poolStroke>,
    carryCue = false,
    table?: TableMotion,
    seatBack = 0.04,
    seatFront?: number,
  ) {
    this.time += dt;
    const alpha = 1 - Math.exp(-dt * 10);
    const now = Date.now();
    const raw = pose?.emote && pose.emote !== "none" ? pose.emote : undefined;
    const limit = raw === "smoke" ? 120000 : raw === "drink" ? 4200 : 6000;
    const active = raw && (!pose?.emoteAt || now - pose.emoteAt < limit);
    const emote = active
      ? raw
      : this.animation === "idle" ||
          this.animation === "walk" ||
          this.animation === "sit"
        ? undefined
        : this.animation;
    const t =
      active && pose?.emoteAt
        ? Math.max(0, (now - pose.emoteAt) / 1000)
        : this.time;
    const preview = this.animation;
    moving = moving || preview === "walk";
    seated = seated || preview === "sit";
    // Ground speed from the group's motion (works for remote interpolation).
    this.group.updateWorldMatrix(true, false);
    const position = this.group.getWorldPosition(new T.Vector3());
    if (this.hasLast && dt > 0) {
      const v =
        Math.hypot(
          position.x - this.lastPosition.x,
          position.z - this.lastPosition.z,
        ) / dt;
      this.speed = T.MathUtils.lerp(
        this.speed,
        Math.min(v, 8),
        1 - Math.exp(-dt * 8),
      );
    }
    this.lastPosition.copy(position);
    this.hasLast = true;
    const speed =
      preview === "walk" ? this.p.speeds.walk * this.scale : this.speed;
    const floorSit =
      emote === "sitfloor" && !moving && !seated && !poolRig && !table;
    // Sitting down takes a moment; the hips travel with the clip crossfade.
    const settle = 1 - Math.exp(-dt * 6);
    this.seated = T.MathUtils.lerp(this.seated, seated ? 1 : 0, settle);
    this.floor = T.MathUtils.lerp(this.floor, floorSit ? 1 : 0, settle);
    // Any change of activity eases out of the pose currently on screen.
    const drink = !poolRig && !table ? this.held : null;
    const key = [
      table ? "table" : poolRig ? "pool" : seated ? "seat" : floorSit,
      emote,
      drink,
      carryCue && !poolRig,
      moving,
    ].join();
    if (key !== this.stateKey) {
      if (this.stateKey) {
        this.posed.forEach((q, i) => this.from[i].copy(q));
        this.fromBody.copy(this.posedBody);
        this.blend = 0;
        this.blendTime = seated || table || floorSit ? 0.42 : 0.28;
      }
      this.stateKey = key;
    }
    // ----- base clip
    const walkSpeed = this.p.speeds.walk * this.scale,
      jogSpeed = this.p.speeds.jog * this.scale;
    if (seated || table || floorSit)
      this.fade(
        this.speaking ? "Sitting_Talking_Loop" : "Sitting_Idle_Loop",
        0.4,
      );
    else if (moving && speed > 0.15) {
      if (speed > (walkSpeed + jogSpeed) / 2)
        this.fade(
          "Jog_Fwd_Loop",
          0.25,
          T.MathUtils.clamp(speed / jogSpeed, 0.7, 1.4),
        );
      else
        this.fade(
          "Walk_Loop",
          0.25,
          T.MathUtils.clamp(speed / walkSpeed, 0.6, 1.6),
        );
    } else if (poolRig) this.fade("Idle_Loop", 0.3);
    else if (emote === "dance") this.fade("Dance_Loop", 0.35);
    else if (emote === "celebrate") this.fade("Jump_Loop", 0.3);
    else if (emote === "laugh" || this.speaking)
      this.fade("Idle_Talking_Loop", 0.45);
    else this.fade("Idle_Loop", 0.45);
    if (this.current && this.currentName.startsWith("Walk"))
      this.current.timeScale = T.MathUtils.clamp(speed / walkSpeed, 0.6, 1.6);
    if (this.current && this.currentName.startsWith("Jog"))
      this.current.timeScale = T.MathUtils.clamp(speed / jogSpeed, 0.7, 1.4);
    this.skeleton.bones.forEach((b, i) => {
      b.quaternion.copy(this.clean[i].q);
      b.position.copy(this.clean[i].p);
    });
    this.mixer.update(dt);
    this.skeleton.bones.forEach((b, i) => {
      this.clean[i].q.copy(b.quaternion);
      this.clean[i].p.copy(b.position);
    });
    // ----- placement
    const h = this.scale / AVATAR_SCALE,
      still = !seated && !moving && !floorSit,
      dancing = emote === "dance" || emote === "celebrate",
      style = this.appearance.idle ?? "relaxed",
      wave = this.time + this.seed;
    const ease = (from: number, to: number, rate: number) =>
      T.MathUtils.lerp(from, to, 1 - Math.exp(-dt * rate));
    this.stand = ease(this.stand, still && !dancing ? 1 : 0, 9);
    this.hang = ease(
      this.hang,
      still && !dancing && !this.speaking && emote !== "laugh" ? 1 : 0,
      7,
    );
    const sitHeight = this.p.sitHeight * this.scale;
    const sway =
      style === "lively" ? 0.022 : style === "confident" ? 0.008 : 0.013;
    this.body.position.set(
      Math.sin(wave * (style === "lively" ? 0.9 : 0.55)) * sway * this.stand,
      this.seated * (seatHeight - sitHeight) +
        this.floor * (0.02 - sitHeight) -
        (poolRig ? 0.07 : 0),
      this.seated *
        (Math.max(
          -seatBack,
          seatFront === undefined
            ? -Infinity
            : seatFront + 0.07 - this.p.sitReach * this.scale,
        ) -
          this.p.sitBack * this.scale),
    );
    if (style === "lively" && !poolRig)
      this.body.position.y -=
        Math.abs(Math.sin(wave * 1.8)) * 0.012 * this.stand;
    this.group.getWorldQuaternion(this.facing);
    this.rig.updateMatrixWorld(true);
    // ----- feet: planted before the torso moves, solved after it
    const feet = this.footTargets(poolRig, seatHeight, h, seatFront);
    // ----- torso
    const breathing = Math.sin(wave * 1.35) * 0.008;
    this.lean = ease(this.lean, poolRig ? 1.08 : table ? 0.08 : 0, 9);
    this.hinge(this.lean, !!poolRig);
    this.rotateWorld(
      this.bone("spine_02"),
      this.dir(1, 0, 0),
      breathing - (style === "confident" ? 0.07 * this.stand : 0),
    );

    // ----- hands: fingers first, because contact points depend on them
    this.cigarette.visible =
      emote === "smoke" && showSmoke && !poolRig && !table;
    for (const [kind, g] of this.drinks) g.visible = drink === kind;
    this.drinkWeight = ease(this.drinkWeight, drink ? 1 : 0, 9);
    this.poolCue.visible = !!poolRig || carryCue;
    this.poolAligned = false;
    const grips = this.grips(emote, drink, poolRig, carryCue && !seated, table);
    this.hands.forEach((rig, i) => rig.apply(grips[i], 1 - Math.exp(-dt * 14)));
    this.rig.updateMatrixWorld(true);
    let targets: [HandTarget, HandTarget] | undefined;
    if (table) {
      this.tableTorso(table);
      targets = [
        this.goalTarget(0, table.right),
        this.goalTarget(1, table.left),
      ];
    } else if (poolRig) {
      targets = this.cueTargets(poolRig);
      const g = poolRig.stance.gripHand;
      this.reachFor([
        [g, targets[g].at],
        [(1 - g) as 0 | 1, targets[1 - g].at],
      ]);
    }
    if (!poolRig && !table) this.poolShift.multiplyScalar(0.8);
    this.legs(feet);
    // ----- head
    const sip = drink && emote === "drink" ? sipAmount(t) : 0;
    this.look(
      dt,
      table
        ? new T.Vector3(table.look.x, table.look.y, table.look.z)
        : poolRig
          ? new T.Vector3(
              poolRig.origin.x + poolRig.d.x * 1.1,
              poolRig.origin.y,
              poolRig.origin.z + poolRig.d.z * 1.1,
            )
          : this.gazeTarget,
      dancing ? 0 : moving ? 0.55 : 0.9,
      sip * 0.24,
      table ? table.active === undefined : false,
    );
    this.rig.updateMatrixWorld(true);
    // ----- arms
    if (targets) {
      const placed = targets.map((target, i) =>
        this.reach(i as 0 | 1, target, 1),
      );
      placed.forEach((p, i) => (this.handErrors[i] = p.error));
      if (poolRig) {
        this.poolAligned = this.handErrors.every((e) => e < 0.035);
        this.placeCue(poolRig, placed[poolRig.stance.gripHand].frame);
      }
    } else {
      this.handErrors.fill(0);
      if (this.hang > 0.01) this.hangArms(style, wave);
      if (!moving || drink || carryCue) this.emoteArms(emote, t, seated);
      if (carryCue && !seated && !drink) this.carryCue(moving);
      if (drink) this.holdDrink(drink, emote, t, seated, sip);
    }
    // ----- transition out of the previous activity
    const pelvis = this.body.position;
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / this.blendTime);
      const k = smooth(this.blend);
      this.skeleton.bones.forEach((b, i) =>
        b.quaternion.slerp(this.from[i], 1 - k),
      );
      pelvis.lerp(this.fromBody, 1 - k);
      this.keepAboveFloor();
    }
    this.skeleton.bones.forEach((b, i) => this.posed[i].copy(b.quaternion));
    this.posedBody.copy(pelvis);
    // ----- face
    this.updateFace(dt, emote, t);
    this.rig.updateMatrixWorld(true);
    this.updateSmoke(t);
  }
  // Bend at the hips and spread the rest along the spine (radians, forward).
  private hinge(angle: number, deep = false) {
    if (Math.abs(angle) < 0.002) return;
    const right = this.dir(1, 0, 0),
      share = deep ? [0.46, 0.22, 0.2, 0.12] : [0.4, 0.26, 0.22, 0.12];
    ["pelvis", "spine_01", "spine_02", "spine_03"].forEach((name, i) =>
      this.rotateWorld(this.bone(name), right, angle * share[i]),
    );
  }
  private footTargets(
    poolRig: ReturnType<typeof poolStroke> | undefined,
    seatHeight: number,
    h: number,
    seatFront = -1,
  ) {
    const ankle = this.p.rest.get("foot_l")!.y * this.scale,
      style = this.appearance.idle;
    return (["r", "l"] as const).map((s, i) => {
      const foot = this.bone(`foot_${s}`),
        sign = i === 0 ? -1 : 1,
        at = this.group.worldToLocal(foot.getWorldPosition(new T.Vector3())),
        rotation = foot.getWorldQuaternion(new T.Quaternion());
      let weight = 0;
      if (poolRig) {
        const ahead = poolRig.stance.gripHand !== i;
        at.set(sign * 0.17 * h, ankle, ahead ? 0.17 : -0.2);
        weight = 1;
      } else {
        const width = style === "confident" ? 0.15 : 0.1;
        at.x = T.MathUtils.lerp(at.x, sign * width * h, 0.85 * this.stand);
        at.z = T.MathUtils.lerp(
          at.z,
          sign * (style === "confident" ? 0 : 0.035),
          0.8 * this.stand,
        );
        // Seated: soles on the floor, or on the ring of a bar stool.
        const stool = seatHeight > 0.7,
          k = this.seated;
        at.x = T.MathUtils.lerp(at.x, sign * (stool ? 0.09 : 0.13) * h, k);
        at.y = T.MathUtils.lerp(at.y, ankle + (stool ? 0.27 : 0), k);
        at.z = T.MathUtils.lerp(
          at.z,
          stool ? 0.24 : Math.max(seatFront + 0.08, Math.min(at.z, 0.36 * h)),
          k,
        );
        // On the floor: knees up, soles planted ahead of the hips.
        const down = this.floor;
        at.x = T.MathUtils.lerp(at.x, sign * 0.15 * h, down);
        at.y = T.MathUtils.lerp(at.y, ankle, down);
        at.z = T.MathUtils.lerp(at.z, (i === 0 ? 0.52 : 0.44) * h, down);
        weight = Math.max(this.stand, this.seated, down);
        const rest = Math.max(k, down);
        // Seated clips curl the toes: rest the whole sole instead.
        if (rest > 0.01) {
          const flat = this.facing
            .clone()
            .multiply(
              new T.Quaternion().setFromAxisAngle(
                new T.Vector3(0, 1, 0),
                sign * 0.12,
              ),
            )
            .multiply(this.p.restQuat.get(`foot_${s}`)!);
          rotation.slerp(flat, rest);
          const toes = this.bone(`ball_${s}`);
          toes.quaternion.slerp(toes.userData.restQ as T.Quaternion, rest);
        }
      }
      return { at, rotation, weight };
    });
  }
  private legs(
    feet: { at: T.Vector3; rotation: T.Quaternion; weight: number }[],
  ) {
    const sides = ["r", "l"] as const;
    if (this.stand > 0.01 && this.lean < 0.2) {
      // The source idle crouches in a guard stance: straighten the legs.
      let raise = Infinity;
      sides.forEach((s, i) => {
        const hip = this.bone(`thigh_${s}`).getWorldPosition(new T.Vector3()),
          knee = this.bone(`calf_${s}`).getWorldPosition(new T.Vector3()),
          foot = this.bone(`foot_${s}`).getWorldPosition(new T.Vector3()),
          length = (hip.distanceTo(knee) + knee.distanceTo(foot)) * 0.988,
          goal = this.group.localToWorld(feet[i].at.clone()),
          flat = Math.hypot(hip.x - goal.x, hip.z - goal.z);
        raise = Math.min(
          raise,
          goal.y + Math.sqrt(Math.max(0, length ** 2 - flat ** 2)) - hip.y,
        );
      });
      this.body.position.y +=
        T.MathUtils.clamp(raise, -0.12, 0.14) * this.stand;
      this.rig.updateMatrixWorld(true);
    }
    sides.forEach((s, i) => {
      const { at, rotation, weight } = feet[i];
      if (weight < 0.01) return;
      const thigh = this.bone(`thigh_${s}`),
        foot = this.bone(`foot_${s}`),
        hip = thigh.getWorldPosition(new T.Vector3()),
        sign = i === 0 ? -1 : 1;
      boneIK(
        thigh,
        this.bone(`calf_${s}`),
        foot,
        this.group.localToWorld(at.clone()),
        hip.add(this.dir(sign * 0.12, 0.1 + this.floor * 1.6, 1.2)),
        weight,
      );
      this.setWorld(foot, rotation, weight);
    });
  }
  // Halfway between two activities the joints are averaged, which can push an
  // ankle below the ground while the hips go down: bend that knee instead.
  private keepAboveFloor() {
    this.rig.updateMatrixWorld(true);
    const ankle = this.p.rest.get("foot_l")!.y * this.scale;
    for (const s of ["r", "l"] as const) {
      const foot = this.bone(`foot_${s}`),
        at = foot.getWorldPosition(new T.Vector3()),
        local = this.group.worldToLocal(at.clone());
      if (local.y >= ankle - 0.004) continue;
      const rotation = foot.getWorldQuaternion(new T.Quaternion()),
        thigh = this.bone(`thigh_${s}`),
        sign = s === "r" ? -1 : 1;
      local.y = ankle;
      boneIK(
        thigh,
        this.bone(`calf_${s}`),
        foot,
        this.group.localToWorld(local),
        thigh
          .getWorldPosition(new T.Vector3())
          .add(this.dir(sign * 0.12, 0.6, 1.2)),
      );
      this.setWorld(foot, rotation);
    }
  }
  private setWorld(bone: T.Object3D, rotation: T.Quaternion, weight = 1) {
    const parent = bone.parent!.getWorldQuaternion(new T.Quaternion()).invert();
    bone.quaternion.slerp(parent.multiply(rotation), weight);
    bone.updateMatrixWorld(true);
  }
  // Head and neck follow the point of interest inside anatomical limits; the
  // torso never bends to look at something.
  private headRest?: T.Quaternion;
  private look(
    dt: number,
    target: T.Vector3 | undefined,
    weight: number,
    tilt: number,
    social: boolean,
  ) {
    const head = this.bone("Head"),
      inverse = this.facing.clone().invert();
    if (this.time > this.glanceAt) {
      const lively = this.appearance.idle === "lively";
      this.glanceAt = this.time + (lively ? 1.2 : 2.2) + Math.random() * 4;
      const away = Math.random() < (target ? 0.3 : 0.6);
      this.glance.set(
        away ? (Math.random() - 0.5) * (target ? 0.5 : 0.9) : 0,
        away ? (Math.random() - 0.4) * 0.16 : 0,
      );
    }
    const wanted = this.glance.clone();
    if (target) {
      const d = target
        .clone()
        .sub(head.getWorldPosition(new T.Vector3()))
        .applyQuaternion(inverse)
        .normalize();
      const yaw = Math.atan2(d.x, d.z);
      // Something behind the person never twists the neck around.
      if (Math.abs(yaw) < 1.9) {
        // Now and then look up from the table at the other players.
        const up = social && Math.abs(this.glance.x) > 0.12;
        wanted.set(
          yaw + this.glance.x * (up ? 0.6 : 0.12),
          up ? -0.08 : Math.asin(d.y),
        );
      }
    }
    wanted.set(
      T.MathUtils.clamp(wanted.x, -SEATED_NECK.side, SEATED_NECK.side),
      T.MathUtils.clamp(wanted.y + tilt, -SEATED_NECK.down, SEATED_NECK.up),
    );
    this.gaze.lerp(wanted, 1 - Math.exp(-dt * 5.5));
    this.headRest ??= this.p.restQuat.get("Head")!.clone().invert();
    const forward = new T.Vector3(0, 0, 1)
      .applyQuaternion(
        head.getWorldQuaternion(new T.Quaternion()).multiply(this.headRest),
      )
      .applyQuaternion(inverse);
    const turn = (this.gaze.x - Math.atan2(forward.x, forward.z)) * weight,
      nod =
        (this.gaze.y - Math.asin(T.MathUtils.clamp(forward.y, -1, 1))) * weight,
      up = new T.Vector3(0, 1, 0),
      side = this.dir(Math.cos(this.gaze.x), 0, -Math.sin(this.gaze.x));
    for (const [name, share] of [
      ["neck_01", 0.42],
      ["Head", 0.58],
    ] as const) {
      this.rotateWorld(this.bone(name), up, turn * share);
      this.rotateWorld(this.bone(name), side, -nod * share);
    }
  }
  private grips(
    emote: string | undefined,
    drink: HeldDrink | null,
    poolRig: ReturnType<typeof poolStroke> | undefined,
    carrying: boolean,
    table?: TableMotion,
  ): [Grip, Grip] {
    if (table) {
      const of = (goal: HandGoal): Grip =>
        goal.grip === "fan" || goal.grip === "fist"
          ? goal.grip
          : goal.grip === "pinch" && goal.reach > 0.3
            ? "pinch"
            : "flat";
      return [of(table.right), of(table.left)];
    }
    if (poolRig)
      return poolRig.stance.gripHand === 0
        ? ["cue", "bridge"]
        : ["bridge", "cue"];
    const rest: Grip = this.seated > 0.5 ? "flat" : "relaxed";
    const pose: Record<string, [Grip, Grip]> = {
      wave: ["open", rest],
      greet: ["open", rest],
      clap: ["flat", "flat"],
      surprise: ["open", "open"],
      point: [rest, "point"],
      celebrate: ["fist", "fist"],
      pose: ["point", "relaxed"],
      smoke: ["cigarette", rest],
    };
    const result = (pose[emote ?? ""] ?? [rest, rest]).slice() as [Grip, Grip];
    if (carrying) result[0] = "cue";
    if (drink) result[1] = drink === "mug" ? "cue" : "wrap";
    return result;
  }
  // Table goals carry a contact point; palms and fingers are oriented here.
  private goalTarget(hand: 0 | 1, goal: HandGoal): HandTarget {
    const inward = hand === 0 ? 1 : -1,
      at = new T.Vector3(goal.x, goal.y, goal.z),
      pole = this.local(inward * -0.8, 0.62, -0.2);
    if (goal.grip === "fan")
      return {
        at,
        finger: this.dir(inward * 0.8, 0.55, 0.233),
        palm: this.dir(0, 0.39, -0.92),
        pole,
      };
    if (goal.grip === "fist") {
      const k = T.MathUtils.clamp((goal.y - 0.9) / 0.25, 0, 1);
      return {
        at,
        finger: this.dir(0, k, 1 - k * 0.7),
        palm: this.dir(inward, 0, 0.1),
        pole,
      };
    }
    const shoulder = this.bone(`upperarm_${hand ? "l" : "r"}`).getWorldPosition(
        new T.Vector3(),
      ),
      out = at.clone().sub(shoulder).setY(0).normalize(),
      k = goal.reach;
    return {
      at,
      finger: this.dir(inward * 0.38, -0.04, 0.92).lerp(
        out.clone().multiplyScalar(0.55).setY(-0.83),
        k,
      ),
      palm: new T.Vector3(0, -1, 0).lerp(
        out.clone().multiplyScalar(-0.83).setY(-0.55),
        k,
      ),
      pinch: k,
      pole,
    };
  }
  // Only the working arm moves the torso, and only as far as it must: lean
  // from the hips until the piece is within arm's reach, up to a sane limit.
  private tableTorso(table: TableMotion) {
    if (table.active === undefined) return;
    const hand = table.active,
      goal = hand ? table.left : table.right;
    const twist = (hand === 0 ? 1 : -1) * 0.26 * goal.reach,
      up = new T.Vector3(0, 1, 0);
    this.rotateWorld(this.bone("spine_02"), up, twist * 0.5);
    this.rotateWorld(this.bone("spine_03"), up, twist * 0.5);
    const s = hand ? "l" : "r";
    let total = 0;
    for (let i = 0; i < 4; i++) {
      this.rig.updateMatrixWorld(true);
      const target = this.goalTarget(hand, goal),
        { wrist } = this.contact(hand, target),
        shoulder = this.bone(`upperarm_${s}`).getWorldPosition(new T.Vector3()),
        elbow = this.bone(`lowerarm_${s}`).getWorldPosition(new T.Vector3()),
        joint = this.bone(`hand_${s}`).getWorldPosition(new T.Vector3()),
        length = (shoulder.distanceTo(elbow) + elbow.distanceTo(joint)) * 0.975,
        missing = wrist.distanceTo(shoulder) - length;
      if (missing <= 0.001 || total >= 0.8) break;
      const lever = Math.max(
          0.25,
          shoulder.y - this.bone("pelvis").getWorldPosition(new T.Vector3()).y,
        ),
        step = Math.min(0.8 - total, (missing / lever) * 1.15);
      this.hinge(step);
      total += step;
    }
  }
  private contact(
    hand: 0 | 1,
    target: HandTarget,
    rotation = this.hands[hand].orientation(target.finger, target.palm),
  ) {
    const rig = this.hands[hand],
      bone = this.bone(`hand_${rig.side}`),
      size = bone.getWorldScale(new T.Vector3()).x;
    const local = rig.centre.clone();
    if (target.pinch) local.lerp(rig.pinchPoint(), target.pinch);
    local.multiplyScalar(size);
    if (target.offset)
      local.add(rig.offset(...target.offset).multiplyScalar(this.scale));
    return {
      rotation,
      wrist: target.at.clone().sub(local.applyQuaternion(rotation)),
      size,
    };
  }
  // Two-bone IK to the wrist plus an explicit palm orientation. The forearm
  // takes part of the roll and the wrist never bends past its limit.
  private reach(hand: 0 | 1, target: HandTarget, weight: number) {
    const rig = this.hands[hand],
      s = rig.side,
      upper = this.bone(`upperarm_${s}`),
      lower = this.bone(`lowerarm_${s}`),
      bone = this.bone(`hand_${s}`),
      side = hand === 0 ? -1 : 1,
      pole =
        target.pole ??
        this.local(side * 0.6, 0.85 * (this.scale / AVATAR_SCALE), -0.4);
    let placed = this.contact(hand, target);
    const finger = target.finger.clone().normalize();
    const before = weight < 1 ? bone.getWorldQuaternion(new T.Quaternion()) : 0;
    for (let pass = 0; pass < 2; pass++) {
      boneIK(upper, lower, bone, placed.wrist, pole, weight);
      const forearm = bone
          .getWorldPosition(new T.Vector3())
          .sub(lower.getWorldPosition(new T.Vector3()))
          .normalize(),
        bend = forearm.angleTo(finger);
      if (pass || bend < 1.2) break;
      const correction = new T.Quaternion().setFromAxisAngle(
        finger.clone().cross(forearm).normalize(),
        bend - 1.2,
      );
      finger.applyQuaternion(correction);
      placed = this.contact(hand, target, correction.multiply(placed.rotation));
    }
    const rotation = placed.rotation.clone();
    if (before) rotation.slerp(before, 1 - weight);
    this.setWorld(bone, rotation);
    // Swing/twist split around the forearm.
    const rest = bone.userData.restQ as T.Quaternion,
      delta = bone.quaternion.clone().multiply(rest.clone().invert()),
      axis = bone.position.clone().normalize(),
      along = delta.x * axis.x + delta.y * axis.y + delta.z * axis.z;
    let roll = 2 * Math.atan2(along, delta.w);
    roll = Math.atan2(Math.sin(roll), Math.cos(roll));
    lower.quaternion.multiply(
      new T.Quaternion().setFromAxisAngle(axis, roll * 0.5),
    );
    lower.updateMatrixWorld(true);
    this.setWorld(bone, rotation);
    return {
      error: bone.getWorldPosition(new T.Vector3()).distanceTo(placed.wrist),
      // Ideal world matrix of the palm frame, used to attach held props.
      frame: new T.Matrix4()
        .compose(
          placed.wrist,
          placed.rotation,
          new T.Vector3().setScalar(placed.size),
        )
        .multiply(this.frameMatrix(hand)),
    };
  }
  private frameMatrix(hand: 0 | 1) {
    const frame = this.handFrames[hand];
    frame.updateMatrix();
    return frame.matrix;
  }
  private hangArms(style: string, wave: number) {
    for (const hand of [0, 1] as const) {
      const s = hand ? "l" : "r",
        side = hand ? 1 : -1,
        shoulder = this.bone(`upperarm_${s}`).getWorldPosition(new T.Vector3()),
        elbow = this.bone(`lowerarm_${s}`).getWorldPosition(new T.Vector3()),
        wrist = this.bone(`hand_${s}`).getWorldPosition(new T.Vector3()),
        length = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist),
        out = style === "confident" ? 0.13 : 0.075,
        swing = Math.sin(wave * 0.9 + hand * 1.7) * 0.012;
      this.reach(
        hand,
        {
          at: shoulder.add(
            this.dir(
              side * out,
              -(length * 0.965 + 0.06 * this.scale),
              0.05 + swing,
            ),
          ),
          finger: this.dir(-side * 0.08, -1, 0.14),
          palm: this.dir(-side * 0.92, 0, -0.38),
        },
        this.hang,
      );
    }
  }
  // Shift/lower the body so both hands can reach their targets (the stance
  // solver was tuned for different proportions). Smoothed for stability.
  private poolShift = new T.Vector3();
  private reachFor(
    targets: [0 | 1, T.Vector3][],
    limit = { x: 0.45, zMin: -0.45, zMax: 0.6, yMin: -0.4, yMax: 0.12 },
  ) {
    const start = this.body.position.clone();
    this.body.position.add(this.poolShift);
    const wanted = this.poolShift.clone();
    for (let iteration = 0; iteration < 4; iteration++) {
      this.rig.updateMatrixWorld(true);
      const delta = new T.Vector3();
      for (const [hand, target] of targets) {
        const s = hand === 0 ? "r" : "l";
        const shoulder = this.bone("upperarm_" + s).getWorldPosition(
            new T.Vector3(),
          ),
          elbow = this.bone("lowerarm_" + s).getWorldPosition(new T.Vector3()),
          wristBone = this.bone("hand_" + s).getWorldPosition(new T.Vector3());
        const reach =
          (shoulder.distanceTo(elbow) + elbow.distanceTo(wristBone)) * 0.94;
        const to = target.clone().sub(shoulder),
          d = to.length();
        if (d > reach)
          delta.addScaledVector(to, (d - reach) / d / targets.length);
      }
      if (delta.lengthSq() < 1e-8) break;
      // world delta → avatar-local delta (group has no scale)
      const local = delta.applyQuaternion(this.facing.clone().invert());
      wanted.add(local);
      this.body.position.add(local);
    }
    wanted.x = T.MathUtils.clamp(wanted.x, -limit.x, limit.x);
    wanted.z = T.MathUtils.clamp(wanted.z, limit.zMin, limit.zMax);
    wanted.y = T.MathUtils.clamp(wanted.y, limit.yMin, limit.yMax);
    // Converge quickly but without jitter between frames.
    this.poolShift.lerp(wanted, 0.5);
    this.body.position.copy(start).add(this.poolShift);
    this.rig.updateMatrixWorld(true);
  }
  private cueTargets(
    rig: ReturnType<typeof poolStroke>,
  ): [HandTarget, HandTarget] {
    const hand = rig.stance.gripHand,
      d = new T.Vector3(rig.d.x, 0, rig.d.z),
      grip = new T.Vector3(rig.grip.x, rig.grip.y, rig.grip.z),
      bridge = new T.Vector3(rig.bridge.x, rig.bridge.y, rig.bridge.z);
    const from = this.bone(`upperarm_${hand ? "r" : "l"}`).getWorldPosition(
        new T.Vector3(),
      ),
      line = bridge.clone().sub(from).setY(0).normalize();
    // Forearm hangs over the cue and the thumb points to the tip.
    const down = new T.Vector3(0, -1, 0).addScaledVector(d, 0.05).normalize(),
      palm = new T.Vector3()
        .crossVectors(down, d)
        .multiplyScalar(this.hands[hand].chirality);
    const gripTarget: HandTarget = {
        at: grip,
        finger: down,
        palm,
        offset: [0.03, 0.022, 0],
        pole: grip
          .clone()
          .addScaledVector(d, -0.35)
          .add(new T.Vector3(0, 0.6, 0)),
      },
      bridgeTarget: HandTarget = {
        // The cue slides over the web between thumb and index finger.
        at: bridge.clone().add(new T.Vector3(0, -0.024, 0)),
        finger: d
          .clone()
          .multiplyScalar(0.7)
          .addScaledVector(line, 0.4)
          .setY(-0.08),
        palm: new T.Vector3(0, -1, 0),
        pole: from
          .clone()
          .add(this.dir(0, -0.15, 0))
          .addScaledVector(line, 0.1)
          .add(new T.Vector3(0, -0.4, 0)),
      };
    return hand === 0 ? [gripTarget, bridgeTarget] : [bridgeTarget, gripTarget];
  }
  private emoteArms(emote: string | undefined, t: number, seated: boolean) {
    const shoulder = this.group.worldToLocal(
        this.bone("upperarm_r").getWorldPosition(new T.Vector3()),
      ).y,
      // Raise and lower the arms instead of popping in and out of the gesture.
      k = this.gestureWeight(emote, t),
      zero = this.body.position.z;
    if (k <= 0) return;
    const at = (x: number, y: number, z: number) =>
      this.local(x, shoulder + y, z + zero);
    switch (emote) {
      case "wave":
      case "greet": {
        const swing = Math.sin(t * 7.5);
        this.reach(
          0,
          {
            at: at(-0.4 + swing * 0.035, 0.24, 0.2),
            finger: this.dir(swing * 0.42 - 0.08, 1, 0),
            palm: this.dir(0, 0, 1),
            pole: this.local(-0.75, shoulder - 0.55, 0.05),
          },
          k,
        );
        break;
      }
      case "celebrate": {
        const pump = Math.sin(t * 8) * 0.04;
        for (const hand of [0, 1] as const) {
          const side = hand ? 1 : -1;
          this.reach(
            hand,
            {
              at: at(side * 0.33, 0.42 + pump * side, 0.08),
              finger: this.dir(-side * 0.1, 1, 0.1),
              palm: this.dir(-side * 0.5, 0, 0.9),
              pole: this.local(side * 0.9, shoulder, 0),
            },
            k,
          );
        }
        break;
      }
      case "clap": {
        const gap = 0.018 + Math.abs(Math.sin(t * 6.5)) * 0.1;
        for (const hand of [0, 1] as const) {
          const side = hand ? 1 : -1;
          this.reach(
            hand,
            {
              at: at(side * gap, -0.24, 0.34),
              finger: this.dir(-side * 0.12, 0.72, 0.68),
              palm: this.dir(-side, 0, 0),
            },
            k,
          );
        }
        break;
      }
      case "surprise":
        for (const hand of [0, 1] as const) {
          const side = hand ? 1 : -1;
          this.reach(
            hand,
            {
              at: at(side * 0.17, 0.08, 0.21),
              finger: this.dir(-side * 0.25, 1, 0),
              palm: this.dir(-side * 0.75, 0, -0.5),
            },
            k,
          );
        }
        break;
      case "point":
        this.reach(
          1,
          {
            at: at(0.14, -0.03, 0.56),
            finger: this.dir(-0.06, 0.02, 1),
            palm: this.dir(-0.5, -0.86, 0),
          },
          k,
        );
        break;
      case "pose": {
        // One hand on the hip, the other in a relaxed salute.
        const hip = this.group.worldToLocal(
          this.bone("pelvis").getWorldPosition(new T.Vector3()),
        );
        this.reach(
          0,
          {
            at: at(-0.25, 0.27, 0.16),
            finger: this.dir(0.75, 0.62, 0),
            palm: this.dir(0.3, -0.35, -0.85),
            pole: this.local(-0.9, shoulder + 0.05, 0.1),
          },
          k,
        );
        this.reach(
          1,
          {
            at: this.local(hip.x + 0.2, hip.y + 0.07, hip.z + 0.03),
            finger: this.dir(-0.45, -0.6, 0.66),
            palm: this.dir(-0.9, 0.1, -0.5),
            pole: this.local(0.95, hip.y + 0.15, -0.35),
          },
          k,
        );
        break;
      }
      case "smoke": {
        const cycle = (t % 7) / 7,
          lift =
            cycle < 0.34
              ? smooth(Math.min(1, cycle / 0.1)) *
                (1 - smooth(Math.max(0, (cycle - 0.22) / 0.12)))
              : 0,
          lips = this.mouthMarker.getWorldPosition(new T.Vector3());
        const rest = at(-0.22, -0.3, 0.27),
          near = lips.add(this.dir(-0.055, -0.03, 0.05));
        this.reach(
          0,
          {
            at: rest.lerp(near, lift),
            finger: this.dir(0.45 + lift * 0.3, 0.55, 0.6 - lift * 0.55),
            palm: this.dir(0.75 - lift * 0.55, -0.1, -0.45 - lift * 0.5),
          },
          k,
        );
        break;
      }
    }
    void seated;
  }
  private gestureWeight(emote: string | undefined, t: number) {
    if (!emote) return 0;
    const lasts = emote === "smoke" ? 119 : 5.6;
    // Preview gestures (creator) loop on their own clock.
    if (this.animation === emote) return smooth(Math.min(1, t / 0.35));
    return smooth(t / 0.35) * (1 - smooth((t - lasts) / 0.4));
  }
  // The container is placed first (upright while held, rim on the lips while
  // sipping); the hand wraps around it and carries it as a child.
  private holdDrink(
    kind: HeldDrink,
    emote: string | undefined,
    t: number,
    seated: boolean,
    sip: number,
  ) {
    const g = this.drinks.get(kind)!,
      top = kind === "bottle" ? 0.132 : kind === "mug" ? 0.065 : 0.062,
      shoulder = this.group.worldToLocal(
        this.bone("upperarm_l").getWorldPosition(new T.Vector3()),
      ),
      base = this.body.position.z;
    const centre = new T.Vector3(
      shoulder.x + 0.015,
      shoulder.y - (seated ? 0.27 : 0.33) + Math.sin(this.time * 1.3) * 0.003,
      base + (seated ? 0.33 : 0.3),
    );
    let tilt = 0,
      turn = 0.45;
    if (emote === "toast") {
      const k = smooth(t / 0.55) * (1 - smooth((t - 1.9) / 0.7)),
        bump = Math.exp(-(((t - 0.75) / 0.12) ** 2)) * 0.045;
      centre.lerp(new T.Vector3(0.07, shoulder.y + 0.05, base + 0.5 + bump), k);
      tilt = -0.16 * k;
    } else if (sip > 0) {
      const swallow = Math.sin((t - 0.9) * 5) * 0.05;
      tilt = sip * ((kind === "bottle" ? 1.72 : 1.32) + swallow);
      turn = 0.45 + sip * 0.35;
      const lips = this.group.worldToLocal(
        this.mouthMarker.getWorldPosition(new T.Vector3()),
      );
      const up = new T.Vector3(0, Math.cos(tilt), -Math.sin(tilt)),
        out = new T.Vector3(0, -Math.sin(tilt), -Math.cos(tilt));
      // The near edge of the rim rests on the lower lip.
      const edge = kind === "bottle" ? 0.008 : kind === "mug" ? 0.038 : 0.024;
      const rim = lips
        .clone()
        .add(new T.Vector3(0, -0.006, 0.008))
        .addScaledVector(up, -top)
        .addScaledVector(out, -edge);
      // Travel in an arc in front of the chest, not through it.
      const path = centre.clone().lerp(rim, sip);
      path.z += Math.sin(sip * Math.PI) * 0.05;
      centre.copy(path);
    }
    const up = new T.Vector3(0, Math.cos(tilt), -Math.sin(tilt)),
      ahead = new T.Vector3(0, Math.sin(tilt), Math.cos(tilt)),
      inward = new T.Vector3(-1, 0, 0),
      finger = ahead
        .clone()
        .multiplyScalar(Math.cos(turn))
        .addScaledVector(inward, Math.sin(turn)),
      palm = inward
        .clone()
        .multiplyScalar(Math.cos(turn))
        .addScaledVector(ahead, -Math.sin(turn));
    const gap = (kind === "mug" ? 0.082 : 0.031) + 0.021;
    const at = this.group.localToWorld(
      centre
        .clone()
        .addScaledVector(palm, -gap)
        .addScaledVector(finger, kind === "mug" ? -0.03 : -0.018)
        .addScaledVector(up, kind === "bottle" ? -0.035 : 0),
    );
    const placed = this.reach(
      1,
      {
        at,
        finger: finger.applyQuaternion(this.facing),
        palm: palm.clone().applyQuaternion(this.facing),
        pole: this.local(
          0.62 + sip * 0.2,
          shoulder.y - 0.6 + sip * 0.12,
          base - 0.25 + sip * 0.35,
        ),
      },
      smooth(this.drinkWeight),
    );
    // Handles and labels keep facing the palm.
    const outward = palm.multiplyScalar(-1),
      world = new T.Matrix4()
        .makeBasis(outward, up, new T.Vector3().crossVectors(outward, up))
        .setPosition(centre)
        .premultiply(this.group.matrixWorld);
    this.attach(g, 1, placed.frame, world);
  }
  // Parent a prop to a palm keeping the relation of the solved grip, so it
  // stays in the hand through every transition.
  private attach(
    prop: T.Object3D,
    hand: 0 | 1,
    frame: T.Matrix4,
    world: T.Matrix4,
  ) {
    if (prop.parent !== this.handFrames[hand]) this.handFrames[hand].add(prop);
    prop.matrixAutoUpdate = false;
    prop.matrix.copy(frame).invert().multiply(world);
    prop.matrixWorldNeedsUpdate = true;
  }
  private updateFace(dt: number, emote: string | undefined, t: number) {
    const a = this.appearance;
    // Mouth: only while the voice gate is open (real audio activity), or emotes.
    if (this.time > this.talkAt) {
      this.talkAt = this.time + 0.07 + Math.random() * 0.11;
      this.talkTarget = this.speaking ? 0.25 + Math.random() * 0.75 : 0;
    }
    this.talk = T.MathUtils.lerp(
      this.talk,
      this.talkTarget,
      1 - Math.exp(-dt * 22),
    );
    const base = a.face === "bright" ? 0.06 : 0;
    const laugh =
      emote === "laugh" ? 0.09 + Math.abs(Math.sin(t * 11)) * 0.09 : 0;
    const surprise = emote === "surprise" ? 0.2 : 0;
    const drinking = emote === "drink" && t > 0.8 && t < 2.7 ? 0.08 : 0;
    const jaw = Math.max(base, laugh, surprise, drinking, this.talk * 0.2);
    this.bone("voxy_jaw").rotation.x = jaw;
    const brow = this.bone("voxy_brow");
    brow.position.y =
      (brow.userData.y ??= brow.position.y) +
      (emote === "surprise"
        ? 0.007
        : a.face === "calm"
          ? -0.0015
          : a.face === "bright"
            ? 0.002
            : 0) +
      (this.speaking ? this.talk * 0.0012 : 0);
    // Blink.
    if (this.time > this.blinkAt + 0.14)
      this.blinkAt = this.time + 2.2 + Math.random() * 3.6;
    const closing =
      this.time > this.blinkAt
        ? Math.sin(((this.time - this.blinkAt) / 0.14) * Math.PI)
        : 0;
    for (const n of ["voxy_eye_l", "voxy_eye_r"]) {
      const b = this.bone(n),
        rest = b.userData.rest as T.Vector2;
      b.scale.set(rest.x, rest.y * (1 - 0.88 * Math.max(0, closing)), rest.x);
    }
  }
  private placeCue(poolRig: ReturnType<typeof poolStroke>, frame: T.Matrix4) {
    const grip = new T.Vector3(poolRig.grip.x, poolRig.grip.y, poolRig.grip.z);
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      new T.Vector3(poolRig.tip.x, poolRig.tip.y, poolRig.tip.z)
        .sub(grip)
        .normalize(),
    );
    grip.add(
      new T.Vector3(0, 0, poolRig.stance.gripDistance - 0.8).applyQuaternion(
        rotation,
      ),
    );
    this.attach(
      this.poolCue,
      poolRig.stance.gripHand,
      frame,
      new T.Matrix4().compose(grip, rotation, new T.Vector3(1, 1, 1)),
    );
  }
  // Waiting for the turn: the cue stands on the floor beside the player.
  private carryCue(moving: boolean) {
    const base = this.body.position.z,
      butt = moving ? 0.14 : 0.01,
      at = new T.Vector3(
        -0.36,
        1.12 * (this.scale / AVATAR_SCALE),
        base + 0.24,
      );
    const lean = new T.Vector3(0.03, 1, moving ? 0.1 : -0.02).normalize();
    const placed = this.reach(
      0,
      {
        at: this.local(at.x, at.y, at.z),
        finger: this.dir(0.35, 0, 0.94),
        palm: this.dir(0.94, 0, -0.35),
        offset: [0.03, 0.022, 0],
      },
      1,
    );
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      lean.clone().applyQuaternion(this.facing),
    );
    // Slide the cue through the hand so the butt meets the floor.
    const origin = this.local(at.x, at.y, at.z).addScaledVector(
      lean.applyQuaternion(this.facing),
      0.65 + butt - at.y,
    );
    this.attach(
      this.poolCue,
      0,
      placed.frame,
      new T.Matrix4().compose(origin, rotation, new T.Vector3(1, 1, 1)),
    );
  }
  private updateSmoke(t: number) {
    const tip = this.cigarette.localToWorld(new T.Vector3(0, 0, 0.042));
    this.group.worldToLocal(tip);
    this.smoke.forEach((puff, i) => {
      puff.visible = this.cigarette.visible;
      if (!puff.visible) return;
      const phase = (t * 0.38 + i / 5) % 1;
      puff.position
        .copy(tip)
        .add(
          new T.Vector3(
            Math.sin(t + i) * phase * 0.08,
            phase * 0.55,
            phase * 0.04,
          ),
        );
      puff.scale.setScalar(0.04 + phase * 0.18);
      puff.material.opacity = 0.3 * Math.sin(phase * Math.PI);
    });
  }
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.rig);
    this.skeleton.dispose();
    this.r.dispose();
    this.group.removeFromParent();
  }
}

// Raise (0-0.9 s), sip (0.9-2.6 s), lower (2.6-3.5 s).
function sipAmount(t: number) {
  return smooth(t / 0.9) * (1 - smooth((t - 2.6) / 0.9));
}
function smooth(x: number) {
  const t = T.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}
