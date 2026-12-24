// What the hardware goes into: the brain, a slice through skull and brain, neurons, the people and the animals.
import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mats as base, toon, mesh, box, cyl, ball, lathe, rot, at, grp, rod, tube, bake, random, clamp, lerp, ease, span } from '../shared/kit.js';

const skin = (color, roughness = .6, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });
export const SIGNAL = 0xffb300, GOLD = 0xe0a23c, DEAD = 0x5b5b60;
export const mats = { ...base,
  brain: skin(0xffffff, .55, { vertexColors: true }), slab: skin(0xd3a199, .7), glass: new T.MeshStandardMaterial({ color: 0xe8b7ae, transparent: true, opacity: .16, depthWrite: false, roughness: .4 }),
  bone: skin(0xe9e0cd, .8), marrow: skin(0xd2bfa0, .95), scalp: skin(0xb98f7e, .8), dura: skin(0xe9d6cf, .5, { side: T.DoubleSide }), vessel: skin(0x9c2b3a, .35), signal: new T.MeshBasicMaterial({ color: SIGNAL }),
  brainCell: skin(0xf0cfc6, .5), person: toon(0xdedede), cloth: toon(0x7c8793), cloth2: toon(0x5f6c66), pig: toon(0xe6b3a8), fur: toon(0x7a6252), face: toon(0xc79f8a), rat: toon(0xeceae6),
};
export const shadowed = o => { o.traverse(m => { if (m.isMesh && !m.material.transparent && !m.material.isMeshBasicMaterial) m.castShadow = m.receiveShadow = true; }); return o; };
export const see = (o, on) => { o.visible = !!on; return o; };

