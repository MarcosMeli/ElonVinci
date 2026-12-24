// One small stage per entry. Every scene is a pure function of time: pose(t) puts each part where it belongs,
// cam(t) says what to look at: [x, y, height, width] in the stage's own units.
import * as T from 'three';
import { mats, mesh, box, cyl, ball, ring, lathe, rot, at, grp, rod, bake, words, clamp, span, ease, out, inn, lerp, key, keys, path, RED } from './kit.js';
import { raptor, burn, plume, RINGS } from './raptor.js';
import { ship, booster, starhopper, tank, mk1, pad, tower, stand, satellite, PAD, R } from './vehicles.js';
import { burst, boom, splash } from './effects.js';

// puts a vehicle at x, y (its base when upright), turned about its middle. `roll` spins it on its own axis.
function put(o, x, y, a = 0, roll = -.6) { const h = (o.userData.H || 3) / 2; o.position.set(x + Math.sin(a) * h, y + h - Math.cos(a) * h, o.position.z); o.rotation.set(0, roll, a, 'ZYX'); }
function stage(l, r) { const root = new T.Group(), fx = []; return { l, r, root, fx, add: (...o) => { root.add(...o); return o[0]; }, at(t0, o) { root.add(o); fx.push([t0, o]); return o; }, ages(t) { fx.forEach(([t0, o]) => o.userData.age(t - t0)); }, rest: 0 }; }
const concrete = (x, w, d = 2.6) => box(w, .1, d, mats.mid, x, .05, 0);

// ---------------------------------------------------------------- engines
const test = (s, x = 0) => { s.add(bake(grp(box(.5, 4.6, 2.6, mats.ink, x - .3, 2.3, 0), box(3, .3, 2.6, mats.ink, x + .5, .15, 0), [-1, 1].map(z => rod([x - .3, 4.4, z], [x + 1.8, .3, z], .09, mats.mid)), box(.5, .9, .9, mats.mid, x + .1, 2.6, 0)))); };
function firing({ v, scale, from, to, dur, flame = 4.6, gauge }) {
  const s = stage(6, 7), e = raptor(v, { fire: flame }), x = -3.4; test(s, x); e.scale.setScalar(scale); s.add(e);
  e.rotation.z = Math.PI / 2; e.position.set(x + .3 + (e.userData.height + .05) * scale, 2.6, 0); s.at(from, burst('vapour', { x: 5.2, y: 2.2, n: 60, size: 2, life: to - from + 1.6, seed: 4, drift: [.8, .1] }));
  let needle, label; if (gauge) {
    const g = grp(mesh(new T.TorusGeometry(1.15, .06, 8, 40, Math.PI), mats.ink), Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 - i / 10); return rod([Math.cos(a) * 1, Math.sin(a) * 1, 0], [Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0], .025, mats.ink, 5); }));
    const a = Math.PI * (1 - 267 / 300); g.add(rod([Math.cos(a) * .86, Math.sin(a) * .86, .03], [Math.cos(a) * 1.3, Math.sin(a) * 1.3, .03], .035, mats.red), at(words('old record 267 bar', { h: .3 }), Math.cos(a) * 1.3 + 1.5, Math.sin(a) * 1.3 + .12)); needle = grp(rod([0, 0, .05], [-1, 0, .05], .04, mats.line), ball(.1, mats.line, 0, 0, .05)); g.add(needle); label = at(words('268.9 bar', { h: .5, color: '#8a8a8a' }), 0, -.42); g.add(label); at(g, 1.4, 5.1, -.6); s.add(g);
  }
  s.dur = dur; s.pose = t => { const on = span(t, from, from + .15) * (1 - span(t, to, to + .2)); burn(e.userData.flame, on, t); e.position.y = 2.6 + (on ? .012 * Math.sin(t * 80) : 0); s.ages(t); if (needle) { const p = t < 1 ? 0 : 268.9 * out(span(t, from + .1, to - .3)); needle.rotation.z = -Math.PI * p / 300; label.visible = p > 268; } };
  s.cam = t => [key(t, [0, -2.2], [from + .4, .3]), gauge ? 3.5 : 2.6, key(t, [0, 5], [from + .5, gauge ? 7.4 : 6.4]), key(t, [0, 7], [from + .5, 12.4])]; s.rest = 0; return s;
}
const gantry = (s, x, w = 2) => s.add(bake(grp([-1, 1].map(k => rod([x + k * w / 2, 0, -.5], [x + k * w / 2, 6.3, -.5], .09, mats.ink)), box(w + .3, .16, .3, mats.ink, x, 6.3, -.5), box(.3, .5, .6, mats.ink, x, 6.12, -.2))));
const hang = (e, x, k, top = 6) => { e.scale.setScalar(k); e.position.set(x, top - e.userData.height * k, 0); return e; };

