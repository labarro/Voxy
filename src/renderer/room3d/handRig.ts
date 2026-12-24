import * as T from "three";

// Finger poses and palm axes of one hand. Angles are radians of flexion per
// joint, measured from the straight fingers of the bind pose; hinges are
// derived from the skeleton itself, so both bodies and both hands share them.
export type Grip =
  | "relaxed"
  | "flat"
  | "wrap"
  | "cue"
  | "bridge"
  | "pinch"
  | "fan"
  | "fist"
  | "open"
  | "point"
  | "cigarette";
type Curl = [number, number, number];
type Pose = { thumb: Curl; fingers: [Curl, Curl, Curl, Curl]; spread: number };
const POSES: Record<Grip, Pose> = {
  relaxed: {
    thumb: [0.12, 0.2, 0.15],
    fingers: [
      [0.22, 0.38, 0.25],
      [0.3, 0.46, 0.3],
      [0.36, 0.52, 0.34],
      [0.42, 0.56, 0.36],
    ],
    spread: 0.02,
  },
  flat: {
    thumb: [0.02, 0.1, 0.08],
    fingers: [
      [0.06, 0.16, 0.12],
      [0.07, 0.18, 0.13],
      [0.08, 0.2, 0.14],
      [0.1, 0.22, 0.15],
    ],
    spread: 0.06,
  },
  open: {
    thumb: [-0.1, 0.02, 0.02],
    fingers: [
      [0.02, 0.06, 0.04],
      [0.02, 0.06, 0.04],
      [0.03, 0.07, 0.05],
      [0.04, 0.08, 0.06],
    ],
    spread: 0.11,
  },
  wrap: {
    thumb: [0.45, 0.4, 0.35],
    fingers: [
      [0.62, 0.8, 0.5],
      [0.68, 0.84, 0.52],
      [0.74, 0.86, 0.54],
      [0.82, 0.88, 0.56],
    ],
    spread: 0,
  },
  cue: {
    thumb: [0.55, 0.55, 0.4],
    fingers: [
      [0.95, 1.15, 0.7],
      [1.05, 1.2, 0.75],
      [1.1, 1.2, 0.75],
      [1.15, 1.2, 0.75],
    ],
    spread: 0,
  },
  bridge: {
    thumb: [-0.12, 0.05, -0.1],
    fingers: [
      [0.3, 0.42, 0.25],
      [0.2, 0.3, 0.2],
      [0.2, 0.3, 0.2],
      [0.24, 0.34, 0.2],
    ],
    spread: 0.17,
  },
  pinch: {
    thumb: [0.42, 0.3, 0.3],
    fingers: [
      [0.72, 0.62, 0.3],
      [0.8, 0.68, 0.34],
      [0.7, 0.9, 0.5],
      [0.72, 0.98, 0.55],
    ],
    spread: 0,
  },
  fan: {
    thumb: [0.5, 0.18, 0.05],
    fingers: [
      [0.28, 0.42, 0.25],
      [0.34, 0.5, 0.3],
      [0.42, 0.62, 0.4],
      [0.52, 0.74, 0.46],
    ],
    spread: 0.04,
  },
  fist: {
    thumb: [0.6, 0.65, 0.5],
    fingers: [
      [1.3, 1.45, 0.95],
      [1.35, 1.5, 0.95],
      [1.35, 1.5, 0.95],
      [1.35, 1.45, 0.95],
    ],
    spread: 0,
  },
  point: {
    thumb: [0.55, 0.55, 0.4],
    fingers: [
      [0.02, 0.05, 0.03],
      [1.25, 1.4, 0.9],
      [1.3, 1.45, 0.9],
      [1.3, 1.45, 0.9],
    ],
    spread: 0,
  },
  cigarette: {
    thumb: [0.2, 0.3, 0.2],
    fingers: [
      [0.3, 0.3, 0.1],
      [0.35, 0.35, 0.12],
      [0.7, 0.8, 0.5],
      [0.8, 0.9, 0.55],
    ],
    spread: 0.03,
  },
};
const NAMES = ["thumb", "index", "middle", "ring", "pinky"];

type Joint = {
  bone: T.Bone;
  rest: T.Quaternion;
  hinge: T.Vector3;
  spread?: T.Vector3;
  slot: number;
};