// ---------------------------------------------------------------- the whole brain, seen from its left side, front to the left
let folded; const shell = p => { // a point on the unit ball becomes a point on the brain
  const { x, y, z } = p, side = Math.abs(z), lobe = Math.exp(-((x + .28) ** 2 / .16 + (y + .5) ** 2 / .06)) * span(side, .2, .8);
  let r = 1 + .16 * lobe - .22 * Math.exp(-((z / .09) ** 2)) * clamp(y + .7) - .2 * clamp(-y - .45) * 1.4;
  const wx = x + .22 * Math.sin(3.1 * y + 2 * side), wy = y + .2 * Math.sin(3.7 * x - 1.3 * side), wz = side + .2 * Math.sin(2.9 * x + 2.3 * y);
  const f = Math.sin(8.2 * wx + 2.6 * Math.sin(4.3 * wy)) * .6 + Math.sin(7.4 * wy + 2.9 * Math.sin(4.7 * wz + 1)) * .55 + Math.sin(7.9 * wz + 2.2 * Math.sin(5.1 * wx)) * .5, groove = Math.exp(-((f / .24) ** 2));
  r *= 1 - .062 * groove; return [p.clone().multiplyScalar(r).multiply(new T.Vector3(1.28, 1, .98)), groove];
};
export function brain(r = 2) {
  if (!folded) {
    folded = mergeVertices(new T.IcosahedronGeometry(1, 48).deleteAttribute('normal').deleteAttribute('uv'), 1e-4); const pos = folded.attributes.position, col = new Float32Array(pos.count * 3), p = new T.Vector3(), hi = new T.Color(0xdcaaa0), lo = new T.Color(0x8d4f4c), c = new T.Color();
    for (let i = 0; i < pos.count; i++) { const [q, g] = shell(p.fromBufferAttribute(pos, i).normalize()); pos.setXYZ(i, q.x, q.y, q.z); c.lerpColors(hi, lo, g * .85).toArray(col, i * 3); } folded.setAttribute('color', new T.BufferAttribute(col, 3)); folded.computeVertexNormals();
  }
  const o = mesh(folded, mats.brain), little = mesh(new T.SphereGeometry(.44, 40, 40), mats.slab, .82, -.74, 0); little.scale.set(1.05, .72, 1.45); for (let p = little.geometry.attributes.position, i = 0; i < p.count; i++) { const k = 1 - .05 * Math.abs(Math.sin(p.getY(i) * 46)); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } little.geometry.computeVertexNormals();
  const g = shadowed(grp(o, little, tube([[.35, -.55, 0], [.45, -1, 0], [.62, -1.5, 0]], .19, mats.slab, .5))); g.scale.setScalar(r); return g;
}
// the place on the brain below a direction, for areas and implants: hand, speech and sight
export const onBrain = (x, y, z, r = 2) => { const [p] = shell(new T.Vector3(x, y, z).normalize()); return p.multiplyScalar(r); };
export const AREAS = { hand: [-.05, .82, .56], speech: [-.42, .22, .88], sight: [.97, .1, .22] };
export function area(id, r = 2, size = .42) { // a patch that lies on the folds
  const n = new T.Vector3(...AREAS[id]).normalize(), fine = new T.RingGeometry(0, size, 40, 14), p = fine.attributes.position, u = new T.Vector3(0, 1, 0).cross(n).normalize(), v = n.clone().cross(u);
  for (let i = 0; i < p.count; i++) { const [q] = shell(n.clone().addScaledVector(u, p.getX(i)).addScaledVector(v, p.getY(i)).normalize()); q.multiplyScalar(r * 1.012); p.setXYZ(i, q.x, q.y, q.z); }
  return mesh(fine, new T.MeshBasicMaterial({ color: SIGNAL, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false }));
}
// points of light all over the folds
export function lights(n, r = 2, seed = 4) {
  const k = random(seed), o = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: SIGNAL }), n), M = new T.Matrix4(), at = Array.from({ length: n }, () => { const a = k() * 7, y = k() * 1.5 - .5, q = Math.sqrt(1 - y * y); return [onBrain(Math.cos(a) * q, y, Math.sin(a) * q, r * 1.01), k(), Math.acos(clamp(y, -1, 1))]; }); o.frustumCulled = false;
  o.userData.set = (t, reach = 9) => { at.forEach(([p, w], i) => { const d = p.distanceTo(at[0][0]) / r, s = d < reach ? Math.max(0, Math.sin(t * 5 + w * 40)) ** 3 * .05 * r : 0; M.makeScale(s, s, s).setPosition(p); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; }; o.userData.set(0); return o;
}

// ---------------------------------------------------------------- one neuron: a cell body, branches above and to the sides, a long axon below
export function neuron(seed = 1, m = mats.brainCell) {
  const r = random(seed), g = new T.Group(), grow = (p, a, len, w, n) => { const q = [p[0] + Math.sin(a) * len, p[1] + Math.cos(a) * len, p[2] + (r() - .5) * len * .7]; g.add(rod(p, q, w, m, 5)); if (n) for (const s of [-1, 1]) grow(q, a + s * (.3 + r() * .4), len * (.6 + r() * .25), w * .66, n - 1); };
  g.add(at(mesh(new T.SphereGeometry(.2, 14, 10), m), 0, 0, 0)); g.children[0].scale.set(1, 1.35, 1); grow([0, .2, 0], 0, .8, .05, 3); [-2.3, -1.6, 1.5, 2.2].forEach(a => grow([0, -.05, 0], a, .42, .035, 2)); g.add(tube([[0, -.2, 0], [.08, -.8, 0], [-.06, -1.5, 0], [.05, -2.2, 0]], .024, m, .5, 6)); return bake(g);
}

// ---------------------------------------------------------------- a slice: skin, skull, its cover (the dura) and the brain. The front half is taken away.
export const CUT = { top: 2.7, skull: 3.02, bone: 1.05, hole: 1.56 };
export const wave = x => CUT.top + .1 * Math.sin(1.7 * x + .6) - .42 * Math.exp(-(((x - 2.75) / .16) ** 2)) - .42 * Math.exp(-(((x + 2.75) / .16) ** 2));
const deep = (pts, d, m, z) => mesh(new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }), m, 0, 0, z);
const along = (x0, x1, f, n = 70) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return [x, f(x)]; });
export function slice({ w = 4, closed = false, dura = 'open' } = {}) {
  const g = new T.Group(), inside = new T.Group(), D = 1.6, H = CUT.hole; g.add(inside);
  // the brain, which can move under the skull
  inside.add(deep([[-w, .1], [-w, wave(-w)], ...along(-w, w, wave).slice(1), [w, .1]], D, mats.slab, -D), deep([[-w, .1], ...along(-w, w, wave), [w, .1]], 1, mats.glass, .02));
  const cells = Array.from({ length: 13 }, (_, i) => { const m = mats.brainCell.clone(), o = neuron(i % 5 + 1, m), k = .3 + (i * 37 % 10) * .012; o.scale.setScalar(k); o.position.set((i - 6) / 6 * (w - .55), 1.35 + (i * 53 % 10) * .05 - (i % 2) * .6, .1); m.emissive.set(SIGNAL); m.emissiveIntensity = 0; inside.add(o); return m; });
  inside.add(tube([[-w, wave(-w) + .02, .06], [-2.2, wave(-2.2) + .04, .1], [-1.95, wave(-1.95) + .04, .7], [-1.9, wave(-1.9) + .02, 1]], .05, mats.vessel, .5), tube([[w, wave(w) + .02, .1], [2.3, wave(2.3) + .04, .1], [2, wave(2) + .04, .6], [2.05, wave(2.05) + .02, 1]], .06, mats.vessel, .5));
  // the skull with a round hole, cut through its middle
  const plate = (y, h, m, r) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(-w, D); s.lineTo(w, D); s.lineTo(w, 0); if (r) { s.lineTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, false); } s.closePath(); const o = mesh(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }), m); o.rotation.x = -Math.PI / 2; o.position.y = y; return o; };
  const r = closed ? 0 : H, y = CUT.skull, b = CUT.bone, skull = grp(plate(y, .2, mats.bone, r), plate(y + .2, b - .4, mats.marrow, r), plate(y + b - .2, .2, mats.bone, r)), scalp = grp(plate(y + b, .3, mats.scalp, r)); g.add(skull, scalp);
  const cover = dura === 'none' ? null : plate(y - .13, .07, mats.dura, dura === 'whole' ? 0 : H * .92); if (cover) g.add(cover);
  shadowed(g); g.userData = { inside, skull, scalp, cover, fire: (t, k = 1) => cells.forEach((m, i) => { m.emissiveIntensity = k * Math.max(0, Math.sin(t * 6 + i * 2.4)) ** 6; }) }; return g;
}

