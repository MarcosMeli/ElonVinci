// Battery cells and motors, generation by generation. A cell is drawn at 1 unit to 20 mm, a motor at 1 unit to about 10 cm.
import * as T from 'three';
import { mats, mesh, box, cyl, ring, lathe, rot, at, grp, rod, bake, tube, clamp, lerp } from '../shared/kit.js';
import { std } from './cars.js';

export const pm = {
  can: std(0xc6cacd, .28, .95), wrap: std(0x4f7f78, .5, .1), wrap2: std(0x5c6066, .45, .3), cap: std(0xe2e5e7, .22, 1), seal: std(0x23262a, .8), anode: std(0x2a2b2e, .85), copper: std(0xc77b45, .3, .95), alu: std(0xd5d9dc, .35, .9), sep: std(0xe9edf0, .7),
  lam: std(0x8f959b, .4, .85), magnet: std(0x3f6fa8, .35, .6), shell: std(0xb4b9be, .4, .8), carbon: std(0x1c1e21, .28, .5), carbon2: std(0x34383d, .22, .6), blue: std(0x2f5f9a, .5, .1),
};
export const SIZES = { 18650: [.45, 3.25], 2170: [.525, 3.5], 4680: [1.15, 4] };

// one round cell, standing on y = 0: a steel can with its rolled edge, gasket and vented cap
export function cell(kind, { wrap } = {}) {
  const [r, h] = SIZES[kind], c = r * .16, big = kind == 4680, m = pm.can, sleeve = wrap === false || big ? null : kind == 18650 ? pm.wrap : pm.wrap2, g = [];
  g.push(lathe([[.001, 0], [r - .05, 0], [r, .05], [r, h - .42], [r - c * .55, h - .36], [r - c * .55, h - .3], [r, h - .24], [r, h - .06], [r - .04, h - .01], [r - c, h - .02]], m, 0, Math.PI * 2, 44));
  if (sleeve) g.push(lathe([[r - .06, -.004], [r + .012, .03], [r + .012, h - .45]], sleeve, 0, Math.PI * 2, 44));
  if (big) g.push(cyl(r - c, .02, m, 0, h - .03), cyl(r * .36, .07, pm.cap, 0, h), ring(r * .4, .03, pm.seal, h - .015), ring(r * .72, .012, mats.dull, h - .015));
  else g.push(cyl(r - c, .02, pm.seal, 0, h - .04), cyl(r * .56, .1, pm.cap, 0, h, 0, r * .5), [0, 1, 2].map(i => { const a = i * 2.094; return cyl(r * .1, .04, pm.seal, Math.cos(a) * r * .55, h - .01, Math.sin(a) * r * .55, r * .1, 8); }));
  return bake(grp(g));
}
// a flat block of LFP with its two terminals and safety vent
export function block(w = 7.6, h = 4.6, d = 1.7) { return bake(grp(box(w, h, d, pm.blue, 0, h / 2), box(w + .02, .08, d + .02, pm.alu, 0, h), [-1, 1].map(k => grp(box(1.1, .12, .9, pm.seal, k * w * .36, h + .08), box(.9, .14, .7, k < 0 ? pm.alu : pm.copper, k * w * .36, h + .18))), cyl(.34, .05, mats.dull, 0, h + .05))); }
// many cells for little cost. at(i) gives [x, y, z] for cell i, or null to hide it
export function cells(kind, n, k = 1, seg = 12) {
  const [r, h] = SIZES[kind].map(v => v * k), a = new T.InstancedMesh(new T.CylinderGeometry(r, r, h * .9, seg), kind == 18650 ? pm.wrap : kind == 2170 ? pm.wrap2 : pm.can, n), b = new T.InstancedMesh(new T.CylinderGeometry(r * .92, r * .98, h * .1, seg), pm.can, n), M = new T.Matrix4(), g = grp(a, b); [a, b].forEach(o => { o.frustumCulled = false; o.castShadow = n < 900; });
  g.userData.lay = place => { for (let i = 0; i < n; i++) { const p = place(i); if (p) { a.setMatrixAt(i, M.makeTranslation(p[0], p[1] + h * .45, p[2])); b.setMatrixAt(i, M.makeTranslation(p[0], p[1] + h * .95, p[2])); } else { M.makeScale(0, 0, 0); a.setMatrixAt(i, M); b.setMatrixAt(i, M); } } a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; }; return g;
}
// the inside of a cell, wound up: open(q) unrolls the outer end to the right. tabless: a copper edge along the whole length instead of one tab
export function roll({ r = 1, h = 3.2, tabless, len = 9 } = {}) {
  const g = new T.Group(), n = 260, turns = 9, geo = m => { const o = new T.BufferGeometry(), idx = []; o.setAttribute('position', new T.BufferAttribute(new Float32Array((n + 1) * 6), 3)); for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); o.setIndex(idx); const k = mesh(o, m); k.frustumCulled = false; return k; };
  const two = m => { const c = m.clone(); c.side = T.DoubleSide; return c; }, sheet = geo(two(pm.anode)), edge = geo(two(pm.copper)), under = geo(two(pm.alu)); g.add(sheet, edge, under); const tabs = tabless ? [] : [box(.22, .9, .03, pm.copper, 0, 0, 0)]; tabs.forEach(t => g.add(t));
  // the curve of the strip: what is still wound is a spiral, the rest lies straight
  const put = (o, a, y0, y1) => { const p = o.geometry.attributes.position; a.forEach(([x, z], i) => { p.setXYZ(i * 2, x, y0, z); p.setXYZ(i * 2 + 1, x, y1, z); }); p.needsUpdate = true; o.geometry.computeVertexNormals(); };
  g.userData.open = q => {
    const out = q * .8, R = r * Math.sqrt(1 - out * .94), pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n; if (u <= 1 - out) { const v = Math.sqrt(u / (1 - out)), a = v * turns * 2 * Math.PI * Math.sqrt(1 - out * .9), end = turns * 2 * Math.PI * Math.sqrt(1 - out * .9); pts.push([R * v * Math.cos(a - end + Math.PI / 2), R * v * Math.sin(a - end + Math.PI / 2)]); } else pts.push([(u - 1 + out) / .8 * len, R]); }
    put(sheet, pts, 0, h); put(edge, pts, h, h + (tabless ? .3 : .02)); put(under, pts, -(tabless ? .22 : .02), 0); const m = pts[Math.round(n * .7)]; tabs.forEach(t => t.position.set(m[0], h + .4, m[1] + .02));
  };
  g.userData.open(0); return g;
}

