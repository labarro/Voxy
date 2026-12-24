import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Avatar3D } from "../../shared/types";
import { RoomAssets } from "./assets";
import { SocialAvatar } from "./avatar";
import { Resources } from "./resources";

export type PreviewPose =
  "idle" | "walk" | "sit" | "wave" | "dance" | "drink" | "celebrate";
export type PreviewView = "body" | "bust" | "face" | "legs" | "feet";
export type ThumbFrame = PreviewView | "back" | "hair";
export type Thumb = { key: string; appearance: Avatar3D; frame: ThumbFrame };
// Height above the floor (metres, before the height option) and distance.
const VIEWS: Record<PreviewView, [number, number, number]> = {
  body: [0.96, 4.9, 0.55],
  bust: [1.45, 2.3, 0.25],
  face: [1.8, 1.15, 0.04],
  legs: [0.6, 2.9, 0.3],
  feet: [0.16, 1.7, 0.75],
};
// Pictures use a longer lens and fill their card.
const SHOTS: Record<ThumbFrame, [number, number]> = {
  body: [0.98, 5.3],
  bust: [1.38, 2.75],
  back: [1.38, 2.75],
  face: [1.8, 1.2],
  hair: [1.85, 1.75],
  legs: [0.58, 3.2],
  feet: [0.12, 1.7],
};
const THUMB = 208;