// ---------------------------------------------------------------- threads: flat ribbons with electrodes along the end that sits in the brain
// set(t, i => [in, out, on]): how far each thread has gone in, how far it has slid back out, and if it still reads anything
export function threads({ n = 64, per = 16, from = [0, 3.1, .3], wide = 1.25, z = [.12, .8], depth = 1.25, seed = 2, vary = 0, top = wave } = {}) {
  const r = random(seed), row = Math.ceil(n / 4), S = 18, ends = Array.from({ length: n }, (_, i) => ({ x: lerp(-wide, wide, (i % row + .5) / row) + (r() - .5) * .05, z: lerp(z[0], z[1], (i / row | 0) / 3), w: r(), side: r() - .5, d: depth * (1 - vary * r()) }));
  const pos = new Float32Array(n * S * 4 * 3), col = new Float32Array(n * S * 4 * 3), idx = []; for (let i = 0; i < n; i++) for (let k = 0; k < S - 1; k++) for (const s of [0, 2]) { const a = (i * S + k) * 4 + s, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(idx); const strip = mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); strip.frustumCulled = false;
  const dots = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff }), n * per); dots.frustumCulled = false; dots.setColorAt(0, new T.Color()); const out = grp(strip, dots), M = new T.Matrix4(), live = new T.Color(GOLD), dead = new T.Color(DEAD), hot = new T.Color(0xfff3c4), idle = new T.Color(0x9b6a1e), C = new T.Color(), W = n > 64 ? .009 : .013;
  out.userData.set = (t, state = () => [1, 0, 1], sink = 0) => { let v = 0;
    ends.forEach((e, i) => {
      const [q, back = 0, on = 1] = state(i, e), y0 = top(e.x) + sink, len = e.d * q * (1 - back), port = [from[0] + e.x * .5, from[1], from[2] + (e.z - .4) * .4], pt = u => { if (u > .5) return [e.x, y0 - (u - .5) * 2 * len, e.z]; const a = u * 2, b = 1 - a, bulge = 4 * a * b * back; return [b * b * port[0] + 2 * a * b * e.x + a * a * e.x + bulge * e.side * .5, b * b * port[1] + 2 * a * b * (lerp(port[1], y0, .3)) + a * a * y0 + bulge * .1, b * port[2] + a * e.z + bulge * .22]; };
      for (let k = 0; k < S; k++) { const p = pt(k / (S - 1)), s = q > 0 ? W : 0; C.lerpColors(dead, live, on); for (const [dx, dz] of [[-s, 0], [s, 0], [0, -s], [0, s]]) { pos.set([p[0] + dx, p[1], p[2] + dz], v); C.toArray(col, v); v += 3; } }
      for (let k = 0; k < per; k++) { const p = pt(.56 + .44 * (k + .5) / per), hit = on * Math.max(0, Math.sin(t * (4 + e.w * 5) + k * 1.7 + e.w * 60)) ** 8, s = q > .2 ? W * (1.05 + hit * (n > 64 ? 1.1 : 1.6)) : 0; M.makeScale(s, s, s).setPosition(p[0], p[1], p[2] + W); dots.setMatrixAt(i * per + k, M); dots.setColorAt(i * per + k, on > .5 ? C.lerpColors(idle, hot, hit) : dead); }
    });
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true; };
  out.userData.ends = ends; out.userData.set(0); return out;
}