function vacuum() {
  const s = stage(5.5, 5.5), a = hang(raptor(1), -1.9, 1.05), b = hang(raptor(1, { fire: 3.4, vac: true }), 1.9, 1.05); [a, b].forEach(e => s.add(e)); gantry(s, -1.9); gantry(s, 1.9, 3.2);
  const wall = Array.from({ length: 16 }, (_, i) => { const q = i / 15; return [.64 + .56 * (1 - (1 - q) ** 1.6), -1.75 * q]; }), skirt = grp(lathe(wall.slice().reverse(), mats.copper), lathe(wall.map(([r, y]) => [r - .02, y]), mats.dark), [.25, .5, .75, 1].map(q => { const w = wall[Math.round(q * 15)]; return ring(w[0] + .01, .02, mats.dull, w[1]); })), f = b.userData.flame;
  const big = bake(skirt); b.add(big); f.scale.set(1, 1, 1); s.add(at(words('at sea level', { h: .36, color: '#8a8a8a' }), -1.9, 6.95), at(words('for space', { h: .36 }), 1.9, 6.95));
  s.dur = 7; s.pose = t => { const q = ease(span(t, .8, 3)), on = span(t, 3.6, 3.8) * (1 - span(t, 6.2, 6.5)); big.scale.set(1, Math.max(.001, q), 1); burn(f, on, t); f.position.y = -1.75 * q; f.scale.x *= 1.8; f.scale.z *= 1.8; f.scale.y *= .3; a.rotation.y = b.rotation.y = -.5 + t * .22; }; s.cam = () => [0, 3.7, 8, 8.4]; s.rest = 7; return s;
}
function redesign() {
  const s = stage(5, 5), a = hang(raptor(1, { shed: true }), 0, 1.35, 6), b = hang(raptor(2), 0, 1.35, 6); s.add(a); s.add(b); gantry(s, 0, 3.4);
  const list = a.userData.pipes.map((o, i) => { o.children[0]?.geometry.computeBoundingSphere(); const c = o.children[0]?.geometry.boundingSphere.center.clone() || new T.Vector3(); return { o, d: new T.Vector3(c.x || .1, 0, c.z).normalize(), t0: 1.2 + (i * 7 % 61) / 61 * 2.4 }; });
  const t1 = at(words('185 t', { h: .55, color: '#8a8a8a' }), -3, 3.4), t2 = at(words('230 t', { h: .8 }), 3, 3.4); s.add(t1, t2);
  s.dur = 7; s.pose = t => { const swap = t >= 4.2; a.visible = !swap; b.visible = swap; a.rotation.y = b.rotation.y = -.3 + t * .5; list.forEach(({ o, d, t0 }) => { const u = Math.max(0, t - t0); o.position.set(d.x * u * 1.6, .5 * u - 2.6 * u * u, d.z * u * 1.6); o.rotation.set(u * .8 * d.z, 0, -u * .8 * d.x); o.visible = u < 1.5; }); t2.visible = swap; };
  s.cam = () => [0, 3.5, 7.6, 7.8]; s.rest = 0; return s;
}
function lineup() {
  const s = stage(6.5, 6.5), xs = [-3.6, 0, 3.6], es = [1, 2, 3].map((v, i) => { const e = hang(raptor(v), xs[i], 1.3, 5.8); s.add(e); gantry(s, xs[i], 2.6); s.add(at(words(['Raptor 1', 'Raptor 2', 'Raptor 3'][i], { h: .46, color: i === 2 ? '#e4002b' : '#8a8a8a' }), xs[i], 7.2), at(words(['185 t', '230 t', '250 t'][i], { h: .36, color: '#8a8a8a' }), xs[i], 6.68)); return e; });
  s.dur = 9; s.pose = t => es.forEach((e, i) => { const q = out(span(t, i * .9, i * .9 + 1)); e.rotation.y = -.4 + t * .55 - i * .4; e.position.y = 5.8 - e.userData.height * 1.3 - (i === 2 ? 4.6 * (1 - q) : 0); e.visible = i < 2 || t > i * .9; });
  s.cam = t => { const [x, h, w] = keys(t, [0, 0, 8.6, 12], [2.6, 0, 8.6, 12], [3.8, 3.6, 5.6, 5], [6.4, 3.6, 5.6, 5], [7.8, 0, 8.6, 12]); return [x, lerp(3.4, 4, span(h, 5.6, 8.6)), h, w]; }; s.rest = 9; return s;
}
// looking up at the bottom of the booster
function base(dead, v3) {
  const s = stage(6, 6), k = 2.3, g = new T.Group(), bellPts = Array.from({ length: 8 }, (_, i) => { const q = i / 7; return [.04 + .095 * (1 - (1 - q) ** 1.8), -.34 * q]; }), metalOf = v3 ? mats.bright : mats.dull;
  g.add(bake(grp(cyl(1.02, 1.2, mats.steel, 0, .62), ring(1.02, .03, mats.dull, .02), cyl(.99, .02, mats.dark, 0, .01), RINGS.map(([x, z]) => at(grp(lathe(bellPts, metalOf, 0, Math.PI * 2, 18), lathe(bellPts.map(([r, y]) => [r - .008, y]), mats.dark, 0, Math.PI * 2, 18), v3 ? null : [0, 1, 2].map(i => rod([Math.cos(i * 2.1) * .05, 0, Math.sin(i * 2.1) * .05], [Math.cos(i * 2.1 + .5) * .09, -.16, Math.sin(i * 2.1 + .5) * .09], .008, mats.copper, 5))), x * .97, 0, z * .97)))));
  const lights = RINGS.map(([x, z], i) => { const o = grp(mesh(new T.CircleGeometry(.125, 20), mats.glow).rotateX(Math.PI / 2), mesh(new T.ConeGeometry(.125, 1.1, 14, 1, true), mats.flame, 0, -.55).rotateX(Math.PI)); o.position.set(x * .97, -.33, z * .97); g.add(o); return { o, t0: 1 + [0, .35, .7][RINGS[i][2]] + (i % 5) * .05, dead: dead.includes(i) }; });
  g.scale.setScalar(k); g.rotation.x = -1.12; g.position.set(0, 3.2, 0); s.add(g); [-1, 1].forEach(z => s.add(rod([z * 2.7, 0, -1.4], [z * 2.1, 3.6, -1.4], .14, mats.ink)));
  s.at(1.2, burst('dust', { n: 70, size: 2.4, life: 5, seed: 8, z: 1 })); s.dur = 7; s.pose = t => { lights.forEach((l, i) => { const on = !l.dead && t > l.t0 && t < 5.6; l.o.visible = on; if (on) l.o.scale.y = 1 + .12 * Math.sin(t * 60 + i); }); s.ages(t); };
  s.eng = t => ({ b: t < 5.6 ? lights.map(l => !l.dead && t > l.t0) : [] }); s.cam = () => [0, 3, 6.8, 7]; s.rest = 3; return s;
}

