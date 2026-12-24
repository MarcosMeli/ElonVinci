// Everything around the robots: tables, screens, the factory, and the red signal between an operator and a robot.
import * as T from 'three';
import { mats, toon, mesh, box, cyl, ball, rot, at, grp, rod, tube, bake, words, clamp, span, ease, lerp } from '../shared/kit.js';
import { skin } from './robots.js';

export const show = (o, on) => { o.visible = !!on; return o; };
export const solid = (pts, d, m, z = 0) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2 + z); const o = mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
export const deck = (w, d, z = 0, m = mats.slab) => { const o = box(w, .08, d, m, 0, .04, z); o.receiveShadow = true; return o; };
export const table = (w, d, h, m = mats.pale) => bake(grp(box(w, .08, d, m, 0, h - .04), [-1, 1].flatMap(x => [-1, 1].map(z => box(.07, h - .08, .07, mats.ink, x * (w / 2 - .08), (h - .08) / 2, z * (d / 2 - .08))))));
export const counter = (w, d, h) => bake(grp(box(w, h - .1, d - .12, mats.ink, 0, (h - .1) / 2), box(w + .1, .1, d + .06, mats.pale, 0, h - .05), box(w - .2, .06, .02, skin.red, 0, h - .35, d / 2 - .05)));
export const sign = (text, h, color, o) => words(text, { h, color, ...o });

// red dots that run from an operator to a robot. The arc goes through the air, `from` and `to` are points
export function signal(s, n = 16, m = new T.MeshBasicMaterial({ color: 0xe4002b })) {
  const o = new T.InstancedMesh(new T.SphereGeometry(.05, 10, 8), m, n), M = new T.Matrix4(); o.frustumCulled = false; s.add(o);
  return (from, to, t, on = 1, high = 1.2) => { o.visible = on > 0; if (!o.visible) return; for (let i = 0; i < n; i++) { const q = (i / n + t * .35) % 1, k = q < on ? 1 : 0; M.makeScale(k, k, k); M.setPosition(lerp(from[0], to[0], q), lerp(from[1], to[1], q) + Math.sin(Math.PI * q) * high, lerp(from[2], to[2], q)); o.setMatrixAt(i, M); } o.instanceMatrix.needsUpdate = true; };
}
export const crane = (h = 6, w = 2.6) => bake(grp([-1, 1].flatMap(x => [rod([x * w / 2, .15, -.9], [x * w / 2, h, 0], .05, mats.mid), rod([x * w / 2, .15, .9], [x * w / 2, h, 0], .05, mats.mid), rod([x * w / 2, .16, -1], [x * w / 2, .16, 1], .06, mats.mid), [-.9, .9].map(z => rot(cyl(.12, .08, skin.night, x * w / 2, .12, z), 0, 0, Math.PI / 2))]), rod([-w / 2 - .1, h, 0], [w / 2 + .1, h, 0], .08, mats.mid)));
export const cybertruck = () => bake(grp(solid([[-2.9, .62], [-2.8, 1.55], [-.45, 2.25], [2.75, 1.25], [2.85, .7], [2.3, .5], [-2.4, .5]], 1.9, mats.steel), solid([[-1.7, 1.72], [-.45, 2.12], [1.35, 1.6]], 1.93, skin.black), [-1.75, 1.75].map(x => rot(cyl(.5, 2.02, skin.night, x, .5, 0), Math.PI / 2)), [-1.75, 1.75].map(x => rot(cyl(.26, 2.06, mats.dark, x, .5, 0), Math.PI / 2)), box(.03, .06, 1.8, skin.red, -2.84, 1.45, 0)));
export const sedan = m => bake(grp(solid([[-2.9, .5], [-2.95, 1], [-2.5, 1.25], [-1.5, 1.35], [1.3, 1.25], [2.6, 1], [2.9, .7], [2.85, .45]], 1.9, m), solid([[-2.3, 1.25], [-1.2, 1.88], [.2, 1.92], [1.45, 1.22]], 1.6, skin.black), [-1.8, 1.8].map(x => [rot(cyl(.45, 1.98, skin.night, x, .45, 0), Math.PI / 2), rot(cyl(.28, 2, mats.steel, x, .45, 0), Math.PI / 2)])));
// an arm of the factory. reach() moves its tool to a point
export function weldArm(m = skin.red) {
  const g = grp(bake(grp(cyl(.42, .3, mats.ink, 0, .15), cyl(.28, .5, m, 0, .5)))), a = bake(grp(rod([0, 0, 0], [0, -1.7, 0], .15, m), rot(cyl(.22, .4, mats.ink, 0, 0, 0), 0, 0, Math.PI / 2))), b = bake(grp(rod([0, 0, 0], [0, -1.6, 0], .1, m), rot(cyl(.17, .34, mats.ink, 0, 0, 0), 0, 0, Math.PI / 2), cyl(.06, .3, mats.steel, 0, -1.65))); g.add(a, b); const up = new T.Vector3(0, -1, 0), A = new T.Vector3(0, .8, 0), B = new T.Vector3(), D = new T.Vector3(), K = new T.Vector3();
  g.userData.reach = (x, y, z) => { B.set(x, y, z).sub(g.position); D.copy(B).sub(A); const d = Math.min(3.28, D.length()); D.normalize(); const q = d / 2, h = Math.sqrt(Math.max(0, 1.7 ** 2 - q * q)); K.set(0, 1, 0).addScaledVector(D, -D.y).normalize(); K.multiplyScalar(h).addScaledVector(D, q).add(A); a.position.copy(A); a.quaternion.setFromUnitVectors(up, new T.Vector3().copy(K).sub(A).normalize()); b.position.copy(K); b.quaternion.setFromUnitVectors(up, new T.Vector3().copy(A).addScaledVector(D, d).sub(K).normalize()); };
  g.userData.reach(1, 2.5, 0); return g;
}
// a hall: posts and beams with lamps, open to the front
export const hall = (w, h = 6.4, z = -2.6, n = 5) => bake(grp(Array.from({ length: n }, (_, i) => { const x = -w / 2 + w * i / (n - 1); return [box(.16, h, .16, mats.mid, x, h / 2, z), box(.1, .1, 3.6, mats.mid, x, h, z + 1.8)]; }), box(w, .16, .16, mats.mid, 0, h, z), box(w, .1, .1, mats.mid, 0, h, z + 3.6)));
export const lamp = () => { const m = new T.MeshBasicMaterial({ color: 0xffffff }), o = grp(box(1.3, .08, .3, m)); o.userData.on = q => m.color.setScalar(.22 + .78 * q); return o; };
export const cup = m => { const o = cyl(.09, .28, m, 0, 0, 0, .12, 16); o.castShadow = true; return o; };
export const bottle = () => { const o = bake(grp(cyl(.1, .34, skin.blue, 0, .17), cyl(.1, .1, skin.blue, 0, .39, 0, .045), cyl(.045, .06, mats.pale, 0, .47))); return o; };
export { span, ease, clamp, lerp, tube, ball, at, toon };