export function AvatarPreview({
  appearance,
  pose = "idle",
  reset = 0,
  view = "body",
  thumbs = [],
  onThumb,
}: {
  appearance: Avatar3D;
  pose?: PreviewPose;
  reset?: number;
  view?: PreviewView;
  // Options still waiting for a picture, rendered with the real character.
  thumbs?: Thumb[];
  onThumb?: (key: string, url: string) => void;
}) {
  const mount = useRef<HTMLDivElement>(null),
    current = useRef({ appearance, pose, view, thumbs, onThumb });
  current.current = { appearance, pose, view, thumbs, onThumb };
  const controller = useRef<
    { refresh: () => void; frame: () => void } | undefined
  >(undefined);
  const [progress, setProgress] = useState(0),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  const signature = JSON.stringify(appearance);
  useEffect(() => {
    setProgress(0);
    setError("");
    const element = mount.current!;
    let renderer: T.WebGLRenderer | undefined,
      painter: T.WebGLRenderer | undefined,
      avatar: SocialAvatar | undefined,
      disposed = false,
      lost = false,
      frame = 0,
      observer: ResizeObserver | undefined,
      controls: OrbitControls | undefined;
    const assets = new RoomAssets(),
      resources = new Resources(),
      scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, 1, 0.1, 30);
    const contextLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      setError(
        "O preview foi interrompido pela placa gráfica. Suas escolhas continuam aqui.",
      );
    };
    try {
      renderer = new T.WebGLRenderer({
        alpha: false,
        antialias: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      const backdrop = new T.Color("#232833");
      scene.background = backdrop;
      scene.fog = new T.Fog(backdrop, 7, 13);
      renderer.domElement.tabIndex = 0;
      renderer.domElement.setAttribute(
        "aria-label",
        "Preview 3D do personagem. Arraste para girar e use a roda para aproximar.",
      );
      element.appendChild(renderer.domElement);
      renderer.domElement.addEventListener("webglcontextlost", contextLost);
      // Studio: soft key with a real shadow, cool fill and a rim light.
      const studio = (to: T.Scene, shadows: boolean) => {
        to.add(new T.HemisphereLight("#f3ecff", "#5a5058", 1.25));
        const key = new T.DirectionalLight("#ffe6c8", 2.5);
        key.position.set(2.2, 4.2, 3.6);
        to.add(key);
        if (shadows) {
          key.castShadow = true;
          key.shadow.mapSize.set(1024, 1024);
          key.shadow.normalBias = 0.03;
          key.shadow.radius = 5;
          Object.assign(key.shadow.camera, {
            left: -1.6,
            right: 1.6,
            top: 2.2,
            bottom: -1.4,
            near: 1,
            far: 10,
          });
        }
        const fill = new T.DirectionalLight("#b9c8f5", 0.8);
        fill.position.set(-3.5, 2, 2.5);
        to.add(fill);
        const rim = new T.DirectionalLight("#c3bdf7", 2.2);
        rim.position.set(-2, 3.5, -4);
        to.add(rim);
      };
      studio(scene, true);
      const floor = new T.Mesh(
        resources.keep(new T.CircleGeometry(14, 48)),
        resources.material("#39404f", 0.95),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
      const stool = resources.cylinder(
        scene,
        0,
        0.25,
        -0.16,
        0.26,
        0.24,
        0.5,
        "#8b6c63",
      );
      stool.castShadow = stool.receiveShadow = true;
      stool.visible = false;
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.09;
      controls.enablePan = false;
      controls.enableZoom = true;
      controls.minDistance = 0.8;
      controls.maxDistance = 6.5;
      controls.minPolarAngle = 0.55;
      controls.maxPolarAngle = 1.62;
      // Presets glide; touching the canvas hands control back at once.
      let glide: { target: T.Vector3; position: T.Vector3 } | undefined;
      const frameView = (instant = false, turn = true) => {
        const [y, distance, lift] = VIEWS[current.current.view],
          seated = current.current.pose === "sit" ? 0.38 : 0,
          size = current.current.appearance.height ?? 1,
          target = new T.Vector3(0, Math.max(0.12, y * size - seated), 0),
          side = turn
            ? new T.Vector3(0.34, 0, 0.94)
            : camera.position.clone().sub(controls!.target).setY(0).normalize(),
          position = target
            .clone()
            .addScaledVector(side, distance)
            .add(new T.Vector3(0, lift, 0));
        if (instant) {
          controls!.target.copy(target);
          camera.position.copy(position);
          controls!.update();
        } else glide = { target, position };
      };
      controls.addEventListener("start", () => (glide = undefined));
      renderer.domElement.addEventListener("wheel", () => (glide = undefined), {
        passive: true,
      });
      frameView(true);
      const resize = () => {
        const width = element.clientWidth,
          height = element.clientHeight;
        renderer!.setSize(Math.max(1, width), Math.max(1, height));
        camera.aspect = width / Math.max(1, height);
        camera.updateProjectionMatrix();
      };
      observer = new ResizeObserver(resize);
      observer.observe(element);
      resize();
      const refresh = () => {
        if (disposed || progressRef < 1) return;
        avatar?.dispose();
        avatar = new SocialAvatar(assets, current.current.appearance);
        scene.add(avatar.group);
      };
      // One option per frame, drawn with the character being edited.
      const failed = new Set<string>();
      const booth = new T.Scene(),
        lens = new T.PerspectiveCamera(22, 1, 0.1, 20);
      studio(booth, false);
      const paint = () => {
        const next = current.current.thumbs.find((t) => !failed.has(t.key));
        if (!next || !current.current.onThumb) return;
        let model: SocialAvatar | undefined;
        try {
          if (!painter) {
            painter = new T.WebGLRenderer({ alpha: true, antialias: true });
            painter.setSize(THUMB, THUMB, false);
            painter.outputColorSpace = T.SRGBColorSpace;
            painter.toneMapping = T.ACESFilmicToneMapping;
            painter.toneMappingExposure = 1.1;
          }
          model = new SocialAvatar(assets, next.appearance);
          booth.add(model.group);
          model.freeze();
          const size = next.appearance.height ?? 1,
            [y, distance] = SHOTS[next.frame],
            side = next.frame === "back" ? -1 : 1;
          model.setGaze(new T.Vector3(1, 1.75 * size, 3));
          for (let i = 0; i < 6; i++) model.update(0.12, false, false);
          lens.position.set(
            0.34 * distance,
            y * size + (next.frame === "feet" ? 0.7 : 0.08),
            0.94 * distance * side,
          );
          lens.lookAt(0, y * size, 0);
          painter.render(booth, lens);
          current.current.onThumb(next.key, painter.domElement.toDataURL());
        } catch {
          // The drawn icon stays in place for this option.
          failed.add(next.key);
        } finally {
          model?.dispose();
        }
      };
      let progressRef = 0;
      controller.current = { refresh, frame: () => frameView() };
      void assets
        .load((value) => {
          if (!disposed) setProgress(value * 0.9);
        }, true)
        .then(() => {
          if (disposed) return;
          progressRef = 1;
          refresh();
          setProgress(1);
        })
        .catch(() => {
          if (!disposed)
            setError(
              "Não foi possível abrir o preview. Feche e tente novamente.",
            );
        });
      let last = 0,
        acting = "",
        actedAt = 0;
      const tick = (time: number) => {
        if (disposed) return;
        frame = requestAnimationFrame(tick);
        if (lost || document.hidden || time - last < 1000 / 30) return;
        const dt = Math.min(0.08, (time - last) / 1000);
        last = time;
        if (glide) {
          const k = 1 - Math.exp(-dt * 7);
          controls!.target.lerp(glide.target, k);
          camera.position.lerp(glide.position, k);
          if (camera.position.distanceTo(glide.position) < 0.004)
            glide = undefined;
        }
        controls!.update(dt);
        const shown = current.current.pose,
          gesture = ["wave", "dance", "drink", "celebrate"].includes(shown);
        if (acting !== shown || (gesture && Date.now() - actedAt > 5200)) {
          acting = shown;
          actedAt = Date.now();
        }
        stool.visible = shown === "sit";
        avatar?.setHeld(shown === "drink" ? "can" : null);
        avatar?.update(
          dt,
          shown === "walk",
          shown === "sit",
          0.5,
          gesture
            ? {
                x: 0,
                z: 0,
                yaw: 0,
                seat: null,
                moving: false,
                emote: shown as "wave",
                emoteAt: actedAt,
              }
            : undefined,
        );
        renderer!.render(scene, camera);
        if (progressRef === 1) paint();
      };
      frame = requestAnimationFrame(tick);
    } catch {
      setError(
        "Preview indisponível. Verifique a aceleração gráfica e tente novamente.",
      );
    }
    return () => {
      disposed = true;
      controller.current = undefined;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      controls?.dispose();
      avatar?.dispose();
      resources.dispose();
      assets.dispose();
      painter?.dispose();
      painter?.forceContextLoss();
      renderer?.dispose();
      renderer?.domElement.removeEventListener("webglcontextlost", contextLost);
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
    };
  }, [attempt]);
  useEffect(() => controller.current?.refresh(), [signature]);
  useEffect(() => controller.current?.frame(), [reset, view, pose === "sit"]);
  return (
    <div className="avatar-studio" ref={mount} data-ready={progress === 1}>
      {progress < 1 && !error && (
        <div className="avatar-studio-loading" role="status">
          Preparando personagem…
          <progress max="1" value={progress} />
        </div>
      )}
      {error && (
        <div className="avatar-preview-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Recarregar preview
          </button>
        </div>
      )}
    </div>
  );
}
