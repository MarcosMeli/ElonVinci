// Materials, small shape helpers and time curves shared by every model and scene on the Starship page.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const ramp = new T.DataTexture(new Uint8Array([55, 55, 60, 70, 95, 140, 190, 255]), 8, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const toon = (color, o = {}) => new T.MeshToonMaterial({ color, gradientMap: ramp, ...o });
const metal = (color, roughness, metalness = 1) => new T.MeshStandardMaterial({ color, roughness, metalness });
const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, ...o });

export const RED = 0xe4002b;
export const mats = {
  // the line and the ground equipment, in the same flat style as the main page
  line: toon(0x191919), red: toon(RED), ink: toon(0x5c5c5c), mid: toon(0x8c8c8c), pale: toon(0xf2f2f2), sea: toon(0x6d7780),
  // the vehicles and engines, in real steel
  steel: metal(0xc9ccd0, .34), dull: metal(0x9a9da1, .5), dark: metal(0x4a4c50, .45), bright: metal(0xe6e8ea, .18), copper: metal(0xb5794f, .36), rust: metal(0xa5613a, .7, .6),
  tile: new T.MeshStandardMaterial({ color: 0x1b1c1f, roughness: .8 }), cable: new T.MeshStandardMaterial({ color: 0x151515, roughness: .65 }), hole: flat(0x050505),
  flame: flat(0xff3b1f, { transparent: true, opacity: .8, depthWrite: false }), core: flat(0xfff1dc, { transparent: true, opacity: .95, depthWrite: false }), green: flat(0x5be08a, { transparent: true, opacity: .85, depthWrite: false }),
  plasma: flat(0xff5a3c, { transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), glow: flat(0xffd9b0),
  soil: toon(0xb3aca1), slab: toon(0xd9d9d6), ghost: new T.MeshToonMaterial({ color: 0x9a9a9a, transparent: true, opacity: .4, depthWrite: false }),
  earth: toon(0x7d8790), land: toon(0xe9e9e9), banana: toon(0xf3cf2e), sat: metal(0xd9dcdf, .3), panel: metal(0x2c3440, .35, .6),
};
export function shade(light) {
  mats.line.color.set(light ? 0x191919 : 0xd6d6d6); mats.ink.color.set(light ? 0x5c5c5c : 0x8f8f8f); mats.mid.color.set(light ? 0x8c8c8c : 0xb4b4b4); mats.sea.color.set(light ? 0x8d99a3 : 0x5d6973);
}

export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
export const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
export const cyl = (r, h, m, x, y, z, top = r, n = 28) => mesh(new T.CylinderGeometry(top, r, h, n), m, x, y, z);
export const ball = (r, m, x, y, z, n = 20) => mesh(new T.SphereGeometry(r, n, n * .7 | 0), m, x, y, z);
export const ring = (R, r, m, y = 0, n = 48) => { const o = mesh(new T.TorusGeometry(R, r, 8, n), m, 0, y, 0); o.rotation.x = Math.PI / 2; return o; };
export const lathe = (pts, m, from = 0, span = Math.PI * 2, n = 40) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n, from, span), m);
export const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
export const at = (o, x = 0, y = 0, z = 0, s = 1) => { o.position.set(x, y, z); o.scale.multiplyScalar(s); return o; };
export const grp = (...a) => { const g = new T.Group(); a.flat(9).forEach(o => o && g.add(o)); return g; };
export const rod = (p, q, r, m, n = 8) => { const a = new T.Vector3(...p), b = new T.Vector3(...q), o = cyl(r, a.distanceTo(b), m, 0, 0, 0, r, n); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize()); return o; };
export const tube = (pts, r, m, bend = .12, n = 8) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', bend), pts.length * 9, r, n), m);

// Joins everything in a group into one mesh per material, so a detailed model stays cheap to draw
export function bake(g) {
  g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse(o => { if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.applyMatrix4(new T.Matrix4().multiplyMatrices(back, o.matrixWorld)); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(q); });
  const out = new T.Group(); for (const [m, list] of by) { const o = new T.Mesh(mergeGeometries(list), m); o.castShadow = o.receiveShadow = !m.transparent; out.add(o); list.forEach(q => q.dispose()); }
  out.position.copy(g.position); out.rotation.copy(g.rotation); out.scale.copy(g.scale); return out;
}

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const span = (t, a, b) => clamp((t - a) / (b - a));
export const ease = q => q * q * (3 - 2 * q), out = q => 1 - (1 - q) ** 3, inn = q => q ** 3;
export const lerp = (a, b, q) => a + (b - a) * q;
// a value that eases from key to key and rests on each: keys are [time, value, value...]
export function keys(t, ...list) {
  if (t <= list[0][0]) return list[0].slice(1); for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i]; if (t < b[0]) { const q = ease((t - a[0]) / (b[0] - a[0])); return b.slice(1).map((v, k) => lerp(a[k + 1], v, q)); } } return list.at(-1).slice(1);
}
export const key = (t, ...list) => keys(t, ...list)[0];
// a smooth path through the keys, for things that fly. It starts and ends at rest.
export function path(t, list) {
  if (t <= list[0][0]) return list[0].slice(1); if (t >= list.at(-1)[0]) return list.at(-1).slice(1);
  const i = list.findIndex(k => t < k[0]), a = list[i - 1], b = list[i], h = b[0] - a[0], q = (t - a[0]) / h, slope = (n, k) => n <= 0 || n >= list.length - 1 ? 0 : (list[n + 1][k] - list[n - 1][k]) / (list[n + 1][0] - list[n - 1][0]);
  return a.slice(1).map((v, k) => { k++; const m0 = slope(i - 1, k) * h, m1 = slope(i, k) * h, q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * a[k] + (q3 - 2 * q2 + q) * m0 + (-2 * q3 + 3 * q2) * b[k] + (q3 - q2) * m1; });
}
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function words(text, { h = 1, color = '#e4002b', weight = 800 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 110, f = `${weight} ${px}px Archivo, Arial, sans-serif`; g.font = f; c.width = Math.ceil(g.measureText(text).width) + 16; c.height = px * 1.15; g.font = f; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(text, 8, c.height / 2);
  const tx = new T.CanvasTexture(c); tx.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(h * c.width / c.height, h), new T.MeshBasicMaterial({ color, alphaMap: tx, transparent: true, depthWrite: false, fog: false }));
}