// ---------------------------------------------------------------- people, drawn as plain figures that look to the right
export function person({ chair = false, m = mats.cloth, lying = false, scale = 1 } = {}) {
  const g = new T.Group(), P = mats.person, head = grp(ball(.42, P, 0, .1, 0, 28), ball(.3, P, .1, -.2, 0), ball(.09, P, .42, -.02, 0), [-1, 1].map(s => ball(.1, P, -.02, -.02, .41 * s)), cyl(.17, .4, P, -.06, -.52, 0), cyl(.09, .04, mats.signal, 0, .51, .1)); head.children[0].scale.set(1.04, 1.08, .92);
  const limb = (a, b, r, k) => rod(a, b, r, k), joint = (p, r, k) => ball(r, k, ...p);
  if (lying) { // on a bed, head to the left
    head.rotation.z = Math.PI / 2; head.position.set(-1.9, .5, 0); g.add(head, bake(grp(ball(.55, m, -.7, .4, 0), [-1, 1].map(s => [limb([-1, .38, .42 * s], [.1, .3, .52 * s], .13, m), limb([.4, .36, .2 * s], [2.6, .34, .2 * s], .19, m)])))); const b = ball(.5, m, -.35, .38, 0); b.scale.set(2, .75, 1.15); g.add(b);
  } else {
    head.position.set(0, 3.32, 0); const body = lathe([[.3, 0], [.4, .2], [.42, .7], [.48, 1.15], [.36, 1.42], [.12, 1.5]], m), arms = [-1, 1].map(s => [joint([0, 2.62, .52 * s], .17, m), limb([0, 2.62, .52 * s], [.12, 1.85, .62 * s], .13, m), limb([.12, 1.85, .62 * s], [.86, 1.78, .5 * s], .11, P), joint([.92, 1.78, .5 * s], .13, P)]);
    body.position.y = 1.32; body.scale.z = 1.12; const legs = [-1, 1].map(s => [limb([.05, 1.38, .24 * s], [1.1, 1.38, .24 * s], .2, mats.ink), joint([1.1, 1.38, .24 * s], .2, mats.ink), limb([1.1, 1.38, .24 * s], [1.22, .36, .24 * s], .15, mats.ink), box(.5, .16, .22, mats.ink, 1.34, .3, .24 * s)]);
    g.add(bake(grp(body, arms, legs)), head);
    if (chair) { const wheel = (x, r, z) => mesh(new T.TorusGeometry(r, r * .1, 8, 32), mats.line, x, r + .02, z); g.add(bake(grp([-1, 1].map(s => [wheel(-.1, .78, .72 * s), wheel(1.35, .2, .4 * s), Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI; return rod([-.1 - Math.cos(a) * .76, .8 - Math.sin(a) * .76, .72 * s], [-.1 + Math.cos(a) * .76, .8 + Math.sin(a) * .76, .72 * s], .014, mats.mid, 5); }), rod([-.45, 1.12, .55 * s], [-.55, 2.75, .5 * s], .05, mats.mid), rod([-.55, 2.7, .5 * s], [-.85, 2.72, .5 * s], .05, mats.line), rod([-.4, 1.66, .62 * s], [.85, 1.62, .62 * s], .06, mats.line), rod([.9, 1.1, .4 * s], [1.3, .25, .3 * s], .04, mats.mid)]), box(1.35, .14, 1.05, mats.line, .2, 1.1, 0), rot(box(.12, 1.5, .98, mats.line, -.5, 1.95, 0), 0, 0, .06), box(.5, .06, .7, mats.mid, 1.35, .2, 0)))); }
    else g.add(bake(grp(box(1.1, .14, 1, mats.mid, .15, 1.1, 0), cyl(.08, 1, mats.mid, .15, .55, 0), cyl(.5, .08, mats.mid, .15, .05, 0), rot(box(.1, 1.2, .9, mats.mid, -.45, 1.85, 0), 0, 0, .06)))); }
  g.userData.head = head; g.scale.setScalar(scale); return shadowed(g);
}