// ---------------------------------------------------------------- lost on the ground
const testStand = (s, x = 0) => s.add(bake(grp(box(2.4, .5, 2, mats.ink, x, .25, 0), rod([x - 1.6, 0, -.6], [x - 1.6, 4, -.6], .07, mats.ink), rod([x - 1.6, 3, -.6], [x - .3, 3, -.1], .035, mats.mid), [[2.4, .8], [3.2, .8]].map(([dx, h]) => cyl(.32, 1.5, mats.pale, x + dx, .8, -.7)))));
const frost = (s, t0, y, size = 1, o = {}) => s.at(t0, burst('vapour', { y, n: 70, size, life: 3.2, seed: 6, ...o }));
const GROUND = {
  mk1(s) { const m = mk1(); m.low.position.y = .5; s.add(m.low); s.add(m.dome); frost(s, 1.2, 2.3, 2); frost(s, 1.25, 1.2, 1.5, { seed: 9 }); s.dur = 6; s.pose = t => { const u = Math.max(0, t - 1.2), v = Math.min(u, 2.55); m.dome.position.set(1.0 * v, 2.22 + 6.4 * v - 2.86 * v * v, .1); m.dome.rotation.z = -v * 3.3; m.low.position.x = u && u < .6 ? .04 * Math.sin(t * 70) : 0; s.ages(t); }; s.cam = t => [.6, key(t, [0, 2.4], [1.4, 2.4], [2.2, 3.8], [4, 2.6]), key(t, [0, 5.6], [1.4, 6], [2.2, 9], [4, 6.4]), 7.5]; },
  sn1(s) { const v = s.add(tank({ h: 2.6 })); frost(s, 1.2, .7, 2.2); s.at(1.25, burst('dust', { y: .4, size: 1.8, seed: 3 })); s.dur = 6; s.pose = t => { const u = span(t, 1.2, 2), f = span(t, 1.9, 3.1), a = -1.52 * inn(f) + .06 * Math.sin(clamp(t - 3.1, 0, .6) * 10) * (1 - span(t, 3.1, 3.7)); put(v, key(t, [1.2, 0], [3, 1.9]), lerp(.5, 1.8, out(u)) - (1.8 + v.userData.H / 2 - .42) * inn(f), a); s.ages(t); }; s.cam = () => [.7, 2.2, 6, 7.6]; },
  sn3(s) { const top = s.add(tank({ h: 1.6 })), low = s.add(bake(grp(cyl(R, 1.1, mats.steel, 0, .55), ring(R, .006, mats.dull, .3), ring(R, .006, mats.dull, .7)))); low.position.y = .5; frost(s, 1.3, 1, 1.7); s.dur = 6; s.pose = t => { const q = ease(span(t, 1.2, 2.2)), f = inn(span(t, 1.9, 3.3)); low.scale.set(1 + .28 * q, 1 - .72 * q, 1 + .28 * q); low.rotation.z = -.16 * q; put(top, 1.2 * f + .14 * q, .5 + 1.1 * (1 - .72 * q) - (.5 + .31 + top.userData.H / 2 - .38) * f, -.16 * q - 1.36 * f); s.ages(t); }; s.cam = () => [.6, 2, 5.4, 7]; },
  sn4(s) { const v = s.add(tank({ h: 2.6 })); frost(s, .7, .5, 1.6); s.at(2.3, boom({ y: 1.6, size: 1.9, n: 130, bits: 34, floor: .1 })); s.dur = 6.4; s.pose = t => { put(v, 0, .5); v.visible = t < 2.4; s.ages(t); }; s.cam = t => [.3, key(t, [2.2, 2.2], [3, 3]), key(t, [2.2, 5.6], [3, 8.5]), key(t, [2.2, 7], [3, 9.5])]; },
  'ship-36'(s) { const v = s.add(ship(2)); frost(s, .3, .9, 1, { life: 2.2 }); s.at(1.7, boom({ y: 3.4, size: 1.2, n: 70, bits: 16, seed: 12, floor: .1 })); s.at(2.15, boom({ y: 1.6, size: 2.5, n: 150, bits: 44, floor: .1, seed: 4 })); s.dur = 7; s.pose = t => { put(v, 0, .5, 0, -.5); v.visible = t < 2.2; s.ages(t); }; s.cam = t => [.3, key(t, [1.6, 2.4], [2.6, 3.4]), key(t, [1.6, 6], [2.6, 10]), key(t, [1.6, 7], [2.6, 11])]; },
  'booster-18'(s) { const v = s.add(booster(3)), tear = [0, 1, 2, 3, 4].map(i => { const a = -.95 + i * .3, h = .55 + (i % 3) * .3, o = lathe([[R + .012, 0], [R + .012, h]], mats.steel, a, .26, 5), g = grp(o); g.position.y = .5 + .75 + (i % 2) * .25; s.add(g); return { g, a: a + .13, k: 1 + (i % 3) * .35 }; }), hole = s.add(lathe([[R + .008, 1.2], [R + .008, 2.3]], mats.hole, -.95, 1.5, 12)); hole.position.y = 0; frost(s, 1.4, 1.7, 1.8, { x: -.1, z: .5 }); s.at(1.45, burst('dust', { y: .5, size: 1.4, seed: 3 })); s.dur = 6; s.pose = t => { const q = out(span(t, 1.4, 1.75)); put(v, 0, .5, .035 * q, 0); hole.visible = q > 0; tear.forEach(({ g, a, k }) => { g.visible = q > 0; g.position.x = Math.sin(a) * .16 * q * k; g.position.z = Math.cos(a) * .16 * q * k; g.rotation.set(Math.cos(a) * -.42 * q * k, 0, Math.sin(a) * .42 * q * k); }); s.ages(t); }; s.cam = t => [.2, key(t, [1.5, 2.9], [3.4, 2]), key(t, [1.5, 6.4], [3.4, 4.2]), key(t, [1.5, 6.4], [3.4, 4.6])]; },
};
const ground = id => { const s = stage(5, 5); testStand(s); GROUND[id](s); return s; };

// ---------------------------------------------------------------- hops
const cord = (s, r = .014) => { const o = s.add(cyl(1, 1, mats.line, 0, 0, 0, 1, 5)), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); return (p, q) => { a.set(...p); b.set(...q); o.scale.set(r, a.distanceTo(b), r); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, b.sub(a).normalize()); }; };
function tethered() {
  const s = stage(5, 5), v = starhopper(), k = 1.6; v.scale.setScalar(k); s.add(v); s.add(concrete(0, 5)); const cords = [0, 1, 2].map(() => cord(s, .025)); s.at(.8, burst('dust', { size: 1.7, life: 3 }));
  s.dur = 5; s.pose = t => { const y = key(t, [.9, 0], [1.6, .34], [2.7, .34], [3.4, 0]), taut = y > .3; v.position.set(0, .1 + y + (taut ? .012 * Math.sin(t * 50) : 0), 0); burn(v.userData.flame, .3 * span(t, .7, .9) * (1 - span(t, 3.4, 3.5)), t); cords.forEach((c, i) => { const a = i / 3 * Math.PI * 2 + .5; c([Math.cos(a) * .95, .16 + y, Math.sin(a) * .95], [Math.cos(a) * 1.55, .1, Math.sin(a) * 1.3]); }); s.ages(t); }; s.cam = () => [0, 1.6, 4.4, 5]; return s;
}
function hop({ make, k = 1, high, side, dur = 7, lean = 0, before }) {
  const s = stage(6, 6), v = make(), x0 = side ? -2.4 : 0, x1 = side ? 2.4 : 0; v.scale.setScalar(k); s.add(v); s.add(concrete(x0, 2.6)); if (side) s.add(concrete(x1, 2.6));
  const T0 = 1, T1 = dur - 1.6, pts = [[T0, x0, 0], [T0 + 1.8, x0 + (x1 - x0) * .25 + (side ? 0 : .5), high * .85], [T0 + 2.4, (x0 + x1) / 2 + (side ? 0 : .5), high], [T1 - .9, x1, high * .32], [T1, x1, 0]], legs = v.getObjectByName('legs');
  if (before) { const w = [], n = 40; for (let i = 0; i <= n; i++) w.push([...path(T0 + (T1 - T0) * i / n, pts), 0]); s.add(bake(grp(w.slice(1).map((p, i) => i % 2 ? rod([w[i][0], w[i][1] + 1.2, -.5], [p[0], p[1] + 1.2, -.5], .025, mats.mid, 5) : null)))); }
  s.at(T0 - .1, burst('dust', { x: x0, size: 1.6, life: 2.6 })); s.at(T1 - .7, burst('dust', { x: x1, size: 1.6, life: 2.4, seed: 5 }));
  s.dur = dur; s.pose = t => { const [x, y] = path(t, pts); put(v, x, .1 + y + (legs ? .1 : 0), key(t, [T0, 0], [T0 + 1, lean], [T1 - 1.4, lean * .5], [T1 - .2, 0])); if (legs) legs.scale.y = .4 + .6 * span(t, T1 - 1.6, T1 - 1); burn(v.userData.flame, span(t, T0 - .3, T0) * (1 - span(t, T1, T1 + .15)) * lerp(1, .6, span(t, T1 - 1, T1)), t); s.ages(t); };
  s.cam = t => { const [x, y] = path(t, pts), h = 6.5; return [x * .7, Math.max(2.6, y + 1.2), h, 7]; }; return s;
}