export class HandRig {
  // Orthonormal rest axes: towards the fingertips, out of the palm, and to the
  // thumb side. `chirality` tells the two hands apart.
  readonly finger: T.Vector3;
  readonly palm: T.Vector3;
  readonly thumb: T.Vector3;
  readonly chirality: number;
  // Palm centre and rest rotation, both local to the hand bone.
  readonly centre: T.Vector3;
  private toHand: T.Quaternion;
  private joints: Joint[] = [];
  private current = new Float32Array(16);
  private first = true;
  constructor(
    private bones: Map<string, T.Bone>,
    readonly side: "r" | "l",
  ) {
    const at = (name: string) =>
      bones.get(`${name}_${side}`)!.getWorldPosition(new T.Vector3());
    const hand = bones.get(`hand_${side}`)!,
      wrist = at("hand");
    this.finger = at("middle_01").sub(wrist).normalize();
    // Knuckle line, pinky to index: robust even when the thumb rests in line.
    const knuckles = at("index_01").sub(at("pinky_01"));
    this.thumb = knuckles
      .addScaledVector(this.finger, -knuckles.dot(this.finger))
      .normalize();
    this.palm = new T.Vector3().crossVectors(this.finger, this.thumb);
    // The bind pose holds the palms towards the floor.
    this.chirality = this.palm.y > 0 ? -1 : 1;
    this.palm.multiplyScalar(this.chirality);
    this.toHand = hand.getWorldQuaternion(new T.Quaternion()).invert();
    this.centre = bones
      .get(`middle_01_${side}`)!
      .position.clone()
      .multiplyScalar(0.62);
    for (const [f, name] of NAMES.entries())
      for (let k = 1; k <= 3; k++) {
        const bone = bones.get(`${name}_0${k}_${side}`)!,
          next =
            bones.get(`${name}_0${k + 1}_${side}`) ??
            bones.get(`${name}_04_leaf_${side}`)!;
        const along = next
          .getWorldPosition(new T.Vector3())
          .sub(bone.getWorldPosition(new T.Vector3()))
          .normalize();
        const towards =
          f === 0
            ? this.palm.clone().addScaledVector(this.thumb, -0.75).normalize()
            : this.palm;
        const inverse = bone.getWorldQuaternion(new T.Quaternion()).invert();
        this.joints.push({
          bone,
          rest: bone.quaternion.clone(),
          hinge: along.cross(towards).normalize().applyQuaternion(inverse),
          spread:
            f > 0 && k === 1
              ? this.palm.clone().applyQuaternion(inverse)
              : undefined,
          slot: f * 3 + k - 1,
        });
      }
  }
  apply(grip: Grip, alpha: number) {
    const pose = POSES[grip],
      a = this.first ? 1 : alpha;
    this.first = false;
    const flat = [...pose.thumb, ...pose.fingers.flat(), pose.spread];
    for (let i = 0; i < 16; i++)
      this.current[i] += (flat[i] - this.current[i]) * a;
    const q = new T.Quaternion();
    for (const j of this.joints) {
      j.bone.quaternion.copy(j.rest);
      if (j.spread) {
        const finger = Math.floor(j.slot / 3) - 2.4; // index .. pinky
        j.bone.quaternion.multiply(
          q.setFromAxisAngle(
            j.spread,
            finger * this.current[15] * this.chirality * -1,
          ),
        );
      }
      j.bone.quaternion.multiply(
        q.setFromAxisAngle(j.hinge, this.current[j.slot]),
      );
    }
  }
  // Point between the thumb and index pads, local to the hand bone.
  pinchPoint() {
    const hand = this.bones.get(`hand_${this.side}`)!;
    hand.updateWorldMatrix(true, true);
    const tip = (n: string) =>
      this.bones
        .get(`${n}_04_leaf_${this.side}`)!
        .getWorldPosition(new T.Vector3());
    return hand.worldToLocal(
      tip("index")
        .add(tip("middle"))
        .multiplyScalar(0.5)
        .add(tip("thumb"))
        .multiplyScalar(0.5),
    );
  }
  // World rotation of the hand bone for the requested palm axes.
  orientation(finger: T.Vector3, palm: T.Vector3) {
    const f = finger.clone().normalize(),
      p = palm.clone().addScaledVector(f, -palm.dot(f)).normalize(),
      t = new T.Vector3().crossVectors(p, f).multiplyScalar(this.chirality);
    const wanted = new T.Matrix4().makeBasis(f, p, t),
      rest = new T.Matrix4().makeBasis(this.finger, this.palm, this.thumb);
    return new T.Quaternion()
      .setFromRotationMatrix(wanted.multiply(rest.transpose()))
      .multiply(this.toHand.clone().invert());
  }
  // Offset along the rest axes (metres, before avatar scale) in hand space.
  offset(finger: number, palm: number, thumb = 0) {
    return new T.Vector3()
      .addScaledVector(this.finger, finger)
      .addScaledVector(this.palm, palm)
      .addScaledVector(this.thumb, thumb)
      .applyQuaternion(this.toHand);
  }
}