// ---------------------------------------------------------------- the animals. They look to the right.
export function pig() {
  const p = mats.pig, body = ball(.9, p, 0, 1.35, 0, 32); body.scale.set(1.5, .92, .95); const ear = s => { const o = mesh(new T.ConeGeometry(.2, .42, 12), p, -.08, .42, .3 * s); o.scale.z = .5; o.rotation.set(.35 * s, 0, -.35); return o; };
  const head = grp(ball(.52, p, 0, 0, 0, 24), rot(cyl(.3, .5, p, .5, -.12, 0, .23), 0, 0, -Math.PI / 2 - .15), rot(cyl(.25, .08, mats.face, .76, -.16, 0), 0, 0, Math.PI / 2 - .15), [-1, 1].map(s => [ear(s), ball(.05, mats.hole, .4, .14, .28 * s), ball(.04, mats.hole, .81, -.16, .09 * s)]), cyl(.1, .03, mats.signal, -.12, .5, 0)); head.position.set(1.5, 1.65, 0);
  const g = grp(bake(grp(body, [-1, 1].map(s => [-.8, .75].map(x => [cyl(.17, .8, p, x, .5, .42 * s, .24), cyl(.17, .14, mats.ink, x, .08, .42 * s)])), tube([[-1.3, 1.6, 0], [-1.5, 1.75, .1], [-1.6, 1.6, 0], [-1.5, 1.5, -.1], [-1.65, 1.45, 0]], .045, p, .5))), head); g.userData.head = head; return shadowed(g);
}
export function monkey() {
  const f = mats.fur, h = grp(ball(.44, f, 0, .06, 0, 24), ball(.32, mats.face, .2, -.02, 0, 20), ball(.2, mats.face, .42, -.16, 0, 16), [-1, 1].map(s => [ball(.14, mats.face, 0, 0, .43 * s), ball(.045, mats.hole, .48, .08, .13 * s), cyl(.07, .03, mats.signal, 0, .5, .14 * s)])); h.position.set(.1, 2.62, 0);
  const body = ball(.6, f, 0, 1.55, 0, 24); body.scale.set(.88, 1.3, .92); const arm = grp(rod([.1, 2.05, .48], [.55, 1.45, .56], .13, f), rod([.55, 1.45, .56], [1.12, 1.62, .4], .1, f), ball(.12, mats.face, 1.16, 1.62, .4));
  const g = grp(bake(grp(body, [-1, 1].map(s => [rod([0, 1, .3 * s], [.75, 1.1, .42 * s], .19, f), rod([.75, 1.1, .42 * s], [.72, .45, .4 * s], .13, f), ball(.16, mats.face, .82, .4, .4 * s)]), rod([.1, 2.05, -.48], [.5, 1.35, -.5], .13, f), tube([[-.4, .95, 0], [-1, .7, .1], [-1.35, 1.1, .1], [-1.3, 1.6, 0]], .06, f, .5), box(1.1, .16, 1.2, mats.mid, 0, .82, 0), cyl(.12, .8, mats.mid, 0, .4, 0))), arm, h); g.userData = { head: h, arm }; return shadowed(g);
}
export function rat() {
  const r = mats.rat, b = ball(.6, r, 0, .62, 0, 28); b.scale.set(1.5, .92, .85); const h = mesh(new T.SphereGeometry(.42, 24, 18), r, 1.05, .78, 0); h.scale.set(1.35, .85, .8);
  return shadowed(bake(grp(b, h, ball(.08, mats.pig, 1.64, .74, 0), [-1, 1].map(s => [mesh(new T.SphereGeometry(.17, 14, 10).scale(.35, 1, 1), mats.pig, .85, 1.16, .26 * s), ball(.05, mats.hole, 1.38, .9, .2 * s), ball(.12, mats.pig, .75, .1, .3 * s), ball(.14, mats.pig, -.5, .1, .34 * s)]), tube([[-.85, .5, 0], [-1.5, .22, .2], [-2.2, .2, 0], [-2.8, .3, -.2]], .05, mats.pig, .5))));
}