// ---------------------------------------------------------------- high flights of 2020 and 2021
function high(end, o = {}) {
  const s = stage(6.5, 6.5), v = ship(0, { patch: o.patch, tiles: false }), x0 = -3, x1 = 2.6, top = o.top || 15.5, f = v.userData.flame; s.add(v); s.add(concrete(x0, 2.6), concrete(x1, 3.4));
  const hit = { sn8: 9, sn9: 9, sn10: 9.5, sn11: 8, sn15: 9.6 }[end], soft = end === 'sn10' || end === 'sn15';
  const pts = soft ? [[.8, x0, 0], [1.7, x0, .9], [4.4, x0 + .8, top - .6], [5.2, x0 + 1.6, top], [7.6, x1 - .5, 5], [8.5, x1 - .05, 1.5], [hit, x1, 0]] : [[.8, x0, 0], [1.7, x0, .9], [4.4, x0 + .8, top - .6], [5.2, x0 + 1.6, top], [7.6, x1 - .5, 5.4], [hit, x1, .1], [hit + .3, x1, -2.2]];
  const turn = end === 'sn9' ? [[4.4, 0], [5.5, -1.42], [7.5, -1.42], [8.1, -.1], [9, .95]] : end === 'sn11' ? [[4.4, 0], [5.5, -1.42], [7.4, -1.42], [8, -.8]] : [[4.4, 0], [5.5, -1.42], [7.5, -1.42], [8.2, .12], [8.9, end === 'sn10' ? .07 : 0]];
  s.at(.5, burst('dust', { x: x0, size: 1.8, life: 2.8 })); let clock = [], fog;
  if (end === 'sn8') s.at(hit, boom({ x: x1, y: .8, size: 2.2, n: 130, bits: 40, floor: .1, tile: 0 })); if (end === 'sn9') s.at(hit, boom({ x: x1 - .2, y: .8, size: 2.1, n: 130, bits: 40, floor: .1, seed: 7, tile: 0, push: [-.8, 0] }));
  if (end === 'sn11') { s.at(hit, boom({ x: x1 - .3, y: 5, size: 2.1, n: 120, bits: 56, floor: .1, seed: 3, tile: 0 })); const m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false }); fog = s.add(grp(Array.from({ length: 26 }, (_, i) => { const b = ball(1.5 + (i % 4) * .35, m, -6 + (i * 5 % 13), 2.4 + (i * 7 % 9) * .5, 1 + (i % 3) * .7); b.scale.y = .55; return b; }))); }
  if (soft) { s.at(hit - .8, burst('dust', { x: x1, size: 1.8, life: 2.6, seed: 5 })); s.at(hit + .2, burst('fire', { x: x1 + .2, y: .15, n: 26, size: .42, life: end === 'sn10' ? 3.4 : 2.2, seed: 11 })); }
  const bang = hit + 3.2; if (end === 'sn10') { s.at(bang, boom({ x: x1, y: .4, size: 1.9, n: 120, bits: 24, floor: .1, tile: 0, seed: 14 })); clock = Array.from({ length: 9 }, (_, i) => { const w = at(words(`${i} min after landing`, { h: .5 }), x1 - .2, 4.6); s.add(w); return w; }); }
  s.dur = { sn8: 11.6, sn9: 11.6, sn10: 16.4, sn11: 11.4, sn15: 12.6 }[end];
  s.pose = t => {
    let [x, y] = path(t, pts), a = key(t, ...turn); v.visible = soft || t < hit + .05;
    if (end === 'sn10' && t > bang) { const u = Math.min(t - bang, 1.62); y = 4.4 * u - 3.2 * u * u + .3 * u; a = .07 + 1.42 * span(u, 0, 1.62); x -= u * .5; if (u >= 1.62) y = -v.userData.H / 2 + .36; }
    put(v, x, .1 + y, a, -.4); v.userData.fore.forEach(w => { w.scale.z = lerp(1, .55, span(t, 1, 2) * (1 - span(t, 4.6, 5.4))); });
    const up = span(t, .5, .8) * (1 - span(t, 4.3, 4.9)), down = span(t, 7.55, 7.75) * (1 - span(t, hit, hit + .12)); burn(f, up * lerp(1, .5, span(t, 2.4, 4.2)) + down * .85, t);
    if (end === 'sn8') { const g = t > 8.2; f.children[0].material = g ? mats.green : mats.flame; if (g) f.scale.y *= .45; } if (end === 'sn9' && t > 7.6) f.scale.set(f.scale.x * .7, f.scale.y * .6, f.scale.z * .7);
    if (end === 'sn11') { v.userData.flame.scale.x *= 1; fog.position.x = Math.sin(t * .2) * .6; }
    clock.forEach((w, i) => { w.visible = t > hit + .3 && t < bang && i === Math.min(8, (t - hit - .3) / (bang - hit - .3) * 9 | 0); }); s.ages(t);
  };
  s.eng = null; s.cam = t => { const [x, y] = path(Math.min(t, hit), pts), k = span(t, hit - 1.6, hit - .3); return [lerp(x * .85, x1 - .6, k), Math.max(2.5, y + 1.6), lerp(7, 8, k), lerp(7, 9, k)]; }; return s;
}

// ---------------------------------------------------------------- the full rocket
const PX = -4, SEA1 = 3.4, SEA2 = 9.4, HELD = 1.95, SHIPHELD = 3.35; // pad, the two landing points at sea, and how high the tower holds each stage
const D = [4, 27], G = [6, 40]; // where in the sky the ship releases satellites, and where the small Earth hangs

