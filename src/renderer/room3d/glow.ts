import * as T from "three";
import type { Resources } from "./resources";

// Painted light: cheap additive surfaces standing in for lamps that would
// otherwise need one real light each.
const fragmentEnd = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const additive = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
} as const;

// Flames on three crossed sheets, shaped and animated in the shader.
export function flames(r: Resources, width: number, height: number) {
  const group = new T.Group(),
    time = { value: 0 },
    material = r.keep(
      new T.ShaderMaterial({
        ...additive,
        uniforms: { time },
        vertexShader: `varying vec2 v; varying float seed;
void main(){ v = uv; vec4 w = modelMatrix * vec4(position, 1.);
  seed = modelMatrix[0].x * 3.7; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `varying vec2 v; varying float seed; uniform float time;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  float n = noise(vec2(v.x*4.+seed, v.y*3.-time*2.1)) * .65
          + noise(vec2(v.x*9.-seed, v.y*6.-time*3.4)) * .35;
  float x = (v.x-.5)*2. + (n-.5)*v.y*1.1;
  float tongues = .62 + .38*noise(vec2(v.x*5.+seed, time*1.3));
  float shape = 1. - smoothstep(.0, 1., abs(x)/(.82*pow(1.-v.y, .7)+.02));
  shape *= smoothstep(1., .15, v.y/tongues) * smoothstep(0., .07, v.y);
  float heat = clamp(shape*(1.25-v.y*.6), 0., 1.);
  vec3 color = mix(vec3(.9,.16,.02), mix(vec3(1.,.5,.1), vec3(1.,.86,.5), smoothstep(.45,.95,heat)), smoothstep(.05,.5,heat));
  gl_FragColor = vec4(color*1.15, heat*.8);${fragmentEnd}`,
      }),
    ),
    sheet = r.keep(new T.PlaneGeometry(width, height));
  sheet.translate(0, height / 2, 0);
  for (let i = 0; i < 3; i++) {
    const mesh = new T.Mesh(sheet, material);
    mesh.rotation.y = (i * Math.PI) / 3;
    mesh.userData.dynamic = true;
    group.add(mesh);
  }
  (group.children[0] as T.Mesh).onBeforeRender = () => {
    time.value = (performance.now() / 1000) % 1000;
  };
  return group;
}

// Projector light: fades along the throw and towards the silhouette.
export function lightBeam(
  r: Resources,
  radius: number,
  length: number,
  color: string,
  strength: number,
) {
  const mesh = new T.Mesh(
    r.keep(new T.ConeGeometry(radius, length, 40, 1, true)),
    r.keep(
      new T.ShaderMaterial({
        ...additive,
        uniforms: {
          color: { value: new T.Color(color) },
          strength: { value: strength },
        },
        vertexShader: `varying vec2 v; varying vec3 n; varying vec3 e;
void main(){ v = uv; vec4 p = modelViewMatrix * vec4(position, 1.);
  n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }`,
        fragmentShader: `varying vec2 v; varying vec3 n; varying vec3 e; uniform vec3 color; uniform float strength;
void main(){
  float edge = pow(abs(dot(normalize(n), normalize(e))), 1.6);
  gl_FragColor = vec4(color, strength * edge * smoothstep(0., .35, v.y) * (.35+.65*v.y));${fragmentEnd}`,
      }),
    ),
  );
  mesh.userData.dynamic = true;
  return mesh;
}

// Soft pool of light on a wall ("spot") or an even strip ("strip", brightest
// at the top edge).
export function wallWash(
  r: Resources,
  kind: "spot" | "strip",
  width: number,
  height: number,
  color: string,
  strength: number,
) {
  const shape =
    kind === "spot"
      ? "float d = length((v-vec2(.5,.62))*vec2(2.,1.7)); float a = pow(max(0.,1.-d), 1.8);"
      : "float a = pow(v.y, 2.6);";
  const mesh = new T.Mesh(
    r.keep(new T.PlaneGeometry(width, height)),
    r.keep(
      new T.ShaderMaterial({
        ...additive,
        uniforms: {
          color: { value: new T.Color(color) },
          strength: { value: strength },
        },
        vertexShader: `varying vec2 v; void main(){ v = uv; vec4 p = vec4(position, 1.);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p; }`,
        fragmentShader: `varying vec2 v; uniform vec3 color; uniform float strength;
void main(){ ${shape} gl_FragColor = vec4(color, a*strength);${fragmentEnd}`,
      }),
    ),
  );
  mesh.userData.dynamic = true;
  return mesh;
}