// ---- motors. The shaft runs along x and the open end faces +x
const X = o => { o.rotation.z = -Math.PI / 2; return o; }, tubeOf = (r0, r1, len, m, x = 0) => { const o = X(lathe([[r0, -len / 2], [r1, -len / 2], [r1, len / 2], [r0, len / 2], [r0, -len / 2]], m, 0, Math.PI * 2, 64)); o.position.x = x; return o; };
const polar = (a, r, x) => [x, Math.cos(a) * r, Math.sin(a) * r];
export function stator(len = 1.7) {
  const g = []; g.push(tubeOf(1.12, 1.42, len, pm.lam)); for (let i = 0; i < 9; i++) g.push(tubeOf(1.4, 1.428, .02, mats.dull, -len / 2 + len * (i + .5) / 9));
  // 48 teeth, and the copper that loops from slot to slot
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, t = box(len, .09, .075, pm.lam); t.position.set(...polar(a, 1.07, 0)); t.rotation.x = a; g.push(t); }
  for (const s of [1, -1]) for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + .06; g.push(tube([polar(a, 1.12, s * (len / 2 - .05)), polar(a + .12, 1.2, s * (len / 2 + .22)), polar(a + .42, 1.28, s * (len / 2 + .22)), polar(a + .55, 1.18, s * (len / 2 - .05))], .032, pm.copper, .5, 5)); }
  return bake(grp(g));
}
export function rotor(kind, len = 1.7) {
  const g = [X(cyl(.24, len + 1.4, pm.cap, 0, 0, 0, .24, 32)), tubeOf(.24, .34, len + .16, mats.dark)]; g[0].rotation.z = -Math.PI / 2;
  if (kind === 'induction') { // copper bars held by two copper rings
    g.push(tubeOf(.3, .93, len, pm.lam)); for (let i = 0; i < 38; i++) { const a = i / 38 * Math.PI * 2, b = box(len + .04, .1, .07, pm.copper); b.position.set(...polar(a, .945, 0)); b.rotation.x = a; g.push(b); } [1, -1].forEach(s => g.push(tubeOf(.62, .99, .13, pm.copper, s * (len / 2 + .07))));
  } else { // magnets in V-shaped pockets, seen on the end face
    g.push(tubeOf(.3, .97, len, pm.lam)); for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const a = i / 6 * Math.PI * 2, m = box(len + .03, .075, .4, pm.magnet); const p = grp(m); m.position.set(0, .74, s * .2); m.rotation.x = -s * .55; p.rotation.x = a; g.push(p); }
    for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * Math.PI * 2; g.push(at(X(cyl(.055, len + .04, mats.dark, 0, 0, 0, .055, 14)), ...polar(a, .46, 0))); }
  }
  const o = grp(bake(grp(g))); return o;
}
// the carbon sleeve: wound(q) shows how much of it is on. The faint stripes are the turns of the fibre
export function sleeve(len = 1.7) {
  const g = new T.Group(), n = 34, w = len / n, rings = Array.from({ length: n }, (_, i) => { const o = tubeOf(.97, 1.025, w * .98, i % 2 ? pm.carbon : pm.carbon2, -len / 2 + w * (i + .5)); g.add(o); return o; }); g.userData.wound = q => rings.forEach((o, i) => { o.visible = i < q * n; }); g.userData.x = q => -len / 2 + len * clamp(q); return g;
}
export const housing = (len = 2.5) => bake(grp(tubeOf(1.44, 1.56, len, pm.shell), Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, b = box(len, .09, .05, pm.shell); b.position.set(...polar(a, 1.59, 0)); b.rotation.x = a; return b; }), tubeOf(.3, 1.56, .1, pm.shell, -len / 2), Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return at(X(cyl(.05, .1, mats.dark, 0, 0, 0, .05, 8)), ...polar(a, 1.5, len / 2)); }), box(.9, .5, 1.1, pm.shell, -.4, 1.8, 0), box(.3, .2, .8, std(0xf08a24, .6), .2, 1.8, 0)));
// the magnetic field, as red arcs that turn
export function field(r = 1.75) { const m = new T.MeshBasicMaterial({ color: 0xe4002b }); return grp([0, 1, 2, 3].map(i => { const o = grp(mesh(new T.TorusGeometry(r, .035, 8, 24, .75), m), mesh(new T.ConeGeometry(.11, .3, 14), m, Math.cos(.8) * r, Math.sin(.8) * r)); o.children[1].rotation.z = .8; o.rotation.y = Math.PI / 2; const h = grp(o); h.rotation.x = i * Math.PI / 2; return h; })); }