// o.boost: catch | splash | burst | boom | none    o.ship: catch | fire | float | reentry | climb | none
function flight(o) {
  const V = o.v, s = stage(8.6, 13.2), two = V === 3, b = booster(V, { solid: o.solid }), v = ship(V, { scorched: o.scorched }), bh = b.userData.H - (V === 3 ? .02 : .02), sh = v.userData.H, bf = b.userData.flame, sf = v.userData.flame, tw = tower(two);
  s.add(b, v, tw); s.add(at(pad(two), PX, 0)); tw.position.set(PX - 1.35, 0, 0);
  s.add(box(12.2, 1.25, 3.7, mats.sea, 7, -.52)); s.add(bake(grp(Array.from({ length: 12 }, (_, i) => box(.7 + i % 3 * .3, .02, .05, mats.pale, 1.7 + i * 1.0, .115, (i * 7 % 5 - 2) * .6)))));
  const sep = 4, tB = 9, land = o.boost === 'catch' ? HELD : 0, home = o.boost === 'catch' || o.divert, bx = o.boost === 'catch' ? PX : SEA1, only = o.only;
  const up = [[.7, PX, PAD], [1.7, PX + .02, PAD + .9], [3, PX + 1.4, 8.4], [sep, PX + 4.2, 15.4]], lean = [[1.3, 0], [sep, -.48]];
  const hard = o.boost === 'hard', cut = o.boost === 'burst' ? sep + .9 : o.boost === 'boom' ? tB - .35 : 1e9, low = o.burstAt || 1;
  const back = o.boost === 'catch' ? [[sep, PX + 4.2, 15.4], [4.9, PX + 5.6, 17.4], [6.2, -1.6, 13.4], [7.6, PX + .3, 6.4], [8.4, PX + .02, 3], [tB, PX, HELD]]
    : o.divert ? [[sep, PX + 4.2, 15.4], [4.9, PX + 5.6, 17.4], [6.2, -.4, 12.6], [7.3, .8, 6.6], [8.3, 3, 1.9], [tB, bx, hard ? -1 : -.35]]
    : [[sep, PX + 4.2, 15.4], [4.9, 1.7, 17.4], [6.4, 3, 12], [7.8, 3.3, hard || o.boost === 'boom' ? 5 : 3.2], [tB, bx, o.boost === 'boom' ? low - .2 : hard ? -1.4 : -.35], ...(hard ? [[tB + .3, bx, -5]] : [])];
  const spin = o.overflip ? [[sep, -.48], [5, 2.2], [6.2, 5.4], [7.2, 6.5], [8, 6.28]] : [[sep, -.48], [5, 1.35], [5.8, 1.25], [7, .16], [8.2, home ? -.03 : .04], [tB, 0]];
  // the ship's part begins once the booster's story is told
  const A = only === 'boost' ? 1e9 : only === 'ship' ? 0 : tB + (o.boost === 'burst' ? -2.4 : o.boost === 'catch' ? 1.5 : 1.9), climb = o.ship === 'climb', dep = climb ? 0 : o.deploy ? 2.6 : o.relight ? 2.2 : 0, B = A + dep, orb = climb ? 0 : (o.laps || .5) > 1 ? 3.6 : 2.6, C = B + orb, caught = o.ship === 'catch', E = C + 4.4;
  const gone = climb ? A + 2.5 : o.ship === 'reentry' ? C + 1.5 : 1e9, wet = E + 1.5, fire = o.ship === 'fire' ? E + 1.7 : 1e9;
  const tx = caught ? PX : SEA2, end = caught ? SHIPHELD : -.45, down = caught ? [[C, tx - 11, 25], [C + 1.6, tx - 4.4, 13.4], [C + 2.7, tx - .7, 6.8], [C + 3.5, tx - .02, 4.5], [E, tx, end]] : [[C, tx - 9.4, 25], [C + 1.6, tx - 3.6, 13], [C + 2.7, tx - .5, 5], [C + 3.5, tx, 1.7], [E, tx, end]];
  const dive = [[C, -1.12], [C + 1.4, -1.36], [C + 2.6, -1.45], [C + 3.3, .12], [E, 0]];

  s.at(.45, burst('dust', { x: PX, size: o.wreck ? 3.6 : 2.6, n: o.wreck ? 120 : 80, life: 3.4 })); if (o.wreck) s.at(.8, (() => { const d = boom({ x: PX, y: .4, size: 1.6, n: 1, bits: 40, floor: .1, scale: .17, tile: 1 }); return d; })());
  if (o.boost === 'splash' || hard) s.at(tB - .1, at(splash({ x: bx, size: hard ? 1.9 : 1.1 }), bx, 0)); if (hard) s.at(tB, boom({ x: bx, y: .3, size: 1.1, n: 50, bits: 26, sink: true, tile: 0 }));
  if (o.boost === 'burst') s.at(cut, boom({ x: 2, y: 19.4, size: 1.9, floor: null, n: 110, bits: 34, tile: 0, push: [1, -.4] })); if (o.boost === 'boom') { s.at(cut, boom({ x: bx, y: low + 1.7, size: 1.8, n: 110, bits: 34, sink: true, tile: 0 })); s.at(cut + .5, splash({ x: bx, size: 1.5 })); }
  if (climb) s.at(gone, boom({ x: 9.2, y: 27.6, size: 2, floor: null, n: 120, bits: 70, push: [2.4, .3], seed: o.seed || 6, g: 1.4, life: 3.4 })); if (o.ship === 'reentry') s.at(gone, boom({ x: tx - 4.2, y: 15.6, size: 1.7, floor: null, n: 110, bits: 60, push: [2.6, -2.2], g: 2 }));
  if (!climb && !caught && o.ship !== 'reentry' && !only) s.at(E - .1, splash({ x: tx, size: 1.2, seed: 8 })); if (fire < 1e9) s.at(fire, boom({ x: tx + .3, y: .5, size: 1.7, n: 120, bits: 26, sink: true, seed: 17 })); if (o.preburn) s.at(A + .9, burst('fire', { x: 5.6, y: 24.8, n: 30, size: .5, life: 2, drift: [2.2, .9] }));

  // satellites, or the door that stayed shut
  const sats = o.deploy && !o.stuck ? Array.from({ length: Math.min(9, o.sats || 8) }, () => s.add(satellite())) : [];
  const banana = o.banana ? s.add(grp(at(rot(mesh(new T.TorusGeometry(.22, .075, 8, 18, 2.2), mats.banana), 0, 0, -.4), 0, 0), mesh(new T.SphereGeometry(.42, 20, 14), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false })))) : null;
  // the small Earth and the path round it
  let globe, tiny, trail, tilt; const laps = o.laps || .5, r = 4.3, turn = Math.PI * 2 * laps;
  if (orb) { globe = s.add(new T.Group()); globe.position.set(...G, 0); globe.add(bake(grp(ball(3.5, mats.earth, 0, 0, 0, 40), [[.5, .55, .7, 1.1], [-.6, .3, .75, 1.3], [-.4, -.5, .75, 1.1], [.2, -.2, .97, .8], [.75, -.35, .55, .9], [-.1, .85, .5, 1], [.9, .3, .1, 1]].map(([x, y, z, k]) => { const n = new T.Vector3(x, y, z).normalize().multiplyScalar(3.5 - k * .62); return ball(k, mats.land, n.x, n.y, n.z, 18); }))));
    tilt = new T.Group(); tilt.rotation.set(.42, 0, -.3); globe.add(tilt); const curve = new (class extends T.Curve { getPoint(q) { const a = 2.75 - q * turn, k = laps > 1 ? 1 : .86 + .14 * Math.sin(Math.PI * q); return new T.Vector3(Math.cos(a) * r * k, 0, Math.sin(a) * r * k); } })(); trail = mesh(new T.TubeGeometry(curve, Math.min(300, 90 * Math.max(1, laps)), .055, 6), mats.red); tilt.add(trail); tiny = ship(V); tiny.scale.setScalar(.42); tilt.add(tiny); s.curve = curve; }
  const plasma = s.add(grp(at(mesh(new T.SphereGeometry(1, 24, 16), mats.plasma), 0, 0, 0), grp([-1.35, -.75, -.1, .55, 1.15].map((d, i) => at(rot(mesh(new T.ConeGeometry(.3, 3.4 + (i * 3 % 4) * .8, 14, 1, true).translate(0, 1.7 + (i * 3 % 4) * .4, 0), mats.plasma), 0, 0, 1.02), d, d * .2)))));
  const burnt = o.flapburn ? s.add(ball(.16, mats.glow)) : null, waste = o.wreck ? s.add(at(cyl(.8, .06, mats.hole, 0, .07), PX, 0)) : null;
  let shelf; if (only === 'ship') { shelf = s.add(at(stand(), -7.5, 0, -.2)); }

  const tumble = o.tumble; // Flight 1: the stack never came apart
  if (tumble) s.at(8.4, boom({ x: 4.6, y: 15.5, size: 2.8, n: 170, bits: 60, sink: true, floor: null, push: [.6, -.6], g: 2, life: 3.4 }));
  s.dur = tumble ? 11.6 : only === 'boost' ? tB + 1.6 : climb ? gone + 2.6 : o.ship === 'reentry' ? gone + 2.4 : caught ? E + 1.6 : fire < 1e9 ? fire + 2.4 : wet + 1.6;

  s.pose = t => {
    s.ages(t); let bo = 0, so = 0; const catchArms = q => tw.userData.open(q);
    // booster, with the ship on top until they part
    if (only === 'ship') { put(b, -7.5, .6, 0); b.position.z = -.2; burn(bf, 0); }
    else if (tumble) { const [x, y] = path(Math.min(t, 8.45), [[.7, PX, PAD], [1.9, PX + .5, PAD + 1], [4, -.6, 11], [5.6, 2, 15.4], [7, 3.8, 14.6], [8.5, 4.6, 11.6]]), a = key(t, [1.2, 0], [4, -.3], [5, -.6]) - 7.2 * inn(span(t, 4.6, 8.6)); const h = (bh + sh) / 2; b.position.set(x + Math.sin(a) * h, y + h - Math.cos(a) * h, 0); b.rotation.set(0, -.6, a, 'ZYX'); b.visible = t < 8.5; bo = span(t, .5, .8); burn(bf, bo * lerp(1, .72, span(t, 2, 6)), t); }
    else { const p = t < sep ? path(t, up) : path(t, back), a = t < sep ? key(t, ...lean) : key(t, ...spin); put(b, p[0], p[1], a); if (t < sep) { b.position.set(p[0], p[1], 0); } else { const q = span(t, sep, sep + .8), h = b.userData.H / 2, fx = p[0] + Math.sin(-.48) * 0, fy = p[1]; b.position.set(lerp(fx, b.position.x, q), lerp(fy, b.position.y, q), 0); }
      b.visible = t < cut; if (o.boost === 'splash') { const w = span(t, tB + .4, tB + 1.8); if (w) put(b, bx, lerp(-.35, -b.userData.H / 2 + .1, inn(w)), -1.5 * inn(w)); } if (hard) b.visible = t < tB + .1;
      const lb = o.weak ? .25 : 1, asc = span(t, .5, .8) * (1 - span(t, sep - .15, sep)), bb = span(t, 4.7, 4.85) * (1 - span(t, o.shortback ? 5.3 : 5.9, o.shortback ? 5.4 : 6.1)), lnd = span(t, 7.6, 7.75) * (1 - span(t, tB - .02, tB + .1)); burn(bf, asc + bb * .6 + lnd * .62 * lb, t); bo = asc > 0 ? 1 : bb > 0 ? 2 : lnd > 0 ? 3 : 0; }
    // the tower: arms open for the launch and close on whatever comes back
    const hold = only === 'ship' || caught ? E : 1e9, bc = o.boost === 'catch' && !only || only === 'boost' ? tB : 1e9; catchArms(1 - ease(span(t, bc - .7, bc - .1)) * (caught && !only ? 1 - span(t, C, C + .5) : 1) - ease(span(t, hold - .7, hold - .1))); tw.userData.arms.position.y = caught && t > C ? SHIPHELD + 2.25 : HELD + 3.72;
    // ship
    v.visible = true; plasma.visible = false; if (globe) { globe.visible = t >= B && t < C + .2; }
    if (tumble) { v.position.copy(b.position); v.rotation.copy(b.rotation); v.position.x -= Math.sin(b.rotation.z) * bh; v.position.y += Math.cos(b.rotation.z) * bh; v.visible = b.visible; burn(sf, 0); }
    else if (t < A && only !== 'ship') {
      if (t < sep) { const a = b.rotation.z; v.position.set(b.position.x - Math.sin(a) * bh, b.position.y + Math.cos(a) * bh, 0); v.rotation.set(0, -.6, a, 'ZYX'); burn(sf, span(t, sep - .2, sep), t); }
      else { const u = t - sep, a = lerp(-.48, -1, span(u, 0, 3)), x0 = up.at(-1)[1] + Math.sin(.48) * bh, y0 = 15.4 + Math.cos(.48) * bh; v.position.set(x0 + 1.1 * u + .5 * u * u, y0 + 2 * u + .35 * u * u, 0); v.rotation.set(0, -.6, a, 'ZYX'); burn(sf, 1, t); v.visible = u < 5; } so = t > sep - .2 ? 1 : 0; }
    else if (climb) { const u = t - A, x = 2.4 + 2.7 * u, y = 22.6 + 1.4 * u, w = o.spin ? inn(span(u, .5, 2.5)) * 8.5 : 0; put(v, x, y, -1.05 - w); v.visible = t < gone + .05; burn(sf, o.fade ? 1 - span(u, .7, 1.7) * .8 : o.spin ? 1 - span(u, .4, .7) * .75 : 1, t); so = 1; }
    else if (t < B) { const u = t - A; put(v, D[0] + u * .12, D[1] - sh / 2, -Math.PI / 2, -.35); v.scale.setScalar(1); const on = o.relight ? span(u, .9, 1) * (1 - span(u, 1.9, 2)) : 0; burn(sf, on * .45, t); so = on ? 3 : 0;
      sats.forEach((q, i) => { const w = u - .3 - i * .2; q.visible = w > 0; q.position.set(D[0] + .75 - w * .55, D[1] + .3 + out(clamp(w)) * .45 + w * .75, .15 + (i % 2) * .5 - .2); q.rotation.set(.3 + w * .3, w * .4, .12); q.scale.setScalar(1.15); }); if (banana) { banana.visible = true; banana.position.set(D[0] + .9, D[1] + 1.15, .4); banana.rotation.z = u * .9; } }
    else if (t < C) { const q = span(t, B, C), p = s.curve.getPoint(q), n = s.curve.getPoint(Math.min(1.002, q + .004)); tiny.position.copy(p); const d = n.sub(p).normalize(); tiny.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); if (o.lost) tiny.rotateX(t * 5); trail.geometry.setDrawRange(0, Math.floor(trail.geometry.index.count * q / 36) * 36); v.visible = false; burn(sf, 0); burn(tiny.userData.flame, 0); globe.rotation.y = -.12 * (t - B); }
    else { const [x, y] = path(t, down), a = key(t, ...dive), roll = o.lost && t < gone ? .25 + (t - C) * 4 : o.bank ? -.25 + .75 * Math.sin(span(t, C + 1.4, C + 3) * Math.PI * 2) : lerp(-.25, -.6, span(t, C + 2.8, E)); put(v, x, y, a, roll); v.visible = t < gone + .04 && t < fire + .1;
      const hot = span(t, C, C + .3) * (1 - span(t, C + 1.3, C + 1.9)); plasma.visible = hot > .02 && t < gone + .2; if (plasma.visible) { const cx = v.position.x - Math.sin(a) * sh / 2, cy = v.position.y + Math.cos(a) * sh / 2; plasma.position.set(cx + .1, cy - .12, 0); plasma.children[0].scale.set(1.85 * (1 + .015 * Math.sin(t * 70)), .5, .6); plasma.children[0].rotation.z = a + Math.PI / 2; plasma.children[1].rotation.z = a + Math.PI / 2 - .2; plasma.children[1].children.forEach((c, i) => { c.scale.y = hot * (1 + .12 * Math.sin(t * 23 + i * 2)); }); }
      const lb = span(t, C + 2.65, C + 2.8) * (1 - span(t, E - .02, E + .1)); burn(sf, lb * .62, t); so = lb ? 2 : 0;
      if (!caught && t > E + .3) { const w = inn(span(t, E + .3, wet)); put(v, tx, lerp(end, -sh / 2 + .2, w) + .03 * Math.sin(t * 3) * w, -1.5 * w, -.6 - w); }
      if (o.flapburn) { const q = span(t, C + .5, C + 2.6), w = v.userData.fore[0]; w.scale.z = 1 - .6 * q; w.scale.y = 1; burnt.visible = t < C + 3.3 && q > 0; v.updateMatrixWorld(); burnt.position.set(0, sh - .7, .42 - .12 * q).applyMatrix4(v.matrix); burnt.scale.setScalar(.6 + .3 * Math.sin(t * 40)); } }
    if (burnt && t < C) { burnt.visible = false; v.userData.fore[0].scale.z = 1; } if (t < A || t >= B) sats.forEach(q => { q.visible = false; }); if (banana && (t < A || t >= B)) banana.visible = false; if (only === 'boost' && t > sep + 5) v.visible = false; if (waste) waste.visible = t > 1.2; s.state = { bo, so };
  };
  const eb = o.eng || {}, es = o.engs || {}, lights = n => Array.from({ length: 33 }, (_, i) => i < n), upSet = n => { const off = [32, 17, 8, 25, 5].slice(0, 33 - n); return Array.from({ length: 33 }, (_, i) => !off.includes(i)); };
  s.eng = t => { const { bo, so } = s.state; const up1 = typeof eb.up === 'function' ? eb.up(t) : eb.up ?? 33; return { b: only === 'ship' || t > (tumble ? 8.4 : tB + .6) ? null : bo === 1 || (tumble && bo) ? upSet(up1) : bo === 2 ? lights(typeof eb.back === 'function' ? eb.back(t) : eb.back ?? (two ? 28 : 13)) : bo === 3 ? (n => eb.centre ? Array.from({ length: 33 }, (_, i) => i < 13 && i !== 1) : lights(n))(eb.land ?? 13) : lights(0), s: tumble || (t < sep - .2 && only !== 'ship') ? null : so === 1 ? (typeof es.up === 'function' ? es.up(t - A) : es.up ?? 6) : so === 2 ? es.land ?? 3 : so === 3 ? 1 : null }; };
  s.cam = t => {
    if (tumble) return keys(t, [0, PX + .5, 5, 11.5, 9], [1.6, PX + .5, 5, 11.5, 9], [4, -.2, 14.4, 13, 10], [8.3, 3.6, 16, 14, 12], [11, 3.4, 14.5, 15, 13]);
    const first = [[0, PX + .3, 5.1, 11.6, 9], [1.4, PX + .3, 5.3, 11.6, 9], [3, PX + 1.8, 11.4, 12, 9], [sep, PX + 4.6, 19, 12.5, 9.5], ...(o.boost === 'burst' ? [[cut, 2, 20, 11, 10], [A - .4, 2.4, 20.4, 11, 10]] : [[5.4, home ? .8 : 2.2, 16.6, 11.5, 9.5], [6.6, home ? -1.2 : 3, 12.4, 11, 9], [7.8, o.divert ? .9 : bx + (home ? .1 : 0), 6.4, 10.4, 9], [tB, bx, home && !o.divert ? 4.8 : 3.2, 9.6, 9], [A - .5, bx, home && !o.divert ? 4.7 : 2.6, 9, 9]])];
    if (only === 'boost') return keys(t, ...first.slice(0, -1), [tB + 1.4, bx - .4, 4.6, 8.6, 8.6]);
    const then = climb ? [[A + .1, 5, 24.6, 9, 9], [gone, 9, 27.4, 10, 11], [gone + 1.6, 11, 27.4, 12.5, 14]] : [...(dep ? [[A + .2, D[0], D[1] + .5, 6.4, 7], [B - .1, D[0], D[1] + .9, 6.8, 7]] : []), [B + .35, G[0], G[1], 11.6, 11.6], [C - .15, G[0], G[1], 11.6, 11.6],
      ...(o.ship === 'reentry' ? [[C + .35, tx - 7.2, 22, 11, 11], [gone, tx - 4, 16.4, 11, 11], [gone + 2, tx - 1, 13.6, 13, 13]] : [[C + .35, down[0][1] + (caught ? 2.4 : 2), 22.6, 10.5, 9.5], [C + 1.6, down[1][1] + .4, 14.6, 10, 9], [C + 2.7, tx - .3, 7, 9.6, 9], [E, tx - (caught ? .5 : 0), caught ? 5 : 2.6, caught ? 9.6 : 7.6, 9], [E + 1.4, tx - (only ? 1.6 : caught ? .5 : 0), caught ? 4.7 : 2.4, caught ? 10 : 7.2, only ? 10.5 : 9]])];
    return keys(t, ...(only === 'ship' ? [] : first), ...(only === 'ship' ? then.map((k, i) => i ? k : [0, ...k.slice(1)]) : then));
  };
  s.marks = { sep, tB, cut, A, B, C, E, gone, fire }; s.rest = o.rest === 'end' ? s.dur : 0; return s;
}

// what is only planned, drawn see-through
function planned() {
  const s = stage(7, 7), g = grp(at(booster(3), 0, PAD), at(ship(3), 0, PAD + 4.6), at(pad(true), 0, 0), at(tower(true), -1.35, 0)), m = new T.MeshToonMaterial({ color: 0x9a9a9a, transparent: true, opacity: .34, depthWrite: false }); g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } if (o.name === 'flame') o.visible = false; }); s.add(g); s.dur = 0; s.pose = () => {}; s.cam = () => [0, 5.2, 12.5, 10]; return s;
}

export const SCENES = {
  'raptor-2016': () => firing({ v: 2, scale: .62, from: 1, to: 4, dur: 6, flame: 4 }), 'raptor-2019': () => firing({ v: 1, scale: 1.05, from: 1.2, to: 5, dur: 7, gauge: true }),
  'raptor-vacuum': vacuum, 'raptor-2': redesign, 'raptor-31': () => base([20, 7]), 'raptor-3': lineup, 'raptor-33': () => base([], true),
  'hopper-tether': tethered, 'hopper-20': () => hop({ make: starhopper, k: 1.35, high: 1.7, side: true, dur: 6.4 }), 'hopper-150': () => hop({ make: starhopper, k: 1.35, high: 7.5, side: true, dur: 7.6 }),
  sn5: () => hop({ make: () => tank({ h: 2, cap: true, legs: true }), k: 1.15, high: 7.5, side: true, lean: -.1, dur: 7.6 }), sn6: () => hop({ make: () => tank({ h: 2, cap: true, legs: true }), k: 1.15, high: 7.5, side: true, lean: -.1, dur: 7.6, before: true }),
  mk1: () => ground('mk1'), sn1: () => ground('sn1'), sn3: () => ground('sn3'), sn4: () => ground('sn4'), 'ship-36': () => ground('ship-36'), 'booster-18': () => ground('booster-18'),
  sn8: () => high('sn8', { top: 17 }), sn9: () => high('sn9'), sn10: () => high('sn10'), sn11: () => high('sn11'), sn15: () => high('sn15', { patch: true }),
  'flight-1': () => flight({ v: 1, solid: true, wreck: true, tumble: true, eng: { up: t => t < 2.2 ? 30 : 29 } }),
  'flight-2': () => flight({ v: 1, boost: 'burst', ship: 'climb', seed: 9 }),
  'flight-3': () => flight({ v: 1, boost: 'boom', burstAt: .7, weak: true, ship: 'reentry', lost: true, eng: { back: t => t < 5.4 ? 13 : 7, land: 2 } }),
  'flight-4': () => flight({ v: 1, boost: 'splash', ship: 'float', flapburn: true, eng: { up: 32, land: 12 } }),
  'flight-5': () => flight({ v: 1, boost: 'catch', ship: 'fire' }),
  'flight-6': () => flight({ v: 1, boost: 'splash', divert: true, ship: 'float', relight: true, banana: true }),
  'flight-7': () => flight({ v: 2, boost: 'catch', ship: 'climb', preburn: true, fade: true, eng: { back: 12 }, engs: { up: u => u < .7 ? 6 : u < 1.7 ? 6 - Math.ceil((u - .7) * 5) : 0 } }),
  'flight-8': () => flight({ v: 2, boost: 'catch', ship: 'climb', spin: true, seed: 21, eng: { land: 12 }, engs: { up: u => u < .5 ? 6 : 2 } }),
  'flight-9': () => flight({ v: 2, boost: 'boom', burstAt: 2.1, ship: 'reentry', deploy: true, stuck: true, lost: true }),
  'flight-10': () => flight({ v: 2, boost: 'splash', ship: 'fire', deploy: true, sats: 8, scorched: true }),
  'flight-11': () => flight({ v: 2, boost: 'splash', ship: 'float', deploy: true, sats: 8, bank: true, eng: { back: 12 } }),
  'flight-12': () => flight({ v: 3, boost: 'hard', overflip: true, shortback: true, weak: true, ship: 'float', deploy: true, sats: 9, eng: { up: t => t < 3 ? 33 : 32, back: t => t < 5 ? 20 : 6, land: 1 }, engs: { up: 5, land: 2 } }),
  'flight-13': () => flight({ v: 3, boost: 'hard', weak: true, ship: 'float', deploy: true, sats: 9, eng: { land: 10 } }),
  'flight-14': () => flight({ v: 3, boost: 'splash', ship: 'fire', deploy: true, sats: 9, laps: 2, eng: { up: t => t < 2.6 ? 33 : 32, land: 11 }, engs: { up: 5 } }),
  'flight-15': () => flight({ v: 3, boost: 'boom', burstAt: .9, divert: true, shortback: true, ship: 'catch', deploy: true, sats: 9, laps: 3 }),
  'flight-16-booster': () => flight({ v: 3, boost: 'catch', only: 'boost', eng: { centre: true } }),
  'flight-16-ship': () => flight({ v: 3, only: 'ship', ship: 'catch', deploy: true, sats: 9, laps: 3, rest: 'end' }),
  'flight-17': planned,
};
